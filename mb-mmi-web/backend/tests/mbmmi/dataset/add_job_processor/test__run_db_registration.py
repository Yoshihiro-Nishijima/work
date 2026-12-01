"""AddJobProcessor の DB_REGISTRATION ステージのテスト"""
# ruff: noqa: SLF001

from pathlib import Path
from unittest.mock import AsyncMock, patch

import pytest
from sqlalchemy import text

from mbmmi.dataset.add_job_processor import AddJobProcessor
from mbmmi.dataset.create_job import (
    DatasetCreateJob,
    JobRegistry,
    JobStage,
    JobType,
)
from mbmmi.delete_queue.queue_manager import DeleteQueueService


@pytest.fixture
def mock_registry():
    """モックレジストリ"""
    registry = AsyncMock(spec=JobRegistry)
    registry.update_progress = AsyncMock()
    registry.update_status = AsyncMock()
    return registry


@pytest.fixture
def dataset_create_job():
    """テスト用のDatasetCreateJobインスタンス"""
    return DatasetCreateJob(
        job_id="test-job-id-add",
        job_type=JobType.ADD,
        dataset_type="ADC",
        dataset_name="MergedDataset",
        sources=[],
    )


@pytest.fixture
def add_job_processor(dataset_create_job, mock_registry, mock_settings, dataset_engine):
    """テスト用のAddJobProcessorインスタンス"""

    def settings_factory():
        return mock_settings

    def delete_queue_factory():
        return AsyncMock(spec=DeleteQueueService)

    def dataset_engine_factory():
        return dataset_engine

    return AddJobProcessor(
        job=dataset_create_job,
        registry=mock_registry,
        settings_factory=settings_factory,
        delete_queue_factory=delete_queue_factory,
        dataset_engine_factory=dataset_engine_factory,
    )


class TestAddJobProcessorDbRegistration:
    """AddJobProcessor の _run_db_registration() ステージテスト"""

    @pytest.mark.anyio
    async def test_run_db_registration_success(
        self, add_job_processor, mock_registry, mock_settings, dataset_engine
    ):
        """DB登録が正常に完了する場合"""
        # Arrange
        dst_dir = Path(mock_settings.dataset_dir) / "ADC" / "MergedDataset"
        dst_dir.mkdir(parents=True, exist_ok=True)

        # Arrowファイルの一時ファイルを作成
        (dst_dir / "dataset.arrow.tmp").touch()
        (dst_dir / "annotation.arrow.tmp").touch()
        (dst_dir / "predicted.arrow.tmp").touch()

        # 作業途中マーカーファイルを作成
        marker_file = dst_dir / ".working"
        marker_file.touch()

        with patch(
            "mbmmi.dataset.add_job_processor.get_epoch_seconds", return_value=1234567890
        ):
            # Act
            await add_job_processor._run_db_registration()

        # Assert
        # 進捗初期化の確認
        mock_registry.update_progress.assert_any_call(
            "test-job-id-add", JobStage.DB_REGISTRATION, 90
        )

        # record.jsonが作成されたことを確認
        record_path = dst_dir / "record.json"
        assert record_path.exists()

        # record.json.tmpが存在しないことを確認(正式なファイルにリネームされた)
        record_tmp_path = dst_dir / "record.json.tmp"
        assert not record_tmp_path.exists()

        # DBにレコードが追加されたことを確認
        with dataset_engine.connect() as conn:
            result = conn.execute(
                text("SELECT * FROM Datasets WHERE datasetName = 'MergedDataset'")
            ).fetchone()
            assert result is not None
            assert result[0] == "MergedDataset"  # datasetName
            assert result[1] == "ADC"  # datasetType
            assert result[2] == 1234567890  # createdDate
            assert result[3] == 1234567890  # lastModifiedDate

        # Arrowファイルがリネームされたことを確認
        assert (dst_dir / "dataset.arrow").exists()
        assert not (dst_dir / "dataset.arrow.tmp").exists()
        assert (dst_dir / "annotation.arrow").exists()
        assert not (dst_dir / "annotation.arrow.tmp").exists()
        assert (dst_dir / "predicted.arrow").exists()
        assert not (dst_dir / "predicted.arrow.tmp").exists()

        # 作業途中マーカーファイルが削除されたことを確認
        assert not marker_file.exists()

        # 進捗完了の確認
        mock_registry.update_progress.assert_any_call(
            "test-job-id-add", JobStage.DB_REGISTRATION, 100
        )

    @pytest.mark.anyio
    async def test_run_db_registration_write_tmp_failure(
        self, add_job_processor, mock_registry, mock_settings, dataset_engine
    ):
        """record.json の一時ファイル作成に失敗した場合"""
        # Arrange
        dst_dir = Path(mock_settings.dataset_dir) / "ADC" / "MergedDataset"
        dst_dir.mkdir(parents=True, exist_ok=True)

        # 作業途中マーカーファイルを作成
        marker_file = dst_dir / ".working"
        marker_file.touch()

        # write_tmpで例外が発生するようにモック
        with (
            patch(
                "mbmmi.dataset.add_job_processor.DatasetRecord.write_tmp",
                side_effect=IOError("Failed to write tmp"),
            ),
            patch(
                "mbmmi.dataset.add_job_processor.get_epoch_seconds",
                return_value=1234567890,
            ),
        ):
            # Act & Assert
            with pytest.raises(IOError, match="Failed to write tmp"):
                await add_job_processor._run_db_registration()

        # DBにレコードが追加されていないことを確認
        with dataset_engine.connect() as conn:
            result = conn.execute(
                text("SELECT * FROM Datasets WHERE datasetName = 'MergedDataset'")
            ).fetchone()
            assert result is None

        # マーカーファイルが削除されずに残っていることを確認
        assert marker_file.exists()

    @pytest.mark.anyio
    async def test_run_db_registration_finalize_arrow_failure(
        self, add_job_processor, mock_registry, mock_settings, dataset_engine
    ):
        """Arrow ファイルの確定に失敗した場合"""
        # Arrange
        dst_dir = Path(mock_settings.dataset_dir) / "ADC" / "MergedDataset"
        dst_dir.mkdir(parents=True, exist_ok=True)

        # 一時ファイルを作成(dataset.arrow.tmpのみ)
        (dst_dir / "dataset.arrow.tmp").touch()

        # 作業途中マーカーファイルを作成
        marker_file = dst_dir / ".working"
        marker_file.touch()

        # _finalize_arrow_filesで例外が発生するようにモック
        with (
            patch(
                "mbmmi.dataset.add_job_processor.AddJobProcessor._finalize_arrow_files",
                side_effect=IOError("Failed to finalize arrow"),
            ),
            patch(
                "mbmmi.dataset.add_job_processor.get_epoch_seconds",
                return_value=1234567890,
            ),
        ):
            # Act & Assert
            with pytest.raises(IOError, match="Failed to finalize arrow"):
                await add_job_processor._run_db_registration()

        # DBにレコードが追加されていないことを確認
        with dataset_engine.connect() as conn:
            result = conn.execute(
                text("SELECT * FROM Datasets WHERE datasetName = 'MergedDataset'")
            ).fetchone()
            assert result is None

        # record.json.tmpが削除されていることを確認(ロールバック)
        record_tmp_path = dst_dir / "record.json.tmp"
        assert not record_tmp_path.exists()

        # マーカーファイルが削除されずに残っていることを確認
        assert marker_file.exists()
