"""Dataset作成ジョブ管理のテスト"""

import time

import anyio
import pytest

from mbmmi.dataset.create_job import (
    DatasetCreateJob,
    DatasetJobStatus,
    JobRegistry,
    JobStage,
    JobType,
    get_job_registry,
)


class TestJobRegistry:
    """JobRegistryのテスト"""

    @pytest.mark.anyio
    async def test_register_and_get(self):
        """ジョブの登録と取得"""
        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="test-job-1",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="TestDataset",
        )

        await registry.register(job)
        retrieved_job = await registry.get("test-job-1")

        assert retrieved_job is not None
        assert retrieved_job.job_id == "test-job-1"
        assert retrieved_job.job_type == JobType.ADD
        assert retrieved_job.dataset_name == "TestDataset"
        assert retrieved_job.status == DatasetJobStatus.PROCESSING
        assert retrieved_job.progress == 0

    @pytest.mark.anyio
    async def test_get_nonexistent_job(self):
        """存在しないジョブの取得"""
        registry = JobRegistry()
        job = await registry.get("nonexistent-job")
        assert job is None

    @pytest.mark.anyio
    async def test_update_status(self):
        """ジョブステータスの更新"""
        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="test-job-2",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="TestDataset",
        )
        await registry.register(job)

        await registry.update_status(
            "test-job-2",
            DatasetJobStatus.COMPLETED,
        )

        updated_job = await registry.get("test-job-2")
        assert updated_job is not None
        assert updated_job.status == DatasetJobStatus.COMPLETED

    @pytest.mark.anyio
    async def test_update_status_with_error(self):
        """エラー付きステータス更新"""
        from mbmmi.dataset.create_job import DatasetJobErrorCode

        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="test-job-3",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="TestDataset",
        )
        await registry.register(job)

        await registry.update_status(
            "test-job-3",
            DatasetJobStatus.FAILED,
            error_code=DatasetJobErrorCode.OTHER,
            source_type="Result",
            metadata={"test": "metadata"},
        )

        updated_job = await registry.get("test-job-3")
        assert updated_job is not None
        assert updated_job.status == DatasetJobStatus.FAILED
        assert updated_job.error_code == DatasetJobErrorCode.OTHER
        assert updated_job.source_type == "Result"
        assert updated_job.metadata == {"test": "metadata"}

    @pytest.mark.anyio
    async def test_update_progress(self):
        """ジョブ進捗の更新"""
        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="test-job-4",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="TestDataset",
        )
        await registry.register(job)

        await registry.update_progress(
            "test-job-4",
            JobStage.IMPORT,
            50,
        )

        updated_job = await registry.get("test-job-4")
        assert updated_job is not None
        assert updated_job.stage == JobStage.IMPORT
        assert updated_job.progress == 50

    @pytest.mark.anyio
    async def test_cancel_processing_job(self):
        """処理中ジョブのキャンセル"""
        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="test-job-5",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="TestDataset",
        )
        await registry.register(job)

        success = await registry.cancel("test-job-5")
        assert success is True

        updated_job = await registry.get("test-job-5")
        assert updated_job is not None
        assert updated_job.is_cancelled

    @pytest.mark.anyio
    async def test_cancel_completed_job(self):
        """完了済みジョブのキャンセル"""
        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="test-job-6",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="TestDataset",
        )
        await registry.register(job)
        await registry.update_status("test-job-6", DatasetJobStatus.COMPLETED)

        success = await registry.cancel("test-job-6")
        assert success is False

    @pytest.mark.anyio
    async def test_cancel_nonexistent_job(self):
        """存在しないジョブのキャンセル"""
        registry = JobRegistry()
        success = await registry.cancel("nonexistent-job")
        assert success is False

    @pytest.mark.anyio
    async def test_remove(self):
        """ジョブの削除"""
        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="test-job-7",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="TestDataset",
        )
        await registry.register(job)

        await registry.remove("test-job-7")
        removed_job = await registry.get("test-job-7")
        assert removed_job is None

    @pytest.mark.anyio
    async def test_concurrent_access(self):
        """並行アクセスのテスト"""
        registry = JobRegistry()

        async def register_job(job_id: str):
            job = DatasetCreateJob(
                job_id=job_id,
                job_type=JobType.ADD,
                dataset_type="ADC",
                dataset_name=f"Dataset-{job_id}",
            )
            await registry.register(job)

        # 複数のジョブを並行登録
        async with anyio.create_task_group() as task_group:
            task_group.start_soon(register_job, "job-1")
            task_group.start_soon(register_job, "job-2")
            task_group.start_soon(register_job, "job-3")
            task_group.start_soon(register_job, "job-4")
            task_group.start_soon(register_job, "job-5")

        # すべてのジョブが正しく登録されていることを確認
        for i in range(1, 6):
            job = await registry.get(f"job-{i}")
            assert job is not None
            assert job.job_id == f"job-{i}"


class TestGetJobRegistry:
    """get_job_registry関数のテスト"""

    def test_singleton(self):
        """シングルトンインスタンスの取得"""
        registry1 = get_job_registry()
        registry2 = get_job_registry()

        assert registry1 is registry2


class TestDatasetCreateJob:
    """DatasetCreateJobのテスト"""

    def test_add_job_initialization(self):
        """ADDジョブの初期化"""
        sources = [
            {"source_type": "Result", "executionDate": 123456, "recipeName": "Recipe1"}
        ]
        job = DatasetCreateJob(
            job_id="test-job",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="TestDataset",
            sources=sources,
        )

        assert job.job_id == "test-job"
        assert job.job_type == JobType.ADD
        assert job.dataset_name == "TestDataset"
        assert job.status == DatasetJobStatus.PROCESSING
        assert job.stage == JobStage.VALIDATION
        assert job.progress == 0
        assert job.error_code is None
        assert len(job.sources) == 1
        assert job.source_dataset_name is None

    def test_copy_job_initialization(self):
        """COPYジョブの初期化"""
        job = DatasetCreateJob(
            job_id="test-job",
            job_type=JobType.COPY,
            dataset_type="ADC",
            dataset_name="NewDataset",
            source_dataset_name="SourceDataset",
            source_dataset_type="ADC",
        )

        assert job.job_id == "test-job"
        assert job.job_type == JobType.COPY
        assert job.dataset_name == "NewDataset"
        assert job.source_dataset_name == "SourceDataset"
        assert job.status == DatasetJobStatus.PROCESSING
        assert job.stage == JobStage.VALIDATION
        assert job.progress == 0
        assert job.error_code is None
        assert len(job.sources) == 0

    def test_is_cancelled(self):
        """キャンセルフラグのテスト"""
        job = DatasetCreateJob(
            job_id="test-job",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="TestDataset",
        )

        assert not job.is_cancelled

        job.is_cancelled = True
        assert job.is_cancelled

    def test_last_progress_check_initialization(self):
        """最終進捗確認時刻の初期化テスト"""
        before = time.time()
        job = DatasetCreateJob(
            job_id="test-job",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="TestDataset",
        )
        after = time.time()

        assert job.last_progress_check is not None
        assert before <= job.last_progress_check <= after

    def test_completed_at_initialization(self):
        """完了時刻の初期化テスト"""
        job = DatasetCreateJob(
            job_id="test-job",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="TestDataset",
        )

        assert job.completed_at is None


class TestJobRegistryTimestamp:
    """JobRegistryのタイムスタンプ管理のテスト"""

    @pytest.mark.anyio
    async def test_update_last_progress_check(self):
        """最終進捗確認時刻の更新"""
        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="test-job-timestamp",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="TestDataset",
        )
        await registry.register(job)

        initial_check = job.last_progress_check

        # 少し待機
        await anyio.sleep(0.1)

        await registry.update_last_progress_check("test-job-timestamp")

        updated_job = await registry.get("test-job-timestamp")
        assert updated_job is not None
        assert updated_job.last_progress_check > initial_check

    @pytest.mark.anyio
    async def test_update_status_sets_completed_at(self):
        """ステータス更新時の完了時刻設定"""
        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="test-job-completed",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="TestDataset",
        )
        await registry.register(job)

        assert job.completed_at is None

        # COMPLETED状態に更新
        before = time.time()
        await registry.update_status("test-job-completed", DatasetJobStatus.COMPLETED)
        after = time.time()

        updated_job = await registry.get("test-job-completed")
        assert updated_job is not None
        assert updated_job.completed_at is not None
        assert before <= updated_job.completed_at <= after

    @pytest.mark.anyio
    async def test_update_status_failed_sets_completed_at(self):
        """FAILED状態への更新時の完了時刻設定"""
        from mbmmi.dataset.create_job import DatasetJobErrorCode

        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="test-job-failed",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="TestDataset",
        )
        await registry.register(job)

        await registry.update_status(
            "test-job-failed",
            DatasetJobStatus.FAILED,
            error_code=DatasetJobErrorCode.OTHER,
        )

        updated_job = await registry.get("test-job-failed")
        assert updated_job is not None
        assert updated_job.completed_at is not None

    @pytest.mark.anyio
    async def test_update_status_canceled_sets_completed_at(self):
        """CANCELED状態への更新時の完了時刻設定"""
        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="test-job-canceled",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="TestDataset",
        )
        await registry.register(job)

        await registry.update_status("test-job-canceled", DatasetJobStatus.CANCELED)

        updated_job = await registry.get("test-job-canceled")
        assert updated_job is not None
        assert updated_job.completed_at is not None

    @pytest.mark.anyio
    async def test_get_all_processing_jobs(self):
        """全PROCESSING状態のジョブ取得"""
        registry = JobRegistry()

        # PROCESSING状態のジョブを作成
        job1 = DatasetCreateJob(
            job_id="test-job-processing-1",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="Dataset1",
        )
        job2 = DatasetCreateJob(
            job_id="test-job-processing-2",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="Dataset2",
        )
        await registry.register(job1)
        await registry.register(job2)

        # 1つを完了状態に変更
        await registry.update_status(
            "test-job-processing-1", DatasetJobStatus.COMPLETED
        )

        # PROCESSING状態のジョブを取得
        processing_jobs = await registry.get_all_processing_jobs()

        assert len(processing_jobs) == 1
        assert processing_jobs[0].job_id == "test-job-processing-2"

    @pytest.mark.anyio
    async def test_get_all_completed_jobs(self):
        """全完了状態のジョブ取得"""
        registry = JobRegistry()

        # 様々な状態のジョブを作成
        job1 = DatasetCreateJob(
            job_id="test-job-completed-1",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="Dataset1",
        )
        job2 = DatasetCreateJob(
            job_id="test-job-completed-2",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="Dataset2",
        )
        job3 = DatasetCreateJob(
            job_id="test-job-completed-3",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="Dataset3",
        )
        await registry.register(job1)
        await registry.register(job2)
        await registry.register(job3)

        # 異なる完了状態に変更
        await registry.update_status("test-job-completed-1", DatasetJobStatus.COMPLETED)
        await registry.update_status("test-job-completed-2", DatasetJobStatus.FAILED)
        # job3はPROCESSINGのまま

        # 完了状態のジョブを取得
        completed_jobs = await registry.get_all_completed_jobs()

        assert len(completed_jobs) == 2
        job_ids = {job.job_id for job in completed_jobs}
        assert "test-job-completed-1" in job_ids
        assert "test-job-completed-2" in job_ids
        assert "test-job-completed-3" not in job_ids


class TestJobRegistryIsDatasetProcessing:
    """JobRegistry.is_dataset_processing のテスト"""

    @pytest.mark.anyio
    async def test_is_dataset_processing_empty_registry_returns_false(self):
        """ジョブ未登録時は False を返す"""
        registry = JobRegistry()
        assert not (await registry.is_dataset_processing("ADC", "DatasetA"))

    @pytest.mark.anyio
    async def test_is_dataset_processing_true_when_matching_processing_job(self):
        """一致する PROCESSING ジョブが存在すれば True"""
        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="job-1",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="DatasetA",
            sources=[],
        )
        await registry.register(job)

        assert await registry.is_dataset_processing("ADC", "DatasetA")

    @pytest.mark.anyio
    async def test_is_dataset_processing_false_when_status_completed(self):
        """一致していても COMPLETED なら False"""
        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="job-2",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="DatasetA",
            sources=[],
        )
        await registry.register(job)
        await registry.update_status(job.job_id, DatasetJobStatus.COMPLETED)

        assert not (await registry.is_dataset_processing("ADC", "DatasetA"))

    @pytest.mark.anyio
    async def test_is_dataset_processing_false_when_status_failed_or_canceled(self):
        """FAILED/CANCELED は対象外"""
        registry = JobRegistry()

        job_failed = DatasetCreateJob(
            job_id="job-failed",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="DatasetA",
            sources=[],
        )
        await registry.register(job_failed)
        await registry.update_status(job_failed.job_id, DatasetJobStatus.FAILED)

        job_canceled = DatasetCreateJob(
            job_id="job-canceled",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="DatasetA",
            sources=[],
        )
        await registry.register(job_canceled)
        await registry.update_status(job_canceled.job_id, DatasetJobStatus.CANCELED)

        assert not (await registry.is_dataset_processing("ADC", "DatasetA"))

    @pytest.mark.anyio
    async def test_is_dataset_processing_false_when_dataset_type_differs(self):
        """DatasetType が異なる場合は False"""
        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="job-3",
            job_type=JobType.ADD,
            dataset_type="D2D",
            dataset_name="DatasetA",
            sources=[],
        )
        await registry.register(job)

        assert not (await registry.is_dataset_processing("ADC", "DatasetA"))

    @pytest.mark.anyio
    async def test_is_dataset_processing_false_when_dataset_name_differs(self):
        """DatasetName が異なる場合は False"""
        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="job-4",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="DatasetB",
            sources=[],
        )
        await registry.register(job)

        assert not (await registry.is_dataset_processing("ADC", "DatasetA"))

    @pytest.mark.anyio
    async def test_is_dataset_processing_multiple_jobs_counts_only_matching(self):
        """複数ジョブの中で一致する PROCESSING のみが対象"""
        registry = JobRegistry()

        job_match = DatasetCreateJob(
            job_id="job-match",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="DatasetA",
            sources=[],
        )
        job_other_type = DatasetCreateJob(
            job_id="job-other-type",
            job_type=JobType.ADD,
            dataset_type="D2D",
            dataset_name="DatasetA",
            sources=[],
        )
        job_other_name = DatasetCreateJob(
            job_id="job-other-name",
            job_type=JobType.ADD,
            dataset_type="ADC",
            dataset_name="DatasetB",
            sources=[],
        )

        await registry.register(job_match)
        await registry.register(job_other_type)
        await registry.register(job_other_name)

        # 他のジョブを COMPLETED/FAILED にしても、対象が PROCESSING なら True
        await registry.update_status(job_other_type.job_id, DatasetJobStatus.COMPLETED)
        await registry.update_status(job_other_name.job_id, DatasetJobStatus.FAILED)

        assert await registry.is_dataset_processing("ADC", "DatasetA")
