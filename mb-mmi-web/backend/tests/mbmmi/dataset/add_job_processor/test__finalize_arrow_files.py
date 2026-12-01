"""ADDジョブプロセッサのファイナライズテスト"""

# ruff: noqa: SLF001

import pytest
from mbmmi.dataset.add_job_processor import AddJobProcessor
from mbmmi.dataset.create_job import (
    DatasetCreateJob,
    JobRegistry,
    JobType,
)

from .add_job_processor_helper import (
    create_test_directory_and_files,
)


@pytest.mark.anyio
async def test_finalize_arrow_files(dataset_engine, mock_settings):
    """_finalize_arrow_filesの非同期リネーム処理テスト"""
    # Arrange
    # 実際のディレクトリとファイルを作成
    file_names = ["dataset.arrow.tmp", "annotation.arrow.tmp", "predicted.arrow.tmp"]
    dataset_dir, files = create_test_directory_and_files(
        mock_settings, "ADC", "TestDataset", file_names
    )

    dataset_tmp = files[0]
    annotation_tmp = files[1]
    predicted_tmp = files[2]

    # 内容を書き換え
    dataset_tmp.write_text("dataset data")
    annotation_tmp.write_text("annotation data")
    predicted_tmp.write_text("predicted data")

    registry = JobRegistry()
    sources = []
    job = DatasetCreateJob(
        job_id="test-finalize-1",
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

    # 一時ファイルが存在することを確認
    assert dataset_tmp.exists()
    assert annotation_tmp.exists()
    assert predicted_tmp.exists()

    # Act
    await processor._finalize_arrow_files()

    # Assert
    # 正式なファイルが存在することを確認
    dataset_arrow = dataset_dir / "dataset.arrow"
    annotation_arrow = dataset_dir / "annotation.arrow"
    predicted_arrow = dataset_dir / "predicted.arrow"

    assert dataset_arrow.exists()
    assert annotation_arrow.exists()
    assert predicted_arrow.exists()

    # 一時ファイルが削除されていることを確認
    assert not dataset_tmp.exists()
    assert not annotation_tmp.exists()
    assert not predicted_tmp.exists()

    # ファイル内容が正しくリネームされていることを確認
    assert dataset_arrow.read_text() == "dataset data"
    assert annotation_arrow.read_text() == "annotation data"
    assert predicted_arrow.read_text() == "predicted data"


@pytest.mark.anyio
async def test_finalize_arrow_files_partial(dataset_engine, mock_settings):
    """_finalize_arrow_filesの部分的ファイル存在時のテスト"""
    # Arrange
    # 実際のディレクトリとファイルを作成
    file_names = ["dataset.arrow.tmp"]
    dataset_dir, files = create_test_directory_and_files(
        mock_settings, "ADC", "TestDataset", file_names
    )

    dataset_tmp = files[0]

    # 内容を書き換え
    dataset_tmp.write_text("dataset data")

    registry = JobRegistry()
    sources = []
    job = DatasetCreateJob(
        job_id="test-finalize-2",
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
    await processor._finalize_arrow_files()

    # Assert
    # 存在していたファイルだけがリネームされることを確認
    dataset_arrow = dataset_dir / "dataset.arrow"
    annotation_arrow = dataset_dir / "annotation.arrow"
    predicted_arrow = dataset_dir / "predicted.arrow"

    assert dataset_arrow.exists()
    assert not annotation_arrow.exists()
    assert not predicted_arrow.exists()

    # 一時ファイルが削除されていることを確認
    assert not dataset_tmp.exists()

    # ファイル内容が正しくリネームされていることを確認
    assert dataset_arrow.read_text() == "dataset data"
