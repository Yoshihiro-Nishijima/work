# ruff: noqa: SLF001
from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock

import polars as pl
import pytest

from mbmmi.dataset.create_job import DatasetJobErrorCode, SourceNotFoundError
from mbmmi.dataset.data_extractor import DataExtractor
from mbmmi.dataset.dataset_model import (
    AddDatasetSourceDataset,
    AddDatasetSourceResult,
)
from mbmmi.result import Result
from mbmmi.result.path import ResultPath
from mbmmi.tool_data.table import TOOLData

pytestmark = pytest.mark.anyio


@pytest.fixture
def sample_dataset_arrow_table() -> pl.LazyFrame:
    """テスト用のサンプル Polars LazyFrame を作成"""
    data = {
        "defect_id": [1, 2, 3],
        "col1": [1, 2, 3],
        "col2": ["a", "b", "c"],
    }
    return pl.DataFrame(data).lazy()


@pytest.fixture
def sample_predicted_arrow_table() -> pl.LazyFrame:
    """テスト用のサンプル Polars LazyFrame を作成"""
    data = {
        "predicted": [0, 0, 0],
    }
    return pl.DataFrame(data).lazy()


@pytest.fixture
def data_extractor() -> DataExtractor:
    """DataExtractor のインスタンスを作成"""
    return DataExtractor()


@pytest.fixture
def mock_source_result() -> AddDatasetSourceResult:
    "テスト用のResultソース情報を作成"
    return AddDatasetSourceResult(
        sourceType="result",
        executionDate=1234567890,
        recipeName="test_recipe",
        resultName="test_result",
    )


@pytest.fixture
def mock_source_dataset() -> AddDatasetSourceDataset:
    "テスト用のDatasetソース情報を作成"
    return AddDatasetSourceDataset(
        sourceType="dataset",
        createdDate=1234567890,
        datasetName="test_dataset",
        datasetType="ADC",
    )


@pytest.fixture
def mock_result_cache() -> dict[str, dict]:
    """テスト用のResult キャッシュを作成"""
    return {
        "test_result": {
            "toolData": "test_tool",
            "executionDate": 1234567890,
            "name": "test_result",
            "class": "ADC",
            "recipe": "test_recipe",
        }
    }


@pytest.fixture
def mock_tool_cache() -> dict[str, dict]:
    """テスト用のTOOLData キャッシュを作成"""
    return {
        "test_tool": {
            "executionDate": 1234567890,
            "name": "test_tool",
        }
    }


async def test_extract_from_result_success_with_arrow_files(
    data_extractor: DataExtractor,
    mock_source_result: AddDatasetSourceResult,
    mock_result_cache: dict[str, Result],
    mock_tool_cache: dict[str, TOOLData],
    sample_dataset_arrow_table: pl.LazyFrame,
    sample_predicted_arrow_table: pl.LazyFrame,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """
    Arrowファイルが存在する場合、正常に読み込めることを確認

    期待動作:
    - load_from_arrow が2回呼ばれる (dataset.arrow と predicted.arrow)
    - 3つのテーブルが返される
    """
    # load_from_arrow をモック (1回目は dataset, 2回目は predicted)
    mock_load = AsyncMock(
        side_effect=[sample_dataset_arrow_table, sample_predicted_arrow_table]
    )
    monkeypatch.setattr("mbmmi.dataset.data_extractor.load_from_arrow", mock_load)

    # get_settings をモック
    mock_settings = MagicMock()
    mock_settings.result_path.return_value = Path("/mock/result")
    monkeypatch.setattr(
        "mbmmi.dataset.data_extractor.get_settings", lambda: mock_settings
    )

    # ResultPath をモック
    mock_result_path_class = MagicMock()
    mock_result_path_instance = MagicMock(spec=ResultPath)
    mock_result_path_instance.dataset_arrow.return_value = Path("/mock/dataset.arrow")
    mock_result_path_instance.predicted_arrow.return_value = Path(
        "/mock/predicted.arrow"
    )
    mock_result_path_class.return_value = mock_result_path_instance
    monkeypatch.setattr(
        "mbmmi.dataset.data_extractor.ResultPath", mock_result_path_class
    )

    # テスト実行
    (
        dataset_table,
        annotation_table,
        predicted_table,
    ) = await data_extractor.extract_from_result(
        mock_source_result, mock_result_cache, mock_tool_cache
    )

    # 検証
    assert mock_load.call_count == 2
    assert dataset_table is not None
    assert annotation_table is not None
    assert predicted_table is not None

    # dataset_table のカラムを検証
    expected_dataset_columns = [
        "defect_id",
        "col1",
        "col2",
        "tool_execution_date",
        "tool_name",
        "result_execution_date",
        "result_name",
        "class_name",
        "recipe_name",
    ]
    assert dataset_table.collect_schema().names() == expected_dataset_columns

    # predicted_table のカラムを検証(変更なし)
    expected_predicted_columns = [
        "predicted",
    ]
    assert predicted_table.collect_schema().names() == expected_predicted_columns

    # annotation_table のカラムを検証(categoryのみ)
    expected_annotation_columns = [
        "category",
    ]
    annotation_schema = annotation_table.collect_schema()
    assert annotation_schema.names() == expected_annotation_columns
    assert annotation_schema["category"] == pl.UInt8

    # LazyFrame を collect() して DataFrame に変換
    dataset_table = dataset_table.collect()
    predicted_table = predicted_table.collect()
    annotation_table = annotation_table.collect()

    # データの内容を検証
    assert len(dataset_table) == 3
    assert dataset_table["tool_execution_date"][0] == datetime.fromtimestamp(
        1234567890, tz=timezone.utc
    ).replace(tzinfo=None)
    assert dataset_table["tool_name"][0] == "test_tool"
    assert dataset_table["result_execution_date"][0] == datetime.fromtimestamp(
        1234567890, tz=timezone.utc
    ).replace(tzinfo=None)
    assert dataset_table["result_name"][0] == "test_result"
    assert dataset_table["class_name"][0] == "ADC"
    assert dataset_table["recipe_name"][0] == "test_recipe"

    assert len(predicted_table) == 3
    assert predicted_table["predicted"][0] == 0

    assert len(annotation_table) == 3
    assert annotation_table["category"][0] == 0


async def test_extract_from_result_arrow_file_not_found(
    data_extractor: DataExtractor,
    mock_source_result: AddDatasetSourceResult,
    mock_result_cache: dict[str, Result],
    mock_tool_cache: dict[str, TOOLData],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """
    Arrowファイルが存在しない場合、SourceNotFoundError が発生することを確認

    期待動作:
    - load_from_arrow が FileNotFoundError を投げる
    - SourceNotFoundError が発生する
    """
    # load_from_arrow をモックして FileNotFoundError を投げる
    mock_load = AsyncMock(side_effect=FileNotFoundError("dataset.arrow"))
    monkeypatch.setattr("mbmmi.dataset.data_extractor.load_from_arrow", mock_load)

    # get_settings をモック
    mock_settings = MagicMock()
    mock_settings.result_path.return_value = Path("/mock/result")
    monkeypatch.setattr(
        "mbmmi.dataset.data_extractor.get_settings", lambda: mock_settings
    )

    # ResultPath をモック
    mock_result_path_class = MagicMock()
    mock_result_path_instance = MagicMock(spec=ResultPath)
    mock_result_path_instance.dataset_arrow.return_value = Path("/mock/dataset.arrow")
    mock_result_path_instance.predicted_arrow.return_value = Path(
        "/mock/predicted.arrow"
    )
    mock_result_path_class.return_value = mock_result_path_instance
    monkeypatch.setattr(
        "mbmmi.dataset.data_extractor.ResultPath", mock_result_path_class
    )

    # SourceNotFoundError が発生することを確認
    with pytest.raises(SourceNotFoundError) as exc_info:
        await data_extractor.extract_from_result(
            mock_source_result, mock_result_cache, mock_tool_cache
        )

    # エラーの詳細を検証
    error = exc_info.value
    assert error.source_type == "Result"
    assert error.error_code == DatasetJobErrorCode.SOURCE_DELETED_DURING_CREATION
    assert "result_name" in error.metadata
    assert "recipe_name" in error.metadata
    assert "execution_date" in error.metadata
    assert "file_name" in error.metadata


async def test_extract_from_dataset_success(
    data_extractor: DataExtractor,
    mock_source_dataset: AddDatasetSourceDataset,
    sample_dataset_arrow_table: pl.LazyFrame,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """
    dataset.arrowから正常に読み込めることを確認

    期待動作:
    - load_from_arrow が3回呼ばれる
    - 3つのテーブルが返される
    """
    # load_from_arrow をモック
    mock_load = AsyncMock(return_value=sample_dataset_arrow_table)
    monkeypatch.setattr("mbmmi.dataset.data_extractor.load_from_arrow", mock_load)

    # DatasetPath をモック
    from mbmmi.dataset.path import DatasetPath

    mock_dataset_path = DatasetPath("/mock/dataset", "ADC", "test_dataset")

    # テスト実行
    (
        dataset_table,
        annotation_table,
        predicted_table,
    ) = await data_extractor.extract_from_dataset(
        mock_source_dataset, mock_dataset_path
    )

    # 検証
    assert mock_load.call_count == 3
    assert dataset_table is not None
    assert annotation_table is not None
    assert predicted_table is not None


async def test_extract_from_dataset_arrow_file_not_found(
    data_extractor: DataExtractor,
    mock_source_dataset: AddDatasetSourceDataset,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """
    Arrowファイルが存在しない場合、SourceNotFoundError が発生することを確認

    期待動作:
    - load_from_arrow が FileNotFoundError を投げる
    - SourceNotFoundError が発生する
    """
    # load_from_arrow をモックして FileNotFoundError を投げる
    mock_load = AsyncMock(side_effect=FileNotFoundError("dataset.arrow"))
    monkeypatch.setattr("mbmmi.dataset.data_extractor.load_from_arrow", mock_load)

    # DatasetPath をモック
    from mbmmi.dataset.path import DatasetPath

    mock_dataset_path = DatasetPath("/mock/dataset", "ADC", "test_dataset")

    # SourceNotFoundError が発生することを確認
    with pytest.raises(SourceNotFoundError) as exc_info:
        await data_extractor.extract_from_dataset(
            mock_source_dataset, mock_dataset_path
        )

    # エラーの詳細を検証
    error = exc_info.value
    assert error.source_type == "Dataset"
    assert error.error_code == DatasetJobErrorCode.SOURCE_DELETED_DURING_CREATION
    assert "dataset_name" in error.metadata
    assert "dataset_type" in error.metadata
    assert "file_name" in error.metadata
