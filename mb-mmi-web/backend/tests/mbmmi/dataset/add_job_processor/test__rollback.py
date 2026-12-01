"""ADDジョブプロセッサのロールバック関連テスト"""

# ruff: noqa: SLF001

import pytest

from mbmmi.dataset.add_job_processor import AddJobProcessor
from mbmmi.dataset.create_job import (
    DatasetCreateJob,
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
async def test_rollback_async(dataset_engine, mock_settings):
    """_rollbackの非同期ディレクトリ削除テスト"""
    # Arrange
    # 実際のディレクトリとファイルを作成
    file_names = ["test.arrow.tmp"]
    dataset_dir, _ = create_test_directory_and_files(
        mock_settings, "ADC", "TestDataset", file_names
    )

    # サブディレクトリとファイルを作成
    sub_dir = dataset_dir / "Sources"
    sub_dir.mkdir()
    (sub_dir / "test_file.txt").write_text("test content")
    (dataset_dir / "dataset.arrow.tmp").write_text("tmp data")

    registry = JobRegistry()
    sources = []
    job = DatasetCreateJob(
        job_id="test-rollback-1",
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

    # ディレクトリとファイルが存在することを確認
    assert dataset_dir.exists()
    assert sub_dir.exists()
    assert (sub_dir / "test_file.txt").exists()

    # Act
    await processor._rollback()

    # Assert
    # ディレクトリ全体が削除されていることを確認
    assert not dataset_dir.exists()


@pytest.mark.anyio
async def test_rollback_does_not_remove_nonexistent_directory(
    dataset_engine, mock_settings
):
    """ロールバック時に存在しないディレクトリは削除されないことを確認"""

    registry = JobRegistry()
    sources = [
        AddDatasetSourceResult(
            execution_date=123456,
            recipe_name="Recipe1",
            result_name="Result1",
        )
    ]
    job = DatasetCreateJob(
        job_id="test-rollback-2",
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

    # ディレクトリが存在しないことを確認
    dataset_dir = mock_settings.dataset_dir / "ADC" / "TestDataset"
    assert not dataset_dir.exists()

    # _rollbackを実行(エラーが発生しないことを確認)
    await processor._rollback()

    # ディレクトリは作成されないことを確認
    assert not dataset_dir.exists()


@pytest.mark.anyio
async def test_rollback_nonexistent_directory(dataset_engine, mock_settings):
    """_rollbackで削除対象ディレクトリが存在しない場合のテスト"""
    # Arrange

    registry = JobRegistry()
    sources = []
    job = DatasetCreateJob(
        job_id="test-rollback-2",
        job_type=JobType.ADD,
        dataset_type="ADC",
        dataset_name="NonExistentDataset",
        sources=sources,
    )
    await registry.register(job)

    processor = AddJobProcessor(
        job,
        registry,
        dataset_engine_factory=lambda: dataset_engine,
        settings_factory=lambda: mock_settings,
    )

    # Act & Assert
    # ディレクトリが存在しない場合でもエラーにならないことを確認
    await processor._rollback()


@pytest.mark.anyio
async def test_rollback_removes_dataset_directory(dataset_engine, mock_settings):
    """ロールバック時にDatasetディレクトリが削除されることを確認"""
    # 実際のディレクトリを作成
    file_names = ["test.arrow.tmp"]
    dataset_dir, files = create_test_directory_and_files(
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
        job_id="test-rollback-1",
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

    # _rollbackを実行
    await processor._rollback()

    # ディレクトリが削除されたことを確認
    assert not dataset_dir.exists()


@pytest.mark.anyio
async def test_rollback_deletes_db_record(dataset_engine, mock_settings):
    """ロールバック時にDBレコードが削除されることをテスト"""
    from sqlalchemy import select

    from mbmmi.dataset.table import Dataset, DatasetType

    # Arrange: DBにレコードを挿入
    dataset_type = DatasetType("ADC")
    with dataset_engine.begin() as conn:
        conn.execute(
            Dataset.__table__.insert().values(
                datasetName="TestDataset",
                datasetType=dataset_type,
                createdDate=1234567890,
                lastModifiedDate=1234567890,
            )
        )

    # レコード挿入確認
    with dataset_engine.begin() as conn:
        result = conn.execute(
            select(Dataset.__table__).where(
                (Dataset.__table__.c.datasetName == "TestDataset")
                & (Dataset.__table__.c.datasetType == dataset_type)
            )
        )
        assert result.fetchone() is not None

    registry = JobRegistry()
    sources = []
    job = DatasetCreateJob(
        job_id="test-rollback-db",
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

    # Act
    await processor._rollback()

    # Assert: DBレコードが削除されていることを確認
    with dataset_engine.begin() as conn:
        result = conn.execute(
            select(Dataset.__table__).where(
                (Dataset.__table__.c.datasetName == "TestDataset")
                & (Dataset.__table__.c.datasetType == dataset_type)
            )
        )
        assert result.fetchone() is None


@pytest.mark.anyio
async def test_rollback_continues_after_db_error(dataset_engine, mock_settings):
    """DB削除失敗時でもディレクトリ削除が続くことをテスト"""
    from unittest.mock import MagicMock

    # Arrange: 実際のディレクトリを作成
    file_names = ["test.arrow.tmp"]
    dataset_dir, _ = create_test_directory_and_files(
        mock_settings, "ADC", "TestDataset", file_names
    )

    registry = JobRegistry()
    sources = []
    job = DatasetCreateJob(
        job_id="test-rollback-db-error",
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

    # Act: DB操作が失敗するモックエンジンを設定
    failed_engine = MagicMock()
    failed_engine.begin.side_effect = Exception("DB connection failed")
    failed_engine.dispose = MagicMock()
    processor.dataset_engine_factory = lambda: failed_engine

    # エラーが発生しても例外が上がらないことを確認
    await processor._rollback()

    # Assert: ディレクトリは削除されていることを確認（DB削除失敗の影響を受けない）
    assert not dataset_dir.exists()
