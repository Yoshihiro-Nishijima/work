import logging
import os
import shutil
from collections.abc import Callable
from functools import partial
from pathlib import Path

import anyio
from anyio import CapacityLimiter
from sqlalchemy.engine import Engine

from mbmmi.dataset.create_job import (
    DatasetCreateJob,
    DatasetJobErrorCode,
    DatasetJobStatus,
    JobRegistry,
    JobStage,
    SourceNotFoundError,
)
from mbmmi.dataset.path import DatasetPath
from mbmmi.dataset.record import DatasetRecord
from mbmmi.dataset.table import Dataset, DatasetType, upsert_dataset_from_record
from mbmmi.db import create_engine_readwrite
from mbmmi.env import Settings, get_settings
from mbmmi.util.job_utils import (
    calculate_1per_progress_file_count,
    calculate_stage_progress,
)
from mbmmi.util.utils import count_files, get_epoch_seconds

logger = logging.getLogger(__name__)


# 専用のスレッド実行リミッタ
# - 大量ファイル処理時でも、API 全体で使うデフォルト ThreadPool を占有しないようにする
# - 既定値は 4。同時実行数は環境変数 MMI_DATASET_COPY_THREADS で調整可能
def _get_default_copy_concurrency() -> int:
    value = os.environ.get("MMI_DATASET_COPY_THREADS", "4")
    try:
        n = int(value)
        return max(1, n)
    except ValueError:
        return 4


_COPY_LIMITER = CapacityLimiter(_get_default_copy_concurrency())


class CopyJobProcessor:
    """
    COPYジョブプロセッサ

    VALIDATION → COPY → DB_REGISTRATION のステージを順次実行
    """

    # 各ステージの進捗率の重み
    VALIDATION_WEIGHT = 10
    COPY_WEIGHT = 80
    DB_REGISTRATION_WEIGHT = 10

    def __init__(
        self,
        job: DatasetCreateJob,
        registry: JobRegistry,
        dataset_engine_factory: Callable[[], Engine] | None = None,
        settings_factory: Callable[[], Settings] | None = None,
    ):
        """
        初期化

        Args:
            job: 処理対象のジョブ
            registry: ジョブレジストリ
            dataset_engine_factory: Dataset DB Engineを生成するファクトリ関数
            settings_factory: Settingsを生成するファクトリ関数
        """
        self.job: DatasetCreateJob = job
        self.registry: JobRegistry = registry
        self.settings_factory: Callable[[], Settings] = settings_factory or get_settings
        self.dataset_engine_factory: Callable[[], Engine] = dataset_engine_factory or (
            lambda: self._default_dataset_engine_factory(self.settings_factory)
        )
        # 進捗管理用の変数
        self._processed_files: int = 0
        self._total_files: int = 0
        self._progress_1_per_files: int = 0
        self._last_processed_files: int = 0

    @staticmethod
    def _default_dataset_engine_factory(
        settings_factory: Callable[[], Settings],
    ) -> Engine:
        """デフォルトのDataset DBエンジンファクトリ

        Args:
            settings_factory: Settingsを生成するファクトリ関数

        Returns:
            Engine: Dataset DB Engine
        """
        settings: Settings = settings_factory()
        engine = create_engine_readwrite(settings.dataset_db)
        Dataset.__table__.create(bind=engine, checkfirst=True)
        return engine

    async def _update_copy_progress(self) -> None:
        """COPYステージのファイル処理完了時の進捗更新

        ファイル処理が1件完了するたびに呼び出されますが、
        進捗率1%分のファイル数を処理、または最後のファイルの場合のみ更新します。
        """
        self._processed_files += 1
        # 進捗率1%分のファイル数を処理、または最後のファイルの場合に更新
        if (
            self._processed_files - self._last_processed_files
            >= self._progress_1_per_files
            or self._processed_files == self._total_files
        ):
            # 進捗率計算
            total_progress = calculate_stage_progress(
                self._processed_files,
                self._total_files,
                self.COPY_WEIGHT,
                self.VALIDATION_WEIGHT,
            )
            await self.registry.update_progress(
                self.job.job_id,
                JobStage.COPY,
                total_progress,
            )
            self._last_processed_files = self._processed_files

    async def execute(self) -> None:
        """
        COPYジョブを実行

        VALIDATION -> COPY -> DB_REGISTRATION の順で実行し、
        COPY ステージ終了までキャンセルフラグを監視する
        """
        try:
            # VALIDATION ステージ
            await self._run_validation()

            if self.job.is_cancelled:
                await self._handle_cancel()
                return

            # COPY ステージ
            await self._run_copy()

            if self.job.is_cancelled:
                await self._handle_cancel()
                return

            # DB_REGISTRATION ステージ
            await self._run_db_registration()

            # 完了
            await self.registry.update_status(
                self.job.job_id,
                DatasetJobStatus.COMPLETED,
            )
            await self.registry.update_progress(
                self.job.job_id,
                JobStage.DB_REGISTRATION,
                100,
            )

        except SourceNotFoundError as e:
            logger.exception("Source not found during job execution")
            await self._handle_error(
                error_code=e.error_code,
                source_type=e.source_type,
                metadata=e.metadata,
            )
        except ExceptionGroup as eg:
            # TaskGroup内で発生した例外を処理
            source_not_found_error = None
            for exc in eg.exceptions:
                if isinstance(exc, SourceNotFoundError):
                    source_not_found_error = exc
                    break

            if source_not_found_error:
                logger.exception("Source not found during job execution (in TaskGroup)")
                await self._handle_error(
                    error_code=source_not_found_error.error_code,
                    source_type=source_not_found_error.source_type,
                    metadata=source_not_found_error.metadata,
                )
            else:
                logger.exception("Error during copy job execution (ExceptionGroup)")
                await self._handle_error(
                    error_code=DatasetJobErrorCode.OTHER,
                )
        except Exception:
            logger.exception("Error during copy job execution")
            await self._handle_error(
                error_code=DatasetJobErrorCode.OTHER,
            )

    async def _run_validation(self) -> None:
        """
        VALIDATIONステージを実行

        コピー元Datasetの存在チェックを行う

        Raises:
            SourceNotFoundError: コピー元Datasetが存在しない場合
        """
        await self.registry.update_progress(
            self.job.job_id,
            JobStage.VALIDATION,
            0,
        )

        # - コピー元Dataset (source_dataset_name) の存在確認
        source_dataset_path = DatasetPath(
            self.settings_factory().dataset_dir,
            self.job.source_dataset_type,
            self.job.source_dataset_name,
        )
        dataset_dir = anyio.Path(source_dataset_path.dataset_dir())
        if not await dataset_dir.exists():
            raise SourceNotFoundError(
                "Dataset",
                DatasetJobErrorCode.SOURCE_NOT_FOUND,
                {
                    "dataset_type": self.job.source_dataset_type,
                    "dataset_name": self.job.source_dataset_name,
                },
            )

        # 必須ファイルの存在確認
        required_files = [
            ("dataset.arrow", anyio.Path(source_dataset_path.dataset_arrow())),
            ("annotation.arrow", anyio.Path(source_dataset_path.annotation_arrow())),
            ("predicted.arrow", anyio.Path(source_dataset_path.predicted_arrow())),
        ]

        for _file_name, file_path in required_files:
            if not await file_path.exists():
                raise SourceNotFoundError(
                    "Dataset",
                    DatasetJobErrorCode.SOURCE_NOT_FOUND,
                    {
                        "dataset_type": self.job.source_dataset_type,
                        "dataset_name": self.job.source_dataset_name,
                        "file_name": str(file_path),
                    },
                )

        await self.registry.update_progress(
            self.job.job_id,
            JobStage.VALIDATION,
            self.VALIDATION_WEIGHT,
        )

    async def _run_copy(self) -> None:
        """
        COPYステージを実行

        コピー元Dataset のファイルをコピー先にコピーする

        Raises:
            SourceNotFoundError: コピー処理中にファイルが見つからない場合
        """
        try:
            await self.registry.update_progress(
                self.job.job_id,
                JobStage.COPY,
                self.VALIDATION_WEIGHT,
            )

            # コピー元 / コピー先のパスを構築
            settings = self.settings_factory()
            src_dataset_path = DatasetPath(
                settings.dataset_dir,
                self.job.source_dataset_type,
                self.job.source_dataset_name,
            )
            dst_dataset_path = DatasetPath(
                settings.dataset_dir,
                self.job.dataset_type,
                self.job.dataset_name,
            )

            src_dir = src_dataset_path.dataset_dir()
            dst_dir = dst_dataset_path.dataset_dir()

            # コピー先ディレクトリを作成
            await anyio.Path(dst_dir).mkdir(parents=True, exist_ok=True)
            # 作業途中マーカーファイルを作成
            working_marker = anyio.Path(dst_dataset_path.dataset_working_marker())
            await working_marker.touch()

            total_files = await anyio.to_thread.run_sync(lambda: count_files(src_dir))

            # 進捗管理用の変数を初期化
            self._processed_files = 0
            self._total_files = total_files
            self._last_processed_files = 0
            self._progress_1_per_files = calculate_1per_progress_file_count(
                total_files, self.COPY_WEIGHT
            )

            # ~/mmi/data/Dataset/{type}/{name}直下のエントリを取得
            direct_entries = list(src_dir.iterdir())

            # コピー処理
            for item in direct_entries:
                if self.job.is_cancelled:
                    return

                target = dst_dir / item.name
                if item.is_dir():
                    if item.name == "Sources":
                        await self._hardlink_tree(item, target)
                    else:
                        await self._copy_tree(item, target)
                else:
                    await anyio.to_thread.run_sync(
                        partial(shutil.copy2, item, target),
                        limiter=_COPY_LIMITER,
                    )
                    await self._update_copy_progress()

        except FileNotFoundError as e:
            raise SourceNotFoundError(
                "Dataset",
                DatasetJobErrorCode.SOURCE_DELETED_DURING_CREATION,
                {
                    "dataset_type": self.job.source_dataset_type,
                    "dataset_name": self.job.source_dataset_name,
                    "file_name": str(e.filename),
                },
            ) from e

    async def _run_db_registration(self) -> None:
        """
        DB_REGISTRATIONステージを実行

        Dataset レコードの作成と、関連ファイルの確定を行う

        Raises:
            Exception: DB登録処理中に発生した例外
        """
        await self.registry.update_progress(
            self.job.job_id,
            JobStage.DB_REGISTRATION,
            self.VALIDATION_WEIGHT + self.COPY_WEIGHT,
        )

        # Datasetテーブルに新規レコードを追加
        dataset_engine = self.dataset_engine_factory()
        current_time = get_epoch_seconds()
        settings = self.settings_factory()
        dst_dataset_path = DatasetPath(
            settings.dataset_dir,
            self.job.dataset_type,
            self.job.dataset_name,
        )

        # record.json を作成
        dataset_record = DatasetRecord(
            dataset_name=self.job.dataset_name,
            dataset_type=DatasetType(self.job.dataset_type),
            created_date=current_time,
            last_modified_date=current_time,
        )

        try:
            await dataset_record.write_tmp(settings)

            # DBにレコードを追加
            with dataset_engine.begin() as conn:
                upsert_dataset_from_record(conn, dataset_record)
                # record.json.tmpファイルを正式なファイルにリネーム
                await dataset_record.finalize_tmp(settings)
                # 作業途中マーカーファイルを削除
                working_marker = anyio.Path(dst_dataset_path.dataset_working_marker())
                await working_marker.unlink(missing_ok=True)

            # DB登録完了時の進捗更新
            await self.registry.update_progress(
                self.job.job_id,
                JobStage.DB_REGISTRATION,
                100,
            )
        except Exception:
            # ロールバック時は一時ファイルを削除
            await dataset_record.cleanup_tmp(settings)
            raise
        finally:
            dataset_engine.dispose()

    async def _walk_and_process_files(
        self,
        src_dir: Path,
        dst_dir: Path,
        file_processor: Callable[[Path, Path], None],
        chunk_size: int = 100,
    ) -> None:
        """ディレクトリツリーを走査し、ファイルをチャンク単位でバッチ処理する

        大量ファイル時のタスク数削減のため、chunk_size単位でバッチ処理する。
        各チャンクは1つのスレッドで順次処理し、チャンク間は並列実行する。

        Args:
            src_dir: コピー元ディレクトリ
            dst_dir: コピー先ディレクトリ
            file_processor: ファイル処理関数 (src_file, dst_file) を受け取る
            chunk_size: 1チャンクあたりのファイル数 (既定100)
        """
        # ファイルリストを事前に収集
        file_pairs: list[tuple[Path, Path]] = []
        for root, _dirs, files in os.walk(src_dir):
            rel = Path(root).relative_to(src_dir)
            dst_root = dst_dir / rel
            await anyio.Path(dst_root).mkdir(parents=True, exist_ok=True)

            for f in files:
                src_file = Path(root) / f
                dst_file = dst_root / f
                file_pairs.append((src_file, dst_file))

        # チャンクに分割して並列実行
        async with anyio.create_task_group() as tg:
            for i in range(0, len(file_pairs), chunk_size):
                if self.job.is_cancelled:
                    return
                chunk = file_pairs[i : i + chunk_size]
                tg.start_soon(self._process_files_batch, chunk, file_processor)

    async def _process_files_batch(
        self,
        file_pairs: list[tuple[Path, Path]],
        file_processor: Callable[[Path, Path], None],
    ) -> None:
        """複数ファイルを1スレッドでバッチ処理

        Args:
            file_pairs: (src_file, dst_file) のタプルリスト
            file_processor: ファイル処理関数
        """

        def _batch_process():
            for src_file, dst_file in file_pairs:
                try:
                    file_processor(src_file, dst_file)
                except FileNotFoundError as e:
                    file_name = e.filename or str(src_file)
                    raise SourceNotFoundError(
                        "Dataset",
                        DatasetJobErrorCode.SOURCE_DELETED_DURING_CREATION,
                        {
                            "dataset_type": self.job.source_dataset_type,
                            "dataset_name": self.job.source_dataset_name,
                            "file_name": str(file_name),
                        },
                    ) from e

        # バッチ全体を1つのスレッドで実行
        await anyio.to_thread.run_sync(_batch_process, limiter=_COPY_LIMITER)

        # 進捗更新 (バッチ単位)
        self._processed_files += len(file_pairs)
        if (
            self._processed_files - self._last_processed_files
            >= self._progress_1_per_files
            or self._processed_files == self._total_files
        ):
            total_progress = calculate_stage_progress(
                self._processed_files,
                self._total_files,
                self.COPY_WEIGHT,
                self.VALIDATION_WEIGHT,
            )
            await self.registry.update_progress(
                self.job.job_id,
                JobStage.COPY,
                total_progress,
            )
            self._last_processed_files = self._processed_files

    async def _hardlink_tree(
        self,
        src_sources_dir: Path,
        dst_sources_dir: Path,
    ) -> None:
        """src_sources_dir配下のファイルをハードリンクで複製する

        - ディレクトリ構造はそのまま作成
        - ファイルは可能なら `os.link` でハードリンクを作成
        - 失敗時 (異なるファイルシステム等) はエラーを送出

        Args:
            src_sources_dir: コピー元のSourcesディレクトリ
            dst_sources_dir: コピー先のSourcesディレクトリ

        Raises:
            OSError: ハードリンク作成に失敗した場合
        """

        def hardlink_file(src_file: Path, dst_file: Path) -> None:
            os.link(src_file, dst_file)

        await self._walk_and_process_files(
            src_sources_dir, dst_sources_dir, hardlink_file
        )

    async def _copy_tree(
        self,
        src_dir: Path,
        dst_dir: Path,
    ) -> None:
        """Sources以外のディレクトリを再帰コピーし、ファイル単位で進捗更新する

        Args:
            src_dir: コピー元ディレクトリ
            dst_dir: コピー先ディレクトリ
        """

        def copy_file(src_file: Path, dst_file: Path) -> None:
            shutil.copy2(src_file, dst_file)

        await self._walk_and_process_files(src_dir, dst_dir, copy_file)

    async def _handle_cancel(self) -> None:
        """
        キャンセル処理

        ステージに応じて部分的にコピーされたファイルを削除
        """
        await self.registry.update_status(
            self.job.job_id,
            DatasetJobStatus.CANCELED,
        )

        # ロールバック: コピーファイルのクリーンアップ
        await self._rollback()

    async def _handle_error(
        self,
        error_code: DatasetJobErrorCode,
        source_type: str | None = None,
        metadata: dict | None = None,
    ) -> None:
        """
        エラー処理

        Args:
            error_code: エラーコード
            source_type: ソースタイプ
            metadata: エラーメタデータ
        """
        await self.registry.update_status(
            self.job.job_id,
            DatasetJobStatus.FAILED,
            error_code=error_code,
            source_type=source_type,
            metadata=metadata,
        )

        # ロールバック: コピーファイルのクリーンアップ
        await self._rollback()

    async def _rollback(self) -> None:
        """
        ロールバック処理

        作成されたディレクトリ、DBレコードを削除する。
        DB登録成功後にキャンセルされた場合も、データ整合性のため削除を実行する。
        各削除処理は独立して試行され、一方が失敗しても他方は実行される。
        """
        dst_dataset_path = DatasetPath(
            self.settings_factory().dataset_dir,
            self.job.dataset_type,
            self.job.dataset_name,
        )

        # DBレコード削除
        dataset_engine = self.dataset_engine_factory()
        try:
            dataset_type = DatasetType(self.job.dataset_type)
            with dataset_engine.begin() as conn:
                conn.execute(
                    Dataset.__table__.delete().where(
                        (Dataset.__table__.c.datasetName == self.job.dataset_name)
                        & (Dataset.__table__.c.datasetType == dataset_type)
                    )
                )
        except Exception:
            # DB削除失敗はログに記録するが、ディレクトリ削除は継続
            logger.exception(
                "Failed to delete DB record during rollback: dataset_name=%s, dataset_type=%s",
                self.job.dataset_name,
                self.job.dataset_type,
            )
        finally:
            dataset_engine.dispose()

        # ディレクトリ削除
        try:
            dst_dir = anyio.Path(dst_dataset_path.dataset_dir())
            await anyio.to_thread.run_sync(partial(shutil.rmtree, str(dst_dir)))
        except FileNotFoundError:
            # ディレクトリが存在しない場合は無視
            pass
        except OSError:
            # ロールバック中のエラーはログに記録するが処理は継続
            logger.exception(
                "Failed to remove directory during rollback: %s",
                dst_dir,
            )
