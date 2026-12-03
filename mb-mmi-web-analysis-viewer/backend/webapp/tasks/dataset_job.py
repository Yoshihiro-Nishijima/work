"""Datasetジョブのタイムアウト監視タスク"""

import time
from logging import getLogger

from anyio import sleep
from mbmmi.dataset.create_job import JobRegistry

logger = getLogger("uvicorn.mmi.dataset_job")


async def watch_dataset_job_timeout(registry: JobRegistry) -> None:
    """
    Datasetジョブのタイムアウト監視タスク

    定期的に以下をチェックし、自動処理を実行:
    - PROCESSING状態のジョブ: 3分間進捗確認がない場合、キャンセル
    - 完了状態のジョブ: 完了から60分経過後、削除

    Args:
        registry: ジョブレジストリ
    """
    # タイムアウト設定 (秒)
    progress_check_timeout = 30
    completed_job_retention = 3600
    check_interval = 30

    logger.info("[DatasetJob] Start Dataset Job Watcher.")

    while True:
        try:
            current_time = time.time()

            # PROCESSING状態のジョブ: 3分間進捗確認がない場合、キャンセル
            processing_jobs = await registry.get_all_processing_jobs()
            for job in processing_jobs:
                elapsed = current_time - job.last_progress_check
                if elapsed > progress_check_timeout:
                    logger.warning(
                        f"[DatasetJob] Cancelling timed out "
                        f"{job.job_type.value.lower()} dataset job {job.job_id} "
                        f"({job.dataset_name})"
                    )
                    await registry.cancel(job.job_id)

            # 完了状態のジョブ: 完了から60分経過後、削除
            completed_jobs = await registry.get_all_completed_jobs()
            for job in completed_jobs:
                if job.completed_at is not None:
                    elapsed = current_time - job.completed_at
                    if elapsed > completed_job_retention:
                        logger.debug(
                            f"[DatasetJob] Removing completed job {job.job_id}"
                            f" ({job.dataset_name}) after {elapsed:.0f}s"
                            f" (status: {job.status})"
                        )
                        await registry.remove(job.job_id)

        except Exception:
            logger.exception("[DatasetJob] Error in watch_dataset_job_timeout")

        await sleep(check_interval)
