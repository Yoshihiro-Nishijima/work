"""Record モジュールのユニットテスト."""

import logging
from pathlib import Path

import orjson
import pytest

from mbmmi.dataset.record import DatasetRecord
from mbmmi.dataset.table import Dataset
from mbmmi.env import Settings

pytestmark = pytest.mark.anyio


@pytest.fixture
def sample_dataset() -> Dataset:
    """テスト用のサンプル Dataset を作成."""
    return Dataset(
        dataset_name="test_dataset",
        dataset_type="ADC",
        created_date=1234567890,
        last_modified_date=1234567900,
    )


@pytest.fixture
def dataset_record(sample_dataset: Dataset) -> DatasetRecord:
    """テスト用の DatasetRecord を作成."""
    return DatasetRecord(
        dataset_name=sample_dataset.dataset_name,
        dataset_type=sample_dataset.dataset_type,
        created_date=sample_dataset.created_date,
        last_modified_date=sample_dataset.last_modified_date,
    )


class TestDatasetRecord:
    """DatasetRecord クラスのテストクラス."""

    async def test_from_dataset(self, sample_dataset: Dataset) -> None:
        """Dataset から DatasetRecord が正しく生成されることをテストする."""
        # Arrange

        # Act
        record = DatasetRecord.from_dataset(sample_dataset)

        # Assert
        assert record.dataset_name == sample_dataset.dataset_name
        assert record.dataset_type == sample_dataset.dataset_type
        assert record.created_date == sample_dataset.created_date
        assert record.last_modified_date == sample_dataset.last_modified_date

    def test_to_dict(self, dataset_record: DatasetRecord) -> None:
        """to_dict() が正しい辞書を返すことをテストする."""
        # Arrange

        # Act
        record_dict = dataset_record.to_dict()

        # Assert
        assert record_dict["datasetName"] == "test_dataset"
        assert record_dict["datasetType"] == "ADC"
        assert record_dict["createdDate"] == 1234567890
        assert record_dict["lastModifiedDate"] == 1234567900


class TestDatasetRecordWriteTmp:
    """DatasetRecord.write_tmp() のテストクラス."""

    async def test_write_tmp_creates_file(
        self, dataset_record: DatasetRecord, mock_settings: Settings
    ) -> None:
        """write_tmp() が一時ファイルを作成することをテストする."""
        # Arrange
        expected_tmp_path = (
            Path(mock_settings.dataset_dir)
            / dataset_record.dataset_type
            / dataset_record.dataset_name
            / "record.json.tmp"
        )

        # Act
        tmp_path = await dataset_record.write_tmp(mock_settings)

        # Assert
        assert tmp_path == expected_tmp_path
        assert tmp_path.exists()

    async def test_write_tmp_creates_directory(
        self, dataset_record: DatasetRecord, mock_settings: Settings
    ) -> None:
        """write_tmp() がディレクトリを作成することをテストする."""
        # Arrange
        dataset_dir = (
            Path(mock_settings.dataset_dir)
            / dataset_record.dataset_type
            / dataset_record.dataset_name
        )
        assert not dataset_dir.exists()

        # Act
        tmp_path = await dataset_record.write_tmp(mock_settings)

        # Assert
        assert dataset_dir.exists()
        assert tmp_path.exists()

    async def test_write_tmp_content(
        self, dataset_record: DatasetRecord, mock_settings: Settings
    ) -> None:
        """write_tmp() が正しい内容をファイルに書き込むことをテストする."""
        # Arrange

        # Act
        tmp_path = await dataset_record.write_tmp(mock_settings)

        # Assert
        with tmp_path.open("rb") as f:
            record_dict = orjson.loads(f.read())

        assert record_dict["datasetName"] == "test_dataset"
        assert record_dict["datasetType"] == "ADC"
        assert record_dict["createdDate"] == 1234567890
        assert record_dict["lastModifiedDate"] == 1234567900

    async def test_write_tmp_raises_on_write_failure(
        self,
        dataset_record: DatasetRecord,
        mock_settings: Settings,
        monkeypatch: pytest.MonkeyPatch,
        caplog: pytest.LogCaptureFixture,
    ) -> None:
        """write_tmp() が書き込み失敗時に例外を送出することをテストする."""

        # Arrange
        async def _raise_open_file(*_args: object, **_kwargs: object) -> None:
            raise OSError("write failed")

        monkeypatch.setattr(
            "mbmmi.dataset.record.anyio.open_file",
            _raise_open_file,
        )

        # Act
        with caplog.at_level(logging.ERROR, logger="mbmmi.dataset.record"):
            with pytest.raises(OSError, match="write failed"):
                await dataset_record.write_tmp(mock_settings)

        # Assert
        print(caplog.text)
        assert "Failed to write Dataset record.json" in caplog.text


class TestDatasetRecordFinalizeTmp:
    """DatasetRecord.finalize_tmp() のテストクラス."""

    async def test_finalize_tmp_renames_file(
        self, dataset_record: DatasetRecord, mock_settings: Settings
    ) -> None:
        """finalize_tmp() が一時ファイルを正式なファイルにリネームすることをテストする."""
        # Arrange
        # 一時ファイルを作成
        tmp_path = await dataset_record.write_tmp(mock_settings)
        assert tmp_path.exists()

        record_path = tmp_path.with_suffix("")  # .json.tmp -> .json

        # Act
        await dataset_record.finalize_tmp(mock_settings)

        # Assert
        assert not tmp_path.exists()
        assert record_path.exists()

    async def test_finalize_tmp_preserves_content(
        self, dataset_record: DatasetRecord, mock_settings: Settings
    ) -> None:
        """finalize_tmp() がリネーム時にファイル内容を保持することをテストする."""
        # Arrange
        tmp_path = await dataset_record.write_tmp(mock_settings)
        record_path = tmp_path.with_suffix("")

        # Act
        await dataset_record.finalize_tmp(mock_settings)

        # Assert
        with record_path.open("rb") as f:
            record_dict = orjson.loads(f.read())

        assert record_dict["datasetName"] == "test_dataset"
        assert record_dict["datasetType"] == "ADC"
        assert record_dict["createdDate"] == 1234567890
        assert record_dict["lastModifiedDate"] == 1234567900


class TestDatasetRecordCleanupTmp:
    """DatasetRecord.cleanup_tmp() のテストクラス."""

    async def test_cleanup_tmp_deletes_file(
        self, dataset_record: DatasetRecord, mock_settings: Settings
    ) -> None:
        """cleanup_tmp() が一時ファイルを削除することをテストする."""
        # Arrange
        tmp_path = await dataset_record.write_tmp(mock_settings)
        assert tmp_path.exists()

        # Act
        await dataset_record.cleanup_tmp(mock_settings)

        # Assert
        assert not tmp_path.exists()

    async def test_cleanup_tmp_missing_file_does_not_raise(
        self, dataset_record: DatasetRecord, mock_settings: Settings
    ) -> None:
        """cleanup_tmp() が存在しないファイルに対してエラーを発生させないことをテストする."""
        # Arrange
        # 一時ファイルを作成しない（存在しない状態）

        # Act & Assert
        # エラーが発生しないことを確認
        await dataset_record.cleanup_tmp(mock_settings)


class TestDatasetRecordRead:
    """DatasetRecord.read() のテストクラス."""

    async def test_read_existing_file(
        self, dataset_record: DatasetRecord, mock_settings: Settings
    ) -> None:
        """read() が既存のファイルから DatasetRecord を読み込むことをテストする."""
        # Arrange
        # 正式なファイルを作成
        tmp_path = await dataset_record.write_tmp(mock_settings)
        await dataset_record.finalize_tmp(mock_settings)
        record_path = tmp_path.with_suffix("")

        # Act
        result = DatasetRecord.read(record_path)

        # Assert
        assert result is not None
        assert result.dataset_name == "test_dataset"
        assert result.dataset_type == "ADC"
        assert result.created_date == 1234567890
        assert result.last_modified_date == 1234567900

    async def test_read_missing_file_returns_none(
        self,
        mock_settings: Settings,
        caplog: pytest.LogCaptureFixture,
    ) -> None:
        """read() が存在しないファイルに対して None を返すことをテストする."""
        # Arrange
        record_path = (
            Path(mock_settings.dataset_dir) / "ADC" / "nonexistent" / "record.json"
        )

        # Act
        with caplog.at_level(logging.WARNING, logger="mbmmi.dataset.record"):
            result = DatasetRecord.read(record_path)

        # Assert
        assert result is None
        assert "Failed to read Dataset record.json" in caplog.text

    async def test_read_invalid_json_returns_none(
        self,
        mock_settings: Settings,
        caplog: pytest.LogCaptureFixture,
    ) -> None:
        """read() が不正な JSON ファイルに対して None を返すことをテストする."""
        # Arrange
        record_dir = Path(mock_settings.dataset_dir) / "ADC" / "invalid_dataset"
        record_dir.mkdir(parents=True)

        record_path = record_dir / "record.json"
        with record_path.open("w", encoding="utf-8") as f:
            f.write("{ invalid json }")

        # Act
        with caplog.at_level(logging.WARNING, logger="mbmmi.dataset.record"):
            result = DatasetRecord.read(record_path)

        # Assert
        assert result is None
        assert "Failed to read Dataset record.json" in caplog.text

    @pytest.mark.parametrize(
        "dataset_type",
        ["ADC", "Trainable D2D", "Trainable D2DB"],
    )
    async def test_read_different_dataset_types(
        self, mock_settings: Settings, dataset_type: str
    ) -> None:
        """read() が異なるデータセットタイプのファイルを正しく読み込むことをテストする."""
        # Arrange
        dataset_record = DatasetRecord(
            dataset_name="test_dataset",
            dataset_type=dataset_type,
            created_date=1234567890,
            last_modified_date=1234567900,
        )

        tmp_path = await dataset_record.write_tmp(mock_settings)
        await dataset_record.finalize_tmp(mock_settings)
        record_path = tmp_path.with_suffix("")

        # Act
        result = DatasetRecord.read(record_path)

        # Assert
        assert result is not None
        assert result.dataset_type == dataset_type
