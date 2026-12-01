"""Datasetジョブタイムアウト監視タスクのテスト"""

import time
from unittest.mock import AsyncMock, MagicMock, patch

import anyio
import pytest

from mbmmi.dataset.create_job import DatasetCreateJob, DatasetJobStatus, JobType
from webapp.tasks.dataset_job import watch_dataset_job_timeout


def _get_cancelled_error():
    """anyioのキャンセル例外を取得する。

    anyioバックエンドの判定が必要なため、実行時に取得する。
    """
    return anyio.get_cancelled_exc_class()


class TestWatchDatasetJobTimeout:
    """watch_dataset_job_timeout関数のテスト"""

    # タイムアウト設定 (秒) ※ dataset_job.py と同じ値にすること
    progress_check_timeout = 30

    @pytest.mark.anyio
    async def test_timeout_processing_job_cancelled(self):
        """PROCESSING状態のジョブがタイムアウトした場合、キャンセルされる"""
        # モックジョブの作成
        job = DatasetCreateJob(
            job_id="test-job-timeout",
            job_type=JobType.ADD,
            dataset_name="TestDataset",
            dataset_type="ADC",
        )
        job.last_progress_check = time.time() - (
            # タイムアウト超過
            self.progress_check_timeout + 5
        )

        # モックレジストリの作成
        registry = MagicMock()
        registry.get_all_processing_jobs = AsyncMock(return_value=[job])
        registry.get_all_completed_jobs = AsyncMock(return_value=[])
        registry.cancel = AsyncMock(return_value=True)

        cancelled_error = _get_cancelled_error()

        # タイムアウト監視タスクを実行(1回だけ)
        with patch("webapp.tasks.dataset_job.sleep", side_effect=cancelled_error):
            try:
                await watch_dataset_job_timeout(registry)
            except cancelled_error:
                pass

        # キャンセルが呼ばれたことを確認
        registry.cancel.assert_called_once_with("test-job-timeout")

    @pytest.mark.anyio
    async def test_no_timeout_processing_job_not_cancelled(self):
        """PROCESSING状態のジョブがタイムアウトしていない場合、キャンセルされない"""
        # モックジョブの作成
        job = DatasetCreateJob(
            job_id="test-job-no-timeout",
            job_type=JobType.COPY,
            dataset_name="TestDataset",
            dataset_type="ADC",
        )
        job.last_progress_check = time.time() - (
            # タイムアウト未満
            self.progress_check_timeout - 5
        )

        # モックレジストリの作成
        registry = MagicMock()
        registry.get_all_processing_jobs = AsyncMock(return_value=[job])
        registry.get_all_completed_jobs = AsyncMock(return_value=[])
        registry.cancel = AsyncMock()

        cancelled_error = _get_cancelled_error()

        # タイムアウト監視タスクを実行(1回だけ)
        with patch("webapp.tasks.dataset_job.sleep", side_effect=cancelled_error):
            try:
                await watch_dataset_job_timeout(registry)
            except cancelled_error:
                pass

        # キャンセルが呼ばれていないことを確認
        registry.cancel.assert_not_called()

    @pytest.mark.anyio
    async def test_completed_job_removed_after_retention(self):
        """完了状態のジョブが保持期間を超えた場合、削除される"""
        # モックジョブの作成
        job = DatasetCreateJob(
            job_id="test-job-completed",
            job_type=JobType.ADD,
            dataset_name="TestDataset",
            dataset_type="ADC",
        )
        job.status = DatasetJobStatus.COMPLETED
        job.completed_at = time.time() - 3700  # 3700秒前(3600秒を超過)

        # モックレジストリの作成
        registry = MagicMock()
        registry.get_all_processing_jobs = AsyncMock(return_value=[])
        registry.get_all_completed_jobs = AsyncMock(return_value=[job])
        registry.remove = AsyncMock()

        cancelled_error = _get_cancelled_error()

        # タイムアウト監視タスクを実行(1回だけ)
        with patch("webapp.tasks.dataset_job.sleep", side_effect=cancelled_error):
            try:
                await watch_dataset_job_timeout(registry)
            except cancelled_error:
                pass

        # 削除が呼ばれたことを確認
        registry.remove.assert_called_once_with("test-job-completed")

    @pytest.mark.anyio
    async def test_completed_job_not_removed_within_retention(self):
        """完了状態のジョブが保持期間内である場合、削除されない"""
        # モックジョブの作成
        job = DatasetCreateJob(
            job_id="test-job-retained",
            job_type=JobType.COPY,
            dataset_name="TestDataset",
            dataset_type="ADC",
        )
        job.status = DatasetJobStatus.FAILED
        job.completed_at = time.time() - 3000  # 3000秒前(3600秒未満)

        # モックレジストリの作成
        registry = MagicMock()
        registry.get_all_processing_jobs = AsyncMock(return_value=[])
        registry.get_all_completed_jobs = AsyncMock(return_value=[job])
        registry.remove = AsyncMock()

        cancelled_error = _get_cancelled_error()

        # タイムアウト監視タスクを実行(1回だけ)
        with patch("webapp.tasks.dataset_job.sleep", side_effect=cancelled_error):
            try:
                await watch_dataset_job_timeout(registry)
            except cancelled_error:
                pass

        # 削除が呼ばれていないことを確認
        registry.remove.assert_not_called()

    @pytest.mark.anyio
    async def test_exception_handling(self):
        """例外が発生した場合、ログが出力される"""
        # モックレジストリの作成(例外を投げる)
        registry = MagicMock()
        registry.get_all_processing_jobs = AsyncMock(
            side_effect=Exception("Test error")
        )
        registry.get_all_completed_jobs = AsyncMock(return_value=[])

        cancelled_error = _get_cancelled_error()

        # ログをキャプチャ
        with patch("webapp.tasks.dataset_job.logger") as mock_logger:
            # タイムアウト監視タスクを実行(1回だけ)
            with patch(
                "webapp.tasks.dataset_job.sleep",
                side_effect=cancelled_error,
            ):
                try:
                    await watch_dataset_job_timeout(registry)
                except cancelled_error:
                    pass

            # 例外ログが呼ばれたことを確認
            mock_logger.exception.assert_called_once_with(
                "[DatasetJob] Error in watch_dataset_job_timeout"
            )

    @pytest.mark.anyio
    async def test_multiple_jobs_handled(self):
        """複数のジョブが適切に処理される"""
        # モックジョブの作成
        timeout_job = DatasetCreateJob(
            job_id="test-job-timeout",
            job_type=JobType.ADD,
            dataset_name="TimeoutDataset",
            dataset_type="ADC",
        )
        timeout_job.last_progress_check = time.time() - 200

        completed_job = DatasetCreateJob(
            job_id="test-job-completed",
            job_type=JobType.COPY,
            dataset_name="CompletedDataset",
            dataset_type="ADC",
        )
        completed_job.status = DatasetJobStatus.COMPLETED
        completed_job.completed_at = time.time() - 3700

        # モックレジストリの作成
        registry = MagicMock()
        registry.get_all_processing_jobs = AsyncMock(return_value=[timeout_job])
        registry.get_all_completed_jobs = AsyncMock(return_value=[completed_job])
        registry.cancel = AsyncMock(return_value=True)
        registry.remove = AsyncMock()

        cancelled_error = _get_cancelled_error()

        # タイムアウト監視タスクを実行 (1回だけ)
        with patch("webapp.tasks.dataset_job.sleep", side_effect=cancelled_error):
            try:
                await watch_dataset_job_timeout(registry)
            except cancelled_error:
                pass

        # キャンセルと削除が呼ばれたことを確認
        registry.cancel.assert_called_once_with("test-job-timeout")
        registry.remove.assert_called_once_with("test-job-completed")
