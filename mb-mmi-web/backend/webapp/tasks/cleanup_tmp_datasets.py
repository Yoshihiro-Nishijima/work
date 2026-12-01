import os
import shutil
from collections.abc import AsyncIterator
from logging import getLogger
from pathlib import Path

import anyio

from mbmmi.dataset.create_job import JobRegistry
from mbmmi.dataset.path import DatasetPath
from mbmmi.env import get_settings

logger = getLogger("uvicorn.mmi.dataset_cleanup")

# 一度に処理するバッチサイズ (イベントループに制御を戻す頻度)
CLEANUP_BATCH_SIZE = 50


def _scan_directory_sync(dataset_root: Path) -> list[tuple[Path, str, str]]:
    """
    dataset_root配下を同期的に走査し、`.working`マーカーを含むdatasetディレクトリを収集する。

    この関数はスレッドプールで実行されることを想定している。
    走査は`os.scandir`で行い、存在チェックは行わずに例外でスキップする。

    Args:
        dataset_root: 走査対象のルートディレクトリ

    Returns:
        directories_to_remove: (dataset_dir_path, dataset_type_dir_name, dataset_name)
            のタプルを要素とするリスト
    """
    directories_to_remove: list[tuple[Path, str, str]] = []

    with os.scandir(dataset_root) as type_scan:
        for type_entry in type_scan:
            # ディレクトリエントリのみ対象
            try:
                if not type_entry.is_dir(follow_symlinks=False):
                    continue
            except (FileNotFoundError, PermissionError):
                continue

            dataset_type_dir = type_entry.name
            type_path = Path(type_entry.path)

            # dataset_name ディレクトリを探索
            try:
                with os.scandir(type_path) as name_scan:
                    for name_entry in name_scan:
                        try:
                            if not name_entry.is_dir(follow_symlinks=False):
                                continue
                        except (FileNotFoundError, PermissionError):
                            continue

                        dataset_name_dir = Path(name_entry.path)
                        dataset_name = name_entry.name

                        # `.working` マーカーファイルの存在確認
                        working_marker_path = DatasetPath(
                            dataset_root, dataset_type_dir, dataset_name
                        ).dataset_working_marker()
                        try:
                            has_working_marker = working_marker_path.is_file(
                                follow_symlinks=False
                            )
                        except (FileNotFoundError, PermissionError):
                            continue

                        if not has_working_marker:
                            continue

                        # 削除対象としてリストに追加
                        directories_to_remove.append(
                            (dataset_name_dir, dataset_type_dir, dataset_name)
                        )
            except (FileNotFoundError, PermissionError):
                # type_path が消えている/権限なし等はスキップ
                continue

    return directories_to_remove


async def _find_directories_to_remove(
    dataset_root: Path,
) -> AsyncIterator[tuple[Path, str, str]]:
    """
    dataset_root配下を非同期的に走査し、`.working`マーカーを含むdatasetディレクトリをyieldする。

    大量のディレクトリが存在する場合でもイベントループをブロックしないよう、
    スレッドプールで同期処理を実行し、バッチごとに結果をyieldする。

    Args:
        dataset_root: 走査対象のルートディレクトリ

    Yields:
        (dataset_dir_path, dataset_type_dir_name, dataset_name) のタプル
    """
    # 同期的なスキャン処理をスレッドプールで実行
    directories = await anyio.to_thread.run_sync(_scan_directory_sync, dataset_root)

    # バッチサイズごとにyieldしてイベントループに制御を戻す
    for i, item in enumerate(directories):
        yield item
        # 一定件数ごとにイベントループに制御を戻す
        if (i + 1) % CLEANUP_BATCH_SIZE == 0:
            # ベントループに制御を明示的に返すための小さなスリープ
            await anyio.sleep(0)


async def cleanup_tmp_datasets(registry: JobRegistry) -> None:
    """
    サービス起動時に作業中ファイル(.working)を持つdatasetディレクトリを削除

    前回のクラッシュなどで残された作業中ファイルを安全に削除する。
    実行中ジョブのdatasetは保護される。

    処理フロー:
    1. dataset_dir 配下のディレクトリを非同期的にスキャン
    2. 削除対象を見つけ次第、逐次削除を実行
       - 削除直前に実行中ジョブをチェックし、実行中の場合はスキップ
       - バッチごとにイベントループに制御を戻してブロッキングを防ぐ

    大量ディレクトリ対応:
    - スレッドプールでI/O処理を実行し、イベントループをブロックしない
    - ストリーミング処理でメモリ効率を保つ

    Args:
        registry: ジョブレジストリ
    """
    logger.info("[DatasetCleanup] Starting cleanup of temporary dataset files.")

    try:
        settings = get_settings()
        dataset_root = Path(settings.dataset_dir)

        # 削除対象ディレクトリを非同期的に走査・削除
        total_cleaned = 0
        total_scanned = 0

        try:
            async for (
                dataset_name_dir,
                dataset_type_dir,
                dataset_name,
            ) in _find_directories_to_remove(dataset_root):
                total_scanned += 1

                # ディレクトリ名からdatasetType に変換
                dataset_type = DatasetPath.FILESYSTEM_TYPE_REVERSE_MAP.get(
                    dataset_type_dir, dataset_type_dir
                )

                # 削除直前に実行中ジョブをチェック
                if await registry.is_dataset_processing(dataset_type, dataset_name):
                    logger.info(
                        f"[DatasetCleanup] Skipping {dataset_type_dir}/{dataset_name} "
                        f"(job is processing) ({total_scanned} scanned)"
                    )
                    continue

                # 削除処理をスレッドプールで実行
                try:
                    await anyio.to_thread.run_sync(shutil.rmtree, dataset_name_dir)
                    total_cleaned += 1
                    logger.info(
                        f"[DatasetCleanup] Successfully removed "
                        f"{dataset_type_dir}/{dataset_name} ({total_scanned} scanned)"
                    )
                except Exception:
                    logger.exception(
                        f"[DatasetCleanup] Failed to remove "
                        f"{dataset_type_dir}/{dataset_name}"
                    )

        except FileNotFoundError:
            # ルートディレクトリが存在しない場合は何もしない
            logger.info(
                f"[DatasetCleanup] Dataset root missing: {dataset_root}. Skipping."
            )
            return
        except PermissionError:
            logger.warning(
                f"[DatasetCleanup] Permission denied scanning: {dataset_root}. "
                "Skipping."
            )
            return

        if total_scanned == 0:
            logger.info(
                "[DatasetCleanup] No temporary datasets found. Nothing to clean."
            )
        else:
            logger.info(
                f"[DatasetCleanup] Cleanup completed. "
                f"Removed {total_cleaned} incomplete dataset(s)"
            )

    except Exception:
        logger.exception("[DatasetCleanup] Unexpected error during cleanup")
