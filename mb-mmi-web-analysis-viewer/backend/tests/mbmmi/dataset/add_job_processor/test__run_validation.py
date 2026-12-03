"""ADDジョブプロセッサのバリデーション関連テスト"""

# ruff: noqa: SLF001
from unittest.mock import MagicMock

import pytest
from mbmmi.dataset.add_job_processor import AddJobProcessor
from mbmmi.dataset.create_job import (
    DatasetCreateJob,
    DatasetJobErrorCode,
    JobRegistry,
    JobType,
    SourceNotFoundError,
)
from mbmmi.dataset.dataset_model import (
    AddDatasetSourceDataset,
    AddDatasetSourceResult,
)
from mbmmi.util.queue_manager import Job, JobStatus

from .add_job_processor_helper import create_test_directory_and_files


@pytest.mark.anyio
async def test_validation_cancelled_during_validation(
    dataset_engine, mock_settings, mock_delete_queue, data_engine
):
    """検証中にキャンセルされた場合の動作確認"""
    # このテストはキャンセルフラグが適切に機能することを確認する
    # 実際には非同期処理のタイミングにより, すべてのソースが処理される可能性がある

    registry = JobRegistry()
    sources = [
        AddDatasetSourceResult(
            execution_date=123456,
            recipe_name="Recipe1",
            result_name="Result1",
        ),
        AddDatasetSourceResult(
            execution_date=123457,
            recipe_name="Recipe2",
            result_name="Result2",
        ),
    ]
    job = DatasetCreateJob(
        job_id="test-validation-7",
        job_type=JobType.ADD,
        dataset_type="ADC",
        dataset_name="TestDataset",
        sources=sources,
    )
    await registry.register(job)

    processor = AddJobProcessor(
        job,
        registry,
        delete_queue_factory=lambda: mock_delete_queue,
        data_engine_factory=lambda: data_engine,
        dataset_engine_factory=lambda: dataset_engine,
        settings_factory=lambda: mock_settings,
    )

    execute_call_count = 0

    def mock_execute_side_effect(*args, **kwargs):
        nonlocal execute_call_count
        execute_call_count += 1

        mock_result = MagicMock()
        if execute_call_count % 2 == 1:
            # Resultクエリ(奇数回)
            result_num = (execute_call_count + 1) // 2
            mock_result.mappings.return_value.first.return_value = {
                "toolData": f"Tool{result_num}",
                "name": f"Result{result_num}",
            }
        else:
            # TOOLDataクエリ(偶数回)
            tool_num = execute_call_count // 2
            mock_result.mappings.return_value.first.return_value = {
                "name": f"Tool{tool_num}",
            }
        return mock_result

    mock_conn = data_engine.connect.return_value.__enter__.return_value
    mock_conn.execute.side_effect = mock_execute_side_effect

    # 検証開始前にジョブをキャンセル
    await registry.cancel("test-validation-7")

    # _run_validationを実行(即座に終了するはず)
    await processor._run_validation()

    # キャンセルされているため, 何も処理されないはず
    assert len(processor._result_cache) == 0
    dataset_engine.dispose()


@pytest.mark.anyio
async def test_validation_dataset_not_found(
    dataset_engine,
    mock_settings,
    mock_delete_queue,
    data_engine,
):
    """Datasetソースが存在しない場合のエラー"""
    # Arrowファイルを作成しない

    registry = JobRegistry()
    sources = [
        AddDatasetSourceDataset(
            created_date=123456,
            dataset_type="ADC",
            dataset_name="SourceDataset1",
        )
    ]
    job = DatasetCreateJob(
        job_id="test-validation-5",
        job_type=JobType.ADD,
        dataset_type="ADC",
        dataset_name="TestDataset",
        sources=sources,
    )
    await registry.register(job)

    processor = AddJobProcessor(
        job,
        registry,
        delete_queue_factory=lambda: mock_delete_queue,
        data_engine_factory=lambda: data_engine,
        dataset_engine_factory=lambda: dataset_engine,
        settings_factory=lambda: mock_settings,
    )

    # _run_validationを実行してエラーを確認
    with pytest.raises(SourceNotFoundError) as exc_info:
        await processor._run_validation()

    assert exc_info.value.source_type == "Dataset"
    assert exc_info.value.error_code == DatasetJobErrorCode.SOURCE_NOT_FOUND
    assert exc_info.value.metadata["dataset_name"] == "SourceDataset1"


@pytest.mark.anyio
async def test_validation_result_in_deletion_queue(
    dataset_engine, mock_settings, mock_delete_queue, data_engine
):
    """Resultソースが削除キューに存在する場合のエラー"""
    # 削除キューにQUEUEDのジョブが存在するモック

    async def async_get_job(name: str):
        return Job(
            name=name,
            status=JobStatus.QUEUED,
            registered_at=123456,
        )

    mock_delete_queue.get_job = async_get_job

    registry = JobRegistry()
    sources = [
        AddDatasetSourceResult(
            execution_date=123456,
            recipe_name="Recipe1",
            result_name="Result1",
        )
    ]
    job = DatasetCreateJob(
        job_id="test-validation-2",
        job_type=JobType.ADD,
        dataset_type="ADC",
        dataset_name="TestDataset",
        sources=sources,
    )
    await registry.register(job)

    processor = AddJobProcessor(
        job,
        registry,
        delete_queue_factory=lambda: mock_delete_queue,
        data_engine_factory=lambda: data_engine,
        dataset_engine_factory=lambda: dataset_engine,
        settings_factory=lambda: mock_settings,
    )

    # _run_validationを実行してエラーを確認
    with pytest.raises(SourceNotFoundError) as exc_info:
        await processor._run_validation()

    assert exc_info.value.source_type == "Result"
    assert exc_info.value.error_code == DatasetJobErrorCode.SOURCE_IN_DELETION_QUEUE
    assert exc_info.value.metadata["result_name"] == "Result1"


@pytest.mark.anyio
async def test_validation_result_in_deletion_queue_running(
    dataset_engine, mock_settings, mock_delete_queue, data_engine
):
    """Resultソースが削除キューでRUNNING状態の場合のエラー"""
    # 削除キューにRUNNINGのジョブが存在するモック

    async def async_get_job(name: str):
        return Job(
            name=name,
            status=JobStatus.RUNNING,
            registered_at=123456,
        )

    mock_delete_queue.get_job = async_get_job

    registry = JobRegistry()
    sources = [
        AddDatasetSourceResult(
            execution_date=123456,
            recipe_name="Recipe1",
            result_name="Result1",
        )
    ]
    job = DatasetCreateJob(
        job_id="test-validation-1",
        job_type=JobType.ADD,
        dataset_type="ADC",
        dataset_name="TestDataset",
        sources=sources,
    )
    await registry.register(job)

    processor = AddJobProcessor(
        job,
        registry,
        delete_queue_factory=lambda: mock_delete_queue,
        data_engine_factory=lambda: data_engine,
        dataset_engine_factory=lambda: dataset_engine,
        settings_factory=lambda: mock_settings,
    )

    # _run_validationを実行してエラーを確認
    with pytest.raises(SourceNotFoundError) as exc_info:
        await processor._run_validation()

    assert exc_info.value.source_type == "Result"
    assert exc_info.value.error_code == DatasetJobErrorCode.SOURCE_NOT_FOUND
    assert exc_info.value.metadata["result_name"] == "Result1"


@pytest.mark.anyio
async def test_validation_result_not_found_in_db(
    dataset_engine, mock_settings, mock_delete_queue, data_engine
):
    """ResultがDBに存在しない場合のエラー"""
    # 削除キューには存在しない

    mock_conn = data_engine.connect.return_value.__enter__.return_value

    # 1回目のexecute()でResultを返さない(None)
    mock_result = MagicMock()
    mock_result.mappings.return_value.first.return_value = None
    mock_conn.execute.return_value = mock_result

    registry = JobRegistry()
    sources = [
        AddDatasetSourceResult(
            execution_date=123456,
            recipe_name="Recipe1",
            result_name="Result1",
        )
    ]
    job = DatasetCreateJob(
        job_id="test-validation-3",
        job_type=JobType.ADD,
        dataset_type="ADC",
        dataset_name="TestDataset",
        sources=sources,
    )
    await registry.register(job)

    processor = AddJobProcessor(
        job,
        registry,
        delete_queue_factory=lambda: mock_delete_queue,
        data_engine_factory=lambda: data_engine,
        dataset_engine_factory=lambda: dataset_engine,
        settings_factory=lambda: mock_settings,
    )

    # _run_validationを実行してエラーを確認
    with pytest.raises(SourceNotFoundError) as exc_info:
        await processor._run_validation()

    assert exc_info.value.source_type == "Result"
    assert exc_info.value.error_code == DatasetJobErrorCode.SOURCE_NOT_FOUND
    assert exc_info.value.metadata["result_name"] == "Result1"


@pytest.mark.anyio
async def test_validation_tooldata_not_found_in_db(
    dataset_engine, mock_settings, mock_delete_queue, data_engine
):
    """TOOLDataがDBに存在しない場合のエラー"""
    # 削除キューには存在しない

    mock_conn = data_engine.connect.return_value.__enter__.return_value

    # Result検索の結果
    mock_result_row = {"toolData": "Tool1"}

    # 1回目のexecute()でResultを返す, 2回目でTOOLDataを返さない
    execute_call_count = 0

    def mock_execute_side_effect(*args, **kwargs):
        nonlocal execute_call_count
        execute_call_count += 1

        mock_result = MagicMock()
        if execute_call_count == 1:
            # Resultクエリ
            mock_result.mappings.return_value.first.return_value = mock_result_row
        else:
            # TOOLDataクエリ
            mock_result.mappings.return_value.first.return_value = None
        return mock_result

    mock_conn.execute.side_effect = mock_execute_side_effect

    registry = JobRegistry()
    sources = [
        AddDatasetSourceResult(
            execution_date=123456,
            recipe_name="Recipe1",
            result_name="Result1",
        )
    ]
    job = DatasetCreateJob(
        job_id="test-validation-4",
        job_type=JobType.ADD,
        dataset_type="ADC",
        dataset_name="TestDataset",
        sources=sources,
    )
    await registry.register(job)

    processor = AddJobProcessor(
        job,
        registry,
        delete_queue_factory=lambda: mock_delete_queue,
        data_engine_factory=lambda: data_engine,
        dataset_engine_factory=lambda: dataset_engine,
        settings_factory=lambda: mock_settings,
    )

    # _run_validationを実行してエラーを確認
    with pytest.raises(SourceNotFoundError) as exc_info:
        await processor._run_validation()

    assert exc_info.value.source_type == "Result"
    assert exc_info.value.error_code == DatasetJobErrorCode.SOURCE_NOT_FOUND
    assert exc_info.value.metadata["result_name"] == "Result1"


@pytest.mark.anyio
async def test_validation_success_with_result_and_dataset(
    tmp_path, dataset_engine, mock_settings, mock_delete_queue, data_engine
):
    """ResultソースとDatasetソースが両方存在する正常ケース"""
    # 削除キューには存在しない

    # Result検索の結果
    mock_result_row = {"toolData": "Tool1", "name": "Result1"}
    mock_tool_row = {"name": "Tool1"}

    # execute()の呼び出し回数に応じて結果を返す
    execute_call_count = 0

    def mock_execute_side_effect(*args, **kwargs):
        nonlocal execute_call_count
        execute_call_count += 1

        mock_result = MagicMock()
        if execute_call_count % 2 == 1:
            # Resultクエリ(奇数回)
            mock_result.mappings.return_value.first.return_value = mock_result_row
        else:
            # TOOLDataクエリ(偶数回)
            mock_result.mappings.return_value.first.return_value = mock_tool_row
        return mock_result

    mock_conn = data_engine.connect.return_value.__enter__.return_value
    mock_conn.execute.side_effect = mock_execute_side_effect

    # 実際にArrowファイルを作成
    create_test_directory_and_files(
        mock_settings, "ADC", "SourceDataset1", {"dataset.arrow": "dummy"}
    )

    registry = JobRegistry()
    sources = [
        AddDatasetSourceResult(
            execution_date=123456,
            recipe_name="Recipe1",
            result_name="Result1",
        ),
        AddDatasetSourceDataset(
            created_date=123457,
            dataset_type="ADC",
            dataset_name="SourceDataset1",
        ),
    ]
    job = DatasetCreateJob(
        job_id="test-validation-6",
        job_type=JobType.ADD,
        dataset_type="ADC",
        dataset_name="TestDataset",
        sources=sources,
    )
    await registry.register(job)

    processor = AddJobProcessor(
        job,
        registry,
        delete_queue_factory=lambda: mock_delete_queue,
        data_engine_factory=lambda: data_engine,
        dataset_engine_factory=lambda: dataset_engine,
        settings_factory=lambda: mock_settings,
    )

    # _run_validationを実行(エラーなく完了)
    await processor._run_validation()

    # キャッシュにデータが保存されていることを確認
    assert "Result1" in processor._result_cache
    assert "Tool1" in processor._tool_cache
