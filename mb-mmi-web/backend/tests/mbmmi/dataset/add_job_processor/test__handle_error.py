"""ADDジョブプロセッサのエラーハンドリング関連テスト"""

# ruff: noqa: SLF001
import pytest

from mbmmi.dataset.add_job_processor import AddJobProcessor
from mbmmi.dataset.create_job import (
    DatasetCreateJob,
    DatasetJobErrorCode,
    DatasetJobStatus,
    JobRegistry,
    JobType,
)
from mbmmi.dataset.dataset_model import (
    AddDatasetSourceResult,
)

from .add_job_processor_helper import (
    create_test_directory_and_files,
)


@pytest.mark.anyio
async def test_handle_error_with_other_error(dataset_engine, mock_settings):
    """その他のエラーのエラーハンドリング"""
    # 実際のディレクトリを作成
    file_names = ["test.arrow.tmp"]
    dataset_dir, _ = create_test_directory_and_files(
        mock_settings, "ADC", "TestDataset", file_names
    )

    registry = JobRegistry()
    sources = [
        AddDatasetSourceResult(
            execution_date=123456,
            recipe_name="Recipe1",
            result_name="Result1",
        )
    ]
    job = DatasetCreateJob(
        job_id="test-error-2",
        job_type=JobType.ADD,
        dataset_type="ADC",
        dataset_name="TestDataset",
        sources=sources,
    )
    await registry.register(job)

    processor = AddJobProcessor(
        job,
        registry,
        dataset_engine_factory=lambda: dataset_engine,
        settings_factory=lambda: mock_settings,
    )

    # ディレクトリが存在することを確認
    assert dataset_dir.exists()

    # _handle_errorを実行
    await processor._handle_error(
        error_code=DatasetJobErrorCode.OTHER,
    )

    # ジョブがFAILED状態になっていることを確認
    failed_job = await registry.get("test-error-2")
    assert failed_job is not None
    assert failed_job.status == DatasetJobStatus.FAILED
    assert failed_job.error_code == DatasetJobErrorCode.OTHER
    assert failed_job.source_type is None
    assert failed_job.metadata is None

    # ロールバックによりディレクトリが削除されたことを確認
    assert not dataset_dir.exists()


@pytest.mark.anyio
async def test_handle_error_with_source_not_found(dataset_engine, mock_settings):
    """SourceNotFoundErrorのエラーハンドリング"""
    # 実際のディレクトリを作成
    file_names = ["test.arrow.tmp"]
    dataset_dir, _ = create_test_directory_and_files(
        mock_settings, "ADC", "TestDataset", file_names
    )

    registry = JobRegistry()
    sources = [
        AddDatasetSourceResult(
            execution_date=123456,
            recipe_name="Recipe1",
            result_name="Result1",
        )
    ]
    job = DatasetCreateJob(
        job_id="test-error-1",
        job_type=JobType.ADD,
        dataset_type="ADC",
        dataset_name="TestDataset",
        sources=sources,
    )
    await registry.register(job)

    processor = AddJobProcessor(
        job,
        registry,
        dataset_engine_factory=lambda: dataset_engine,
        settings_factory=lambda: mock_settings,
    )

    # ディレクトリが存在することを確認
    assert dataset_dir.exists()

    # _handle_errorを実行
    await processor._handle_error(
        error_code=DatasetJobErrorCode.SOURCE_NOT_FOUND,
        source_type="Result",
        metadata={"result_name": "Result1"},
    )

    # ジョブがFAILED状態になっていることを確認
    failed_job = await registry.get("test-error-1")
    assert failed_job is not None
    assert failed_job.status == DatasetJobStatus.FAILED
    assert failed_job.error_code == DatasetJobErrorCode.SOURCE_NOT_FOUND
    assert failed_job.source_type == "Result"
    assert failed_job.metadata == {"result_name": "Result1"}

    # ロールバックによりディレクトリが削除されたことを確認
    assert not dataset_dir.exists()
