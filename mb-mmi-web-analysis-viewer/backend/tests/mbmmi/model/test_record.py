"""record.py のユニットテスト."""

import logging
from pathlib import Path

import orjson
import pytest

from mbmmi.env import Settings
from mbmmi.model.record import (
    ModelRecord,
)
from mbmmi.model.table import Model, Status

pytestmark = pytest.mark.anyio


@pytest.fixture
def sample_model() -> Model:
    """テスト用の ADC Model を作成する."""
    return Model(
        model_name="test_model",
        type="ADC",
        created_date=1234567890,
        dataset_name="test_dataset",
        last_modified_date=1234567900,
        status=Status.SUCCESS,
    )


class TestModelRecord:
    """ModelRecord クラスのテストクラス."""

    @pytest.fixture
    def model_record(self, sample_model: Model) -> ModelRecord:
        """テスト用の ModelRecord を作成."""
        return ModelRecord(
            model_name=sample_model.model_name,
            type=sample_model.type,
            created_date=sample_model.created_date,
            dataset_name=sample_model.dataset_name,
            last_modified_date=sample_model.last_modified_date,
            status=int(sample_model.status),
        )

    async def test_from_model(self, sample_model: Model) -> None:
        """Model から ModelRecord が正しく生成されることをテストする."""
        # Arrange

        # Act
        record = ModelRecord.from_model(sample_model)

        # Assert
        assert record.model_name == sample_model.model_name
        assert record.type == sample_model.type
        assert record.created_date == sample_model.created_date
        assert record.dataset_name == sample_model.dataset_name
        assert record.last_modified_date == sample_model.last_modified_date
        assert record.status == int(sample_model.status)

    def test_to_dict(self, model_record: ModelRecord) -> None:
        """to_dict() が正しい辞書を返すことをテストする."""
        # Arrange

        # Act
        record_dict = model_record.to_dict()

        # Assert
        assert record_dict["modelName"] == "test_model"
        assert record_dict["type"] == "ADC"
        assert record_dict["createdDate"] == 1234567890
        assert record_dict["datasetName"] == "test_dataset"
        assert record_dict["lastModifiedDate"] == 1234567900
        assert record_dict["status"] == int(Status.SUCCESS)

    async def test_write_tmp_creates_file(
        self, model_record: ModelRecord, mock_settings: Settings
    ) -> None:
        """write_tmp() が一時ファイルを作成することをテストする."""
        # Arrange
        expected_tmp_path = (
            Path(mock_settings.adc_model_path(model_record.model_name))
            / "record.json.tmp"
        )

        # Act
        tmp_path = await model_record.write_tmp(mock_settings)

        # Assert
        assert tmp_path == expected_tmp_path
        assert tmp_path.exists()

    async def test_write_tmp_creates_directory(
        self, model_record: ModelRecord, mock_settings: Settings
    ) -> None:
        """write_tmp() がディレクトリを作成することをテストする."""
        # Arrange
        record_dir = Path(mock_settings.adc_model_path(model_record.model_name))
        assert not record_dir.exists()

        # Act
        tmp_path = await model_record.write_tmp(mock_settings)

        # Assert
        assert record_dir.exists()
        assert tmp_path.exists()

    async def test_write_tmp_content(
        self, model_record: ModelRecord, mock_settings: Settings
    ) -> None:
        """write_tmp() が正しい内容をファイルに書き込むことをテストする."""
        # Arrange

        # Act
        tmp_path = await model_record.write_tmp(mock_settings)

        # Assert
        with tmp_path.open("rb") as f:
            record_dict = orjson.loads(f.read())

        assert record_dict["modelName"] == "test_model"
        assert record_dict["type"] == "ADC"
        assert record_dict["createdDate"] == 1234567890
        assert record_dict["datasetName"] == "test_dataset"
        assert record_dict["lastModifiedDate"] == 1234567900
        assert record_dict["status"] == int(Status.SUCCESS)

    async def test_write_tmp_raises_on_write_failure(
        self,
        model_record: ModelRecord,
        mock_settings: Settings,
        monkeypatch: pytest.MonkeyPatch,
        caplog: pytest.LogCaptureFixture,
    ) -> None:
        """write_tmp() が書き込み失敗時に例外を送出することをテストする."""

        # Arrange
        async def _raise_open_file(*_args: object, **_kwargs: object) -> None:
            raise OSError("write failed")

        monkeypatch.setattr(
            "mbmmi.model.record.anyio.open_file",
            _raise_open_file,
        )

        # Act
        with caplog.at_level(logging.ERROR, logger="mbmmi.model.record"):
            with pytest.raises(OSError, match="write failed"):
                await model_record.write_tmp(mock_settings)

        # Assert
        print(caplog.text)
        assert "Failed to write Model record.json" in caplog.text

    async def test_finalize_tmp_renames_file(
        self, model_record: ModelRecord, mock_settings: Settings
    ) -> None:
        """finalize_tmp() が一時ファイルを正式なファイルにリネームすることをテストする."""
        # Arrange
        tmp_path = await model_record.write_tmp(mock_settings)
        assert tmp_path.exists()

        record_path = (
            Path(mock_settings.adc_model_path(model_record.model_name)) / "record.json"
        )

        # Act
        await model_record.finalize_tmp(mock_settings)

        # Assert
        assert not tmp_path.exists()
        assert record_path.exists()

    async def test_finalize_tmp_preserves_content(
        self, model_record: ModelRecord, mock_settings: Settings
    ) -> None:
        """finalize_tmp() がリネーム時にファイル内容を保持することをテストする."""
        # Arrange
        await model_record.write_tmp(mock_settings)
        record_path = (
            Path(mock_settings.adc_model_path(model_record.model_name)) / "record.json"
        )

        # Act
        await model_record.finalize_tmp(mock_settings)

        # Assert
        with record_path.open("rb") as f:
            record_dict = orjson.loads(f.read())

        assert record_dict["modelName"] == "test_model"
        assert record_dict["type"] == "ADC"
        assert record_dict["createdDate"] == 1234567890
        assert record_dict["datasetName"] == "test_dataset"
        assert record_dict["lastModifiedDate"] == 1234567900
        assert record_dict["status"] == int(Status.SUCCESS)

    async def test_cleanup_tmp_deletes_file(
        self, model_record: ModelRecord, mock_settings: Settings
    ) -> None:
        """cleanup_tmp() が一時ファイルを削除することをテストする."""
        # Arrange
        tmp_path = await model_record.write_tmp(mock_settings)
        assert tmp_path.exists()

        # Act
        await model_record.cleanup_tmp(mock_settings)

        # Assert
        assert not tmp_path.exists()

    async def test_cleanup_tmp_missing_file_does_not_raise(
        self, model_record: ModelRecord, mock_settings: Settings
    ) -> None:
        """cleanup_tmp() が存在しないファイルに対してエラーを発生させないことをテストする."""
        # Arrange
        # 一時ファイルを作成しない（存在しない状態）

        # Act & Assert
        # エラーが発生しないことを確認
        await model_record.cleanup_tmp(mock_settings)

    async def test_read_existing_file(
        self, model_record: ModelRecord, mock_settings: Settings
    ) -> None:
        """read() が既存のファイルから ModelRecord を読み込むことをテストする."""
        # Arrange
        await model_record.write_tmp(mock_settings)
        await model_record.finalize_tmp(mock_settings)
        record_path = (
            Path(mock_settings.adc_model_path(model_record.model_name)) / "record.json"
        )

        # Act
        result = ModelRecord.read(record_path)

        # Assert
        assert result is not None
        assert result.model_name == "test_model"
        assert result.type == "ADC"
        assert result.created_date == 1234567890
        assert result.dataset_name == "test_dataset"
        assert result.last_modified_date == 1234567900
        assert result.status == int(Status.SUCCESS)

    async def test_read_missing_file_returns_none(
        self,
        mock_settings: Settings,
        caplog: pytest.LogCaptureFixture,
    ) -> None:
        """read() が存在しないファイルに対して None を返すことをテストする."""
        # Arrange
        record_path = Path(mock_settings.adc_model_path("nonexistent")) / "record.json"

        # Act
        with caplog.at_level(logging.WARNING, logger="mbmmi.model.record"):
            result = ModelRecord.read(record_path)

        # Assert
        assert result is None
        assert "Failed to read Model record.json" in caplog.text

    async def test_read_invalid_json_returns_none(
        self,
        mock_settings: Settings,
        caplog: pytest.LogCaptureFixture,
    ) -> None:
        """read() が不正な JSON ファイルに対して None を返すことをテストする."""
        # Arrange
        record_dir = Path(mock_settings.adc_model_path("invalid_model"))
        record_dir.mkdir(parents=True)

        record_path = record_dir / "record.json"
        with record_path.open("w", encoding="utf-8") as f:
            f.write("{ invalid json }")

        # Act
        with caplog.at_level(logging.WARNING, logger="mbmmi.model.record"):
            result = ModelRecord.read(record_path)

        # Assert
        assert result is None
        assert "Failed to read Model record.json" in caplog.text
