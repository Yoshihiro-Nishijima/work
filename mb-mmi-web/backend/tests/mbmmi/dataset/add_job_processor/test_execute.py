"""ADDジョブプロセッサの実行テスト"""

from unittest.mock import patch

import anyio
import orjson
import polars as pl
import pytest
from sqlalchemy import select

from mbmmi.dataset.add_job_processor import AddJobProcessor
from mbmmi.dataset.create_job import (
    DatasetCreateJob,
    DatasetJobErrorCode,
    DatasetJobStatus,
    JobRegistry,
    JobStage,
    JobType,
    SourceNotFoundError,
)
from mbmmi.dataset.dataset_model import (
    AddDatasetSourceDataset,
    AddDatasetSourceResult,
)
from mbmmi.dataset.path import DatasetPath
from mbmmi.dataset.table import Dataset


@pytest.fixture
def mock_get_epoch_seconds():
    """get_epoch_seconds()をパッチしたfixture"""
    with patch("mbmmi.dataset.add_job_processor.get_epoch_seconds") as mock_ajp:
        mock_ajp.return_value = 1234567890
        yield mock_ajp


@pytest.mark.anyio
@patch("mbmmi.dataset.record_merger.RecordMerger.merge_records_batch")
@patch("mbmmi.dataset.data_extractor.DataExtractor.extract_from_result")
@patch("mbmmi.dataset.data_extractor.get_settings")
@patch("mbmmi.dataset.source_file_copier.SourceFileCopier.copy_source_files")
async def test_execute_success(
    mock_copy_source_files,
    mock_get_settings,
    mock_extract_from_result,
    mock_merge_records_batch,
    dataset_engine,
    mock_settings,
    mock_delete_queue,
    data_engine,
    mock_get_epoch_seconds,
):
    """正常実行のテスト"""

    # ファイルコピー処理をモック
    async def mock_copy_func(*args, **kwargs):
        return

    mock_copy_source_files.side_effect = mock_copy_func

    # 必要な設定値をモック
    mock_get_settings.return_value = mock_settings

    # データ抽出とマージをモック
    empty_table = pl.LazyFrame({"dummy": []})

    async def mock_extract_func(*args, **kwargs):
        return (empty_table, empty_table, empty_table)

    async def mock_merge_func(*args, **kwargs):
        # ファイルコピー用のカラムを持つテーブルを返す
        return [
            (
                sources[0],
                pl.DataFrame(
                    {
                        "result_name": ["Result1"],
                        "id": [1],
                        "iid": [1],
                        "dataset_id": [1],
                    }
                ),
            )
        ]

    mock_extract_from_result.side_effect = mock_extract_func
    mock_merge_records_batch.side_effect = mock_merge_func

    registry = JobRegistry()
    sources = [
        AddDatasetSourceResult(
            execution_date=123456,
            recipe_name="Recipe1",
            result_name="Result1",
        )
    ]
    job = DatasetCreateJob(
        job_id="test-add-job-1",
        job_type=JobType.ADD,
        dataset_type="ADC",
        dataset_name="TestDataset1",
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
    with anyio.fail_after(10):
        await processor.execute()

    # 完了確認
    completed_job = await registry.get("test-add-job-1")
    assert completed_job is not None
    assert completed_job.status == DatasetJobStatus.COMPLETED
    assert completed_job.progress == 100

    # 実際にDatasetテーブルにレコードが追加されたことを確認
    with dataset_engine.connect() as conn:
        result = conn.execute(
            select(Dataset).where(Dataset.dataset_name == "TestDataset1")
        ).first()
        assert result is not None
        # 結果はタプルなのでインデックスでアクセス
        assert result[0] == "TestDataset1"
        assert result[1].value == "ADC"

    # record.json の内容を検証
    dataset_path = DatasetPath(mock_settings.dataset_dir, "ADC", "TestDataset1")
    record_path = dataset_path.record()
    assert record_path.exists()
    with record_path.open("rb") as f:
        record = orjson.loads(f.read())
    assert record["datasetName"] == "TestDataset1"
    assert record["datasetType"] == "ADC"
    assert record["createdDate"] == 1234567890
    assert record["lastModifiedDate"] == 1234567890


@pytest.mark.anyio
@patch("mbmmi.dataset.record_merger.RecordMerger.merge_records_batch")
@patch("mbmmi.dataset.data_extractor.DataExtractor.extract_from_dataset")
@patch("mbmmi.dataset.data_extractor.DataExtractor.extract_from_result")
@patch("mbmmi.dataset.data_extractor.get_settings")
@patch("mbmmi.dataset.source_file_copier.SourceFileCopier.copy_source_files")
async def test_execute_with_multiple_sources(
    mock_copy_source_files,
    mock_get_settings,
    mock_extract_from_result,
    mock_extract_from_dataset,
    mock_merge_records_batch,
    dataset_engine,
    mock_settings,
    mock_delete_queue,
    data_engine,
    mock_get_epoch_seconds,
):
    """複数ソースでの実行テスト"""

    # ファイルコピー処理をモック
    async def mock_copy_func(*args, **kwargs):
        return

    mock_copy_source_files.side_effect = mock_copy_func

    mock_get_settings.return_value = mock_settings

    # データ抽出とマージをモック

    empty_table = pl.LazyFrame({"dummy": []})

    async def mock_extract_func(*args, **kwargs):
        return (empty_table, empty_table, empty_table)

    async def mock_extract_dataset_func(*args, **kwargs):
        # Datasetソースの場合はSourceNotFoundErrorを発生させる
        raise SourceNotFoundError(
            source_type="Dataset",
            error_code=DatasetJobErrorCode.SOURCE_NOT_FOUND,
            metadata={
                "dataset_name": "SourceDataset1",
                "dataset_type": "ADC",
            },
        )

    async def mock_merge_func(*args, **kwargs):
        # ファイルコピー用のカラムを持つテーブルを返す
        return [
            (
                sources[0],
                pl.DataFrame(
                    {
                        "result_name": ["Result1"],
                        "id": [1],
                        "iid": [1],
                        "dataset_id": [1],
                    }
                ),
            )
        ]

    mock_extract_from_result.side_effect = mock_extract_func
    mock_extract_from_dataset.side_effect = mock_extract_dataset_func
    mock_merge_records_batch.side_effect = mock_merge_func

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
        AddDatasetSourceDataset(
            created_date=123458,
            dataset_name="SourceDataset1",
            dataset_type="ADC",
        ),
    ]
    job = DatasetCreateJob(
        job_id="test-add-job-2",
        job_type=JobType.ADD,
        dataset_type="ADC",
        dataset_name="TestDataset2",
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
    with anyio.fail_after(10):
        await processor.execute()

    # 完了確認
    completed_job = await registry.get("test-add-job-2")
    assert completed_job is not None
    # Datasetソースが見つからないためFAILEDになる
    assert completed_job.status == DatasetJobStatus.FAILED
    # FAILEDの場合はprogressはエラーが発生した時点の値になる

    # Datasetソースが見つからないため
    # Datasetテーブルにレコードが追加されないことを確認
    with dataset_engine.connect() as conn:
        result = conn.execute(
            select(Dataset).where(Dataset.dataset_name == "TestDataset2")
        ).first()
        assert result is None

    # Datasetソースが見つからないため record.json も生成されていないことを確認
    dataset_path = DatasetPath(mock_settings.dataset_dir, "ADC", "TestDataset2")
    record_path = dataset_path.record()
    assert not record_path.exists()


@pytest.mark.anyio
@patch("mbmmi.dataset.record_merger.RecordMerger.merge_records_batch")
@patch("mbmmi.dataset.data_extractor.DataExtractor.extract_from_result")
@patch("mbmmi.dataset.data_extractor.get_settings")
@patch("mbmmi.dataset.source_file_copier.SourceFileCopier.copy_source_files")
async def test_execute_with_cancel(
    mock_copy_source_files,
    mock_get_settings,
    mock_extract_from_result,
    mock_merge_records_batch,
    dataset_engine,
    mock_settings,
    mock_delete_queue,
    data_engine,
    mock_get_epoch_seconds,
):
    """キャンセル時の動作テスト"""

    # ファイルコピー処理をモック
    async def mock_copy_func(*args, **kwargs):
        return

    mock_copy_source_files.side_effect = mock_copy_func

    mock_get_settings.return_value = mock_settings

    # データ抽出とマージをモック
    empty_table = pl.LazyFrame({"dummy": []})

    async def mock_extract_func(*args, **kwargs):
        return (empty_table, empty_table, empty_table)

    async def mock_merge_func(*args, **kwargs):
        return []

    mock_extract_from_result.side_effect = mock_extract_func
    mock_merge_records_batch.side_effect = mock_merge_func

    registry = JobRegistry()
    sources = [
        AddDatasetSourceResult(
            execution_date=123456,
            recipe_name="Recipe1",
            result_name="Result1",
        )
    ]
    job = DatasetCreateJob(
        job_id="test-add-job-3",
        job_type=JobType.ADD,
        dataset_type="ADC",
        dataset_name="TestDataset",
        sources=sources,
    )
    await registry.register(job)

    # Cancel before starting processor to avoid timing issues
    processor = AddJobProcessor(
        job,
        registry,
        delete_queue_factory=lambda: mock_delete_queue,
        data_engine_factory=lambda: data_engine,
        dataset_engine_factory=lambda: dataset_engine,
        settings_factory=lambda: mock_settings,
    )

    # 実行前にジョブをキャンセル
    await registry.cancel("test-add-job-3")

    with anyio.fail_after(10):
        await processor.execute()

    # キャンセル確認
    canceled_job = await registry.get("test-add-job-3")
    assert canceled_job is not None
    assert canceled_job.status == DatasetJobStatus.CANCELED

    # キャンセルされたためDatasetテーブルにレコードが追加されていないことを確認
    with dataset_engine.connect() as conn:
        result = conn.execute(
            select(Dataset).where(Dataset.dataset_name == "TestDataset")
        ).first()
        assert result is None

    # キャンセルされたため record.json も生成されていないことを確認
    dataset_path = DatasetPath(mock_settings.dataset_dir, "ADC", "TestDataset")
    record_path = dataset_path.record()
    assert not record_path.exists()


@pytest.mark.anyio
async def test_execute_handles_exception_group_source_not_found(
    dataset_engine,
    mock_settings,
    mock_delete_queue,
    data_engine,
    mock_get_epoch_seconds,
):
    """ExceptionGroup内のSourceNotFoundErrorを捕捉するテスト"""
    from unittest.mock import AsyncMock

    # 準備
    registry = JobRegistry()
    sources = [
        AddDatasetSourceResult(
            execution_date=123456,
            recipe_name="Recipe1",
            result_name="Result1",
        )
    ]
    job = DatasetCreateJob(
        job_id="test-add-job-ex-group",
        job_type=JobType.ADD,
        dataset_type="ADC",
        dataset_name="TestDatasetExGroup",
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

    source_error = SourceNotFoundError(
        "Result",
        DatasetJobErrorCode.SOURCE_NOT_FOUND,
        {
            "result_name": "Result1",
            "recipe_name": "Recipe1",
            "execution_date": 123456,
        },
    )

    # 実行
    processor._run_validation = AsyncMock()
    processor._run_import = AsyncMock(
        side_effect=ExceptionGroup("TaskGroup error", [source_error])
    )
    await processor.execute()

    # 検証
    failed_job = await registry.get("test-add-job-ex-group")
    assert failed_job is not None
    assert failed_job.status == DatasetJobStatus.FAILED
    assert failed_job.error_code == DatasetJobErrorCode.SOURCE_NOT_FOUND
    assert failed_job.source_type == "Result"
    assert failed_job.metadata == {
        "result_name": "Result1",
        "recipe_name": "Recipe1",
        "execution_date": 123456,
    }

    # 例外が発生したため record.json も生成されていないことを確認
    dataset_path = DatasetPath(mock_settings.dataset_dir, "ADC", "TestDatasetExGroup")
    record_path = dataset_path.record()
    assert not record_path.exists()


@pytest.mark.anyio
@patch("mbmmi.dataset.record_merger.RecordMerger.merge_records_batch")
@patch("mbmmi.dataset.data_extractor.DataExtractor.extract_from_result")
@patch("mbmmi.dataset.data_extractor.get_settings")
@patch("mbmmi.dataset.source_file_copier.SourceFileCopier.copy_source_files")
async def test_stage_progression(
    mock_copy_source_files,
    mock_get_settings,
    mock_extract_from_result,
    mock_merge_records_batch,
    dataset_engine,
    mock_settings,
    mock_delete_queue,
    data_engine,
    mock_get_epoch_seconds,
):
    """ステージ進行の確認"""

    # ファイルコピー処理をモック
    async def mock_copy_func(*args, **kwargs):
        return

    mock_copy_source_files.side_effect = mock_copy_func

    mock_get_settings.return_value = mock_settings

    # データ抽出とマージをモック
    empty_table = pl.LazyFrame({"dummy": []})

    async def mock_extract_func(*args, **kwargs):
        return (empty_table, empty_table, empty_table)

    async def mock_merge_func(*args, **kwargs):
        # ファイルコピー用のカラムを持つテーブルを返す
        return [
            (
                sources[0],
                pl.DataFrame(
                    {
                        "result_name": ["Result1"],
                        "id": [1],
                        "iid": [1],
                        "dataset_id": [1],
                    }
                ),
            )
        ]

    mock_extract_from_result.side_effect = mock_extract_func
    mock_merge_records_batch.side_effect = mock_merge_func

    registry = JobRegistry()
    sources = [
        AddDatasetSourceResult(
            execution_date=123456,
            recipe_name="Recipe1",
            result_name="Result1",
        )
    ]
    job = DatasetCreateJob(
        job_id="test-add-job-4",
        job_type=JobType.ADD,
        dataset_type="ADC",
        dataset_name="TestDataset4",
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

    progress_started = anyio.Event()

    # 並行で進捗をチェック
    async def check_progress():
        progress_started.set()
        seen_stages = set()
        # 最初に現在のジョブステータスをキャプチャ
        current_job = await registry.get("test-add-job-4")
        if current_job:
            seen_stages.add(current_job.stage.value)

        while True:
            current_job = await registry.get("test-add-job-4")
            if current_job is None:
                break

            seen_stages.add(current_job.stage.value)

            if current_job.status != DatasetJobStatus.PROCESSING:
                break

        return seen_stages

    seen_stages: set[str] | None = None

    async def run_check_progress() -> None:
        nonlocal seen_stages
        seen_stages = await check_progress()

    with anyio.fail_after(10):
        async with anyio.create_task_group() as task_group:
            task_group.start_soon(run_check_progress)
            await progress_started.wait()
            task_group.start_soon(processor.execute)

    assert seen_stages is not None

    # DB_REGISTRATIONステージまで通過したことを確認
    # 処理が速いとVALIDATION、IMPORTが補足できない場合があるので省略
    assert JobStage.DB_REGISTRATION in seen_stages

    # 実際にDatasetテーブルにレコードが追加されたことを確認
    with dataset_engine.connect() as conn:
        result = conn.execute(
            select(Dataset).where(Dataset.dataset_name == "TestDataset4")
        ).first()
        assert result is not None
        # 結果はタプルなのでインデックスでアクセス
        assert result[0] == "TestDataset4"
        assert result[1].value == "ADC"

    # record.json の内容を検証
    dataset_path = DatasetPath(mock_settings.dataset_dir, "ADC", "TestDataset4")
    record_path = dataset_path.record()
    assert record_path.exists()
    with record_path.open("rb") as f:
        record = orjson.loads(f.read())
    assert record["datasetName"] == "TestDataset4"
    assert record["datasetType"] == "ADC"
    assert record["createdDate"] == 1234567890
    assert record["lastModifiedDate"] == 1234567890
