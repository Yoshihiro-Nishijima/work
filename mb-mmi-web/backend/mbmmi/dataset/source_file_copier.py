import logging
import os
from collections.abc import Callable
from pathlib import PurePath

import anyio
import polars as pl
from anyio import CapacityLimiter

from mbmmi.dataset.create_job import DatasetJobErrorCode, SourceNotFoundError
from mbmmi.dataset.dataset_model import AddDatasetSourceDataset, AddDatasetSourceResult
from mbmmi.dataset.path import DatasetPath
from mbmmi.env import Settings
from mbmmi.result.path import ResultPath

logger = logging.getLogger(__name__)


# 専用のスレッド実行リミッタ
# - 大量ファイル処理時でも、API 全体で使うデフォルト ThreadPool を占有しないようにする
# - 既定値は 4。同時実行数は環境変数 MMI_DATASET_COPY_THREADS で調整
# - 尚、anyioのデフォルト CapacityLimiter は 40
def _get_default_copy_concurrency() -> int:
    value = os.environ.get("MMI_DATASET_COPY_THREADS", "4")
    try:
        n = int(value)
        return max(1, n)
    except ValueError:
        return 4


_COPY_LIMITER = CapacityLimiter(_get_default_copy_concurrency())


class SourceFileCopier:
    """
    ソースファイルのコピー操作を担当するクラス

    ソースファイルのハードリンク作成を扱う
    """

    def __init__(self, dataset_path: DatasetPath):
        """
        初期化

        Args:
            dataset_path: データセットパスオブジェクト
        """
        self.dataset_path = dataset_path

    async def copy_source_files(
        self,
        source: AddDatasetSourceResult | AddDatasetSourceDataset,
        dataset_table: pl.DataFrame,
        settings: Settings,
    ) -> None:
        """ソースファイルのハードリンクを作成

        - mfov (id) 単位でグループ化してバッチ処理する。
        - 各 mfov グループは1つのスレッドで順次処理し、mfov 間は並列実行する。

        Args:
            source: ソース情報
            dataset_table: 抽出されたdatasetテーブル
            settings: 設定オブジェクト

        Raises:
            OSError: ファイルシステム操作の失敗時
        """
        # resultName, mFOVno, sFOVno でユニークな組み合わせを取得
        unique_df = dataset_table.select(["result_name", "id", "iid"]).unique()
        files = unique_df.to_dicts()

        # mfov (id) 単位でグループ化
        mfov_groups: dict[int, list[dict]] = {}
        for file_info in files:
            mfov = file_info["id"]
            if mfov not in mfov_groups:
                mfov_groups[mfov] = []
            mfov_groups[mfov].append(file_info)

        # 各 sfov グループを並列実行
        async with anyio.create_task_group() as tg:
            for mfov_files in mfov_groups.values():
                tg.start_soon(
                    self._create_hard_links_batch, mfov_files, source, settings
                )

    async def _create_hard_links_batch(
        self,
        files: list[dict],
        source: AddDatasetSourceResult | AddDatasetSourceDataset,
        settings: Settings,
    ) -> None:
        """複数ファイルのハードリンクを1スレッドでバッチ作成

        Args:
             files: ファイル情報のリスト (result_name, id, iid を含む辞書)
             source: ソース情報
             settings: 設定オブジェクト

         Raises:
             OSError: ファイルシステム操作の失敗時
        """

        def _batch_create():
            # SSDとHDDの2台構成のときは os.link で cross-device のエラーが発生するので
            # バインドマウントのソースにパスを変換する
            to_cephfs_hdd = (
                settings.to_cephfs_hdd if os.path.exists(settings.cephfs_hdd) else None
            )

            for row in files:
                result_name = row["result_name"]
                mfov = row["id"]
                sfov = row["iid"]
                src_zip, dst_zip = self._get_source_and_dest_paths(
                    source,
                    settings,
                    result_name,
                    mfov,
                    sfov,
                    to_cephfs_hdd=to_cephfs_hdd,
                )
                try:
                    os.makedirs(dst_zip.parent, exist_ok=True)
                    os.link(src_zip, dst_zip)
                except FileNotFoundError as e:
                    if source.source_type == "Result":
                        metadata = {
                            "result_name": source.result_name,
                            "recipe_name": source.recipe_name,
                            "execution_date": source.execution_date,
                            "file_name": str(src_zip),
                        }
                    else:
                        metadata = {
                            "dataset_name": source.dataset_name,
                            "dataset_type": source.dataset_type,
                            "file_name": str(src_zip),
                        }
                    raise SourceNotFoundError(
                        source_type=source.source_type,
                        error_code=DatasetJobErrorCode.SOURCE_DELETED_DURING_CREATION,
                        metadata=metadata,
                    ) from e
                except OSError:
                    logger.exception(
                        "Failed to copy source file from %s to %s", src_zip, dst_zip
                    )
                    raise

        # バッチ全体を1つのスレッドで実行
        await anyio.to_thread.run_sync(_batch_create, limiter=_COPY_LIMITER)

    def _get_source_and_dest_paths(
        self,
        source: AddDatasetSourceResult | AddDatasetSourceDataset,
        settings: Settings,
        result_name: str,
        mfov: int,
        sfov: int,
        *,
        to_cephfs_hdd: Callable[[os.PathLike[str]], PurePath] | None = None,
    ):
        """
        ソースとデスティネーションのパスを取得

        Args:
            source: ソース情報
            settings: 設定オブジェクト
            result_name: 結果名
            mfov: mFOV番号
            sfov: sFOV番号

        Returns:
            tuple: (src_zip, dst_zip)
        """
        if source.source_type == "Result":
            result_path = ResultPath(settings.result_path(source.result_name))
            src_zip = result_path.clipped_defect_images_archive(mfov, sfov)
            dst_zip = self.dataset_path.source_archive(source.result_name, mfov, sfov)

            if to_cephfs_hdd:
                src_zip = to_cephfs_hdd(src_zip)
                dst_zip = to_cephfs_hdd(dst_zip)
        elif source.source_type == "Dataset":
            # ソースDatasetのDatasetPathを生成
            source_dataset_path = DatasetPath(
                settings.dataset_dir, source.dataset_type, source.dataset_name
            )
            src_zip = source_dataset_path.source_archive(result_name, mfov, sfov)
            dst_zip = self.dataset_path.source_archive(result_name, mfov, sfov)

        return src_zip, dst_zip
