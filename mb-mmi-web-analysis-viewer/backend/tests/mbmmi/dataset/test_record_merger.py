# ruff: noqa: SLF001
from unittest.mock import AsyncMock, MagicMock

import polars as pl
import pytest

from mbmmi.dataset.dataset_model import AddDatasetSourceResult
from mbmmi.dataset.path import DatasetPath
from mbmmi.dataset.record_merger import RecordMerger, SchemaIncompatibilityError
from mbmmi.util.arrow_utils import load_from_arrow

pytestmark = pytest.mark.anyio


@pytest.fixture
def sample_dataset_table() -> pl.LazyFrame:
    """テスト用のサンプル dataset LazyFrame テーブルを作成"""
    data = {
        "dataset_id": [1, 2, 3],
        "result_execution_date": [1, 2, 3],
        "tool_execution_date": [10, 20, 30],
        "defect_id": [1, 2, 3],
    }
    return pl.LazyFrame(
        data,
        schema={
            "dataset_id": pl.UInt32,
            "result_execution_date": pl.Int64,
            "tool_execution_date": pl.Int64,
            "defect_id": pl.Int64,
        },
    )


@pytest.fixture
def sample_annotation_table() -> pl.LazyFrame:
    """テスト用のサンプル annotation LazyFrame テーブルを作成"""
    data = {
        "dataset_id": [1, 2, 3],
        "category": ["a1", "a2", "a3"],
    }
    return pl.LazyFrame(data, schema={"dataset_id": pl.UInt32, "category": pl.Utf8})


@pytest.fixture
def sample_predicted_table() -> pl.LazyFrame:
    """テスト用のサンプル predicted LazyFrame テーブルを作成"""
    data = {
        "predicted": ["p1", "p2", "p3"],
    }
    return pl.LazyFrame(data)


@pytest.fixture
def empty_dataset_table() -> pl.LazyFrame:
    """テスト用の空の dataset LazyFrame テーブルを作成"""
    # return an empty LazyFrame with required key columns
    return pl.LazyFrame(
        {
            "result_execution_date": [],
            "tool_execution_date": [],
            "defect_id": [],
        }
    )


@pytest.fixture
def mock_dataset_path_factory(tmp_path) -> MagicMock:
    """DatasetPath のファクトリ関数をモック"""

    def _factory():
        mock_path = MagicMock(spec=DatasetPath)
        mock_path.dataset_arrow_tmp.return_value = tmp_path / "dataset.arrow.tmp"
        mock_path.annotation_arrow_tmp.return_value = tmp_path / "annotation.arrow.tmp"
        mock_path.predicted_arrow_tmp.return_value = tmp_path / "predicted.arrow.tmp"
        return mock_path

    return _factory


@pytest.fixture
def record_merger(mock_dataset_path_factory: MagicMock) -> RecordMerger:
    """RecordMerger のインスタンスを作成"""
    return RecordMerger(mock_dataset_path_factory)


@pytest.fixture
def sample_result_source() -> AddDatasetSourceResult:
    """テスト用の AddDatasetSourceResult を返すフィクスチャ"""
    return AddDatasetSourceResult(
        result_name="result1", recipe_name="recipe1", execution_date=1
    )


async def test_merge_records_batch_appends_once(
    record_merger: RecordMerger,
    sample_result_source: AddDatasetSourceResult,
    tmp_path,
) -> None:
    """
    merge_records_batch の正常系をテスト

    複数ソースを一括でマージし、dataset_id が連番になることを確認
    """
    source2 = AddDatasetSourceResult(
        result_name="result2", recipe_name="recipe2", execution_date=2
    )

    dataset_table1 = pl.LazyFrame(
        {
            "result_execution_date": [1, 2],
            "tool_execution_date": [10, 20],
            "defect_id": [1, 2],
        }
    )
    annotation_table1 = pl.LazyFrame({"category": ["a1", "a2"]})
    predicted_table1 = pl.LazyFrame({"predicted": ["p1", "p2"]})

    dataset_table2 = pl.LazyFrame(
        {
            "result_execution_date": [3],
            "tool_execution_date": [30],
            "defect_id": [3],
        }
    )
    annotation_table2 = pl.LazyFrame({"category": ["a3"]})
    predicted_table2 = pl.LazyFrame({"predicted": ["p3"]})

    results = await record_merger.merge_records_batch(
        [
            (
                sample_result_source,
                (dataset_table1, annotation_table1, predicted_table1),
            ),
            (source2, (dataset_table2, annotation_table2, predicted_table2)),
        ]
    )

    assert len(results) == 2
    assert results[0][0] == sample_result_source
    assert results[1][0] == source2
    assert results[0][1]["dataset_id"].to_list() == [1, 2]
    assert results[1][1]["dataset_id"].to_list() == [3]

    dataset_path = tmp_path / "dataset.arrow.tmp"
    saved_dataset = await load_from_arrow(dataset_path)
    saved_dataset_df = saved_dataset.collect()
    assert saved_dataset_df["dataset_id"].to_list() == [1, 2, 3]

    annotation_path = tmp_path / "annotation.arrow.tmp"
    saved_annotation = await load_from_arrow(annotation_path)
    saved_annotation_df = saved_annotation.collect()
    assert saved_annotation_df["dataset_id"].to_list() == [1, 2, 3]
    assert saved_annotation_df["category"].to_list() == ["a1", "a2", "a3"]

    predicted_path = tmp_path / "predicted.arrow.tmp"
    saved_predicted = await load_from_arrow(predicted_path)
    saved_predicted_df = saved_predicted.collect()
    assert "dataset_id" not in saved_predicted_df.columns
    assert saved_predicted_df["predicted"].to_list() == ["p1", "p2", "p3"]


async def test_merge_records_batch_schema_incompatible(
    record_merger: RecordMerger,
    sample_result_source: AddDatasetSourceResult,
) -> None:
    """
    merge_records_batch のスキーマ不整合をテスト

    dataset のカラム不一致で例外が発生することを確認
    """
    source2 = AddDatasetSourceResult(
        result_name="result2", recipe_name="recipe2", execution_date=2
    )

    dataset_table1 = pl.LazyFrame(
        {
            "result_execution_date": [1],
            "tool_execution_date": [10],
            "defect_id": [1],
        }
    )
    annotation_table1 = pl.LazyFrame({"category": ["a1"]})
    predicted_table1 = pl.LazyFrame({"predicted": ["p1"]})

    dataset_table2 = pl.LazyFrame(
        {
            "result_execution_date": [2],
            "tool_execution_date": [20],
            "defect_id": [2],
            "extra": ["x"],
        }
    )
    annotation_table2 = pl.LazyFrame({"category": ["a2"]})
    predicted_table2 = pl.LazyFrame({"predicted": ["p2"]})

    with pytest.raises(SchemaIncompatibilityError):
        await record_merger.merge_records_batch(
            [
                (
                    sample_result_source,
                    (dataset_table1, annotation_table1, predicted_table1),
                ),
                (source2, (dataset_table2, annotation_table2, predicted_table2)),
            ]
        )


async def test_merge_records_batch_annotation_type_mismatch_allowed(
    record_merger: RecordMerger,
    sample_result_source: AddDatasetSourceResult,
) -> None:
    """
    merge_records_batch のannotation型不一致をテスト

    annotation の型が異なってもエラーにならないことを確認
    """
    source2 = AddDatasetSourceResult(
        result_name="result2", recipe_name="recipe2", execution_date=2
    )

    dataset_table1 = pl.LazyFrame(
        {
            "result_execution_date": [1],
            "tool_execution_date": [10],
            "defect_id": [1],
        }
    )
    annotation_table1 = pl.LazyFrame({"category": ["a1"]})
    predicted_table1 = pl.LazyFrame({"predicted": ["p1"]})

    dataset_table2 = pl.LazyFrame(
        {
            "result_execution_date": [2],
            "tool_execution_date": [20],
            "defect_id": [2],
        }
    )
    annotation_table2 = pl.LazyFrame({"category": [1]})
    predicted_table2 = pl.LazyFrame({"predicted": ["p2"]})

    results = await record_merger.merge_records_batch(
        [
            (
                sample_result_source,
                (dataset_table1, annotation_table1, predicted_table1),
            ),
            (source2, (dataset_table2, annotation_table2, predicted_table2)),
        ]
    )

    assert len(results) == 2


async def test_merge_records_batch_dataset_type_mismatch_raises(
    record_merger: RecordMerger,
    sample_result_source: AddDatasetSourceResult,
) -> None:
    """
    merge_records_batch のdataset型不一致をテスト

    dataset の型不一致で例外が発生することを確認
    """
    source2 = AddDatasetSourceResult(
        result_name="result2", recipe_name="recipe2", execution_date=2
    )

    dataset_table1 = pl.LazyFrame(
        {
            "result_execution_date": [1],
            "tool_execution_date": [10],
            "defect_id": [1],
        }
    )
    annotation_table1 = pl.LazyFrame({"category": ["a1"]})
    predicted_table1 = pl.LazyFrame({"predicted": ["p1"]})

    dataset_table2 = pl.LazyFrame(
        {
            "result_execution_date": [2],
            "tool_execution_date": [20],
            "defect_id": [2],
        }
    ).with_columns(defect_id=pl.col("defect_id").cast(pl.Int32))
    annotation_table2 = pl.LazyFrame({"category": ["a2"]})
    predicted_table2 = pl.LazyFrame({"predicted": ["p2"]})

    with pytest.raises(SchemaIncompatibilityError):
        await record_merger.merge_records_batch(
            [
                (
                    sample_result_source,
                    (dataset_table1, annotation_table1, predicted_table1),
                ),
                (source2, (dataset_table2, annotation_table2, predicted_table2)),
            ]
        )


async def test_merge_records_batch_predicted_type_mismatch_raises(
    record_merger: RecordMerger,
    sample_result_source: AddDatasetSourceResult,
) -> None:
    """
    merge_records_batch のpredicted型不一致をテスト

    predicted の型不一致で例外が発生することを確認
    """
    source2 = AddDatasetSourceResult(
        result_name="result2", recipe_name="recipe2", execution_date=2
    )

    dataset_table1 = pl.LazyFrame(
        {
            "result_execution_date": [1],
            "tool_execution_date": [10],
            "defect_id": [1],
        }
    )
    annotation_table1 = pl.LazyFrame({"category": ["a1"]})
    predicted_table1 = pl.LazyFrame({"predicted": ["p1"]})

    dataset_table2 = pl.LazyFrame(
        {
            "result_execution_date": [2],
            "tool_execution_date": [20],
            "defect_id": [2],
        }
    )
    annotation_table2 = pl.LazyFrame({"category": ["a2"]})
    predicted_table2 = pl.LazyFrame({"predicted": [1]})

    with pytest.raises(SchemaIncompatibilityError):
        await record_merger.merge_records_batch(
            [
                (
                    sample_result_source,
                    (dataset_table1, annotation_table1, predicted_table1),
                ),
                (source2, (dataset_table2, annotation_table2, predicted_table2)),
            ]
        )


async def test_merge_records_batch_partial_duplicates(
    record_merger: RecordMerger,
    sample_result_source: AddDatasetSourceResult,
) -> None:
    """
    merge_records_batch の部分的な重複をテスト

    先勝ちで重複が除去されることを確認
    """
    source2 = AddDatasetSourceResult(
        result_name="result2", recipe_name="recipe2", execution_date=2
    )

    dataset_table1 = pl.LazyFrame(
        {
            "result_execution_date": [1, 2],
            "tool_execution_date": [10, 20],
            "defect_id": [1, 2],
        }
    )
    annotation_table1 = pl.LazyFrame({"category": ["a1", "a2"]})
    predicted_table1 = pl.LazyFrame({"predicted": ["p1", "p2"]})

    dataset_table2 = pl.LazyFrame(
        {
            "result_execution_date": [2, 3],
            "tool_execution_date": [20, 30],
            "defect_id": [2, 3],
        }
    )
    annotation_table2 = pl.LazyFrame({"category": ["a2", "a3"]})
    predicted_table2 = pl.LazyFrame({"predicted": ["p2", "p3"]})

    results = await record_merger.merge_records_batch(
        [
            (
                sample_result_source,
                (dataset_table1, annotation_table1, predicted_table1),
            ),
            (source2, (dataset_table2, annotation_table2, predicted_table2)),
        ]
    )

    assert len(results) == 2
    assert results[0][1]["dataset_id"].to_list() == [1, 2]
    assert results[1][1]["dataset_id"].to_list() == [3]


async def test_merge_records_batch_empty_table(
    record_merger: RecordMerger,
    empty_dataset_table: pl.LazyFrame,
    tmp_path,
    sample_result_source: AddDatasetSourceResult,
) -> None:
    """
    merge_records_batch の空テーブル入力エッジケースをテスト

    空のテーブルが入力された場合、書き込みされないことを確認
    """
    annotation_table = pl.LazyFrame({"category": []})
    predicted_table = pl.LazyFrame({"predicted": []})

    results = await record_merger.merge_records_batch(
        [
            (
                sample_result_source,
                (empty_dataset_table, annotation_table, predicted_table),
            )
        ]
    )

    assert len(results) == 1
    assert len(results[0][1]) == 0
    assert not (tmp_path / "dataset.arrow.tmp").exists()
    assert not (tmp_path / "annotation.arrow.tmp").exists()
    assert not (tmp_path / "predicted.arrow.tmp").exists()


async def test_merge_records_batch_append_error(
    record_merger: RecordMerger,
    sample_result_source: AddDatasetSourceResult,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """
    merge_records_batch の書き込みエラーをテスト

    append_arrow_file が例外を投げた場合、再スローされることを確認
    """
    dataset_table = pl.LazyFrame(
        {
            "result_execution_date": [1],
            "tool_execution_date": [10],
            "defect_id": [1],
        }
    )
    annotation_table = pl.LazyFrame({"category": ["a1"]})
    predicted_table = pl.LazyFrame({"predicted": ["p1"]})

    mock_append = AsyncMock(side_effect=Exception("Write error"))
    monkeypatch.setattr("mbmmi.dataset.record_merger.append_arrow_file", mock_append)

    with pytest.raises(Exception, match="Write error"):
        await record_merger.merge_records_batch(
            [
                (
                    sample_result_source,
                    (dataset_table, annotation_table, predicted_table),
                )
            ]
        )


async def test_merge_records_batch_empty_sources(
    record_merger: RecordMerger,
) -> None:
    """sources_with_tablesが空の場合"""
    results = await record_merger.merge_records_batch([])

    assert results == []


async def test_merge_records_batch_skip_first_none_tables(
    record_merger: RecordMerger,
    sample_result_source: AddDatasetSourceResult,
) -> None:
    """sources_with_tablesの1件目のtableがNoneの場合"""

    invalid_source = AddDatasetSourceResult(
        result_name="invalid_result",
        recipe_name="invalid_recipe",
        execution_date=1,
    )

    dataset_table = pl.LazyFrame(
        {
            "result_execution_date": [2],
            "tool_execution_date": [20],
            "defect_id": [2],
        }
    )
    annotation_table = pl.LazyFrame({"category": ["a2"]})
    predicted_table = pl.LazyFrame({"predicted": ["p2"]})

    results = await record_merger.merge_records_batch(
        [
            (
                invalid_source,
                None,
            ),
            (
                sample_result_source,
                (dataset_table, annotation_table, predicted_table),
            ),
        ]
    )

    assert len(results) == 1
    assert results[0][0] == sample_result_source
    assert results[0][1]["dataset_id"].to_list() == [1]


async def test_merge_records_batch_skip_second_none_tables(
    record_merger: RecordMerger,
    sample_result_source: AddDatasetSourceResult,
) -> None:
    """sources_with_tablesの2件目のtableがNoneの場合"""

    invalid_source = AddDatasetSourceResult(
        result_name="invalid_result",
        recipe_name="invalid_recipe",
        execution_date=2,
    )

    dataset_table = pl.LazyFrame(
        {
            "result_execution_date": [1],
            "tool_execution_date": [10],
            "defect_id": [1],
        }
    )
    annotation_table = pl.LazyFrame({"category": ["a1"]})
    predicted_table = pl.LazyFrame({"predicted": ["p1"]})

    results = await record_merger.merge_records_batch(
        [
            (
                sample_result_source,
                (dataset_table, annotation_table, predicted_table),
            ),
            (
                invalid_source,
                None,
            ),
        ]
    )

    assert len(results) == 1
    assert results[0][0] == sample_result_source
    assert results[0][1]["dataset_id"].to_list() == [1]


async def test_merge_records_batch_all_none_tables(
    record_merger: RecordMerger,
) -> None:
    """sources_with_tablesのtablesが全てNoneの場合"""

    invalid_source1 = AddDatasetSourceResult(
        result_name="invalid_result_1",
        recipe_name="invalid_recipe",
        execution_date=1,
    )
    invalid_source2 = AddDatasetSourceResult(
        result_name="invalid_result_2",
        recipe_name="invalid_recipe",
        execution_date=2,
    )

    results = await record_merger.merge_records_batch(
        [
            (invalid_source1, None),
            (invalid_source2, None),
        ]
    )

    assert results == []


class TestRecordMergerPrivateMethods:
    """RecordMergerのプライベートメソッドのテストクラス"""

    def test_generate_key_string(
        self, record_merger: RecordMerger, sample_dataset_table: pl.LazyFrame
    ) -> None:
        """_generate_key_stringが正しいキー文字列を生成することを確認"""
        # Act: Expr を取得して LazyFrame に適用して評価する
        expr = record_merger._generate_key_string()
        df = sample_dataset_table.with_columns(_key=expr).select("_key").collect()
        key_list = df["_key"].to_list()

        # Assert
        assert len(key_list) == 3
        expected_keys = ["1|10|1", "2|20|2", "3|30|3"]
        assert key_list == expected_keys

    def test_generate_key_string_single_column(
        self, record_merger: RecordMerger
    ) -> None:
        """_generate_key_stringがKEY_COLUMNSを正しく使用してキーを生成することを確認"""
        # Arrange
        dataset_table = pl.LazyFrame(
            {
                "result_execution_date": [100],
                "tool_execution_date": [200],
                "defect_id": [300],
                "other_column": ["ignored"],
            }
        )

        # Act: Expr を取得して LazyFrame に適用して評価する
        expr = record_merger._generate_key_string()
        df = dataset_table.with_columns(_key=expr).select("_key").collect()
        key_list = df["_key"].to_list()

        # Assert
        assert key_list == ["100|200|300"]

    def test_as_lazyframe_with_dataframe(
        self,
        record_merger: RecordMerger,
    ) -> None:
        """DataFrameがLazyFrameに変換"""
        df = pl.DataFrame(
            {
                "result_execution_date": [1],
                "tool_execution_date": [10],
                "defect_id": [1],
            }
        )

        lf = record_merger._as_lazyframe(df)

        assert isinstance(lf, pl.LazyFrame)
        assert lf.collect().shape == (1, 3)

    def test_table_schema_with_dataframe(
        self,
        record_merger: RecordMerger,
    ) -> None:
        """DataFrame入力時にdataset_id除去"""
        df = pl.DataFrame(
            {
                "dataset_id": [1],
                "result_execution_date": [1],
                "tool_execution_date": [10],
                "defect_id": [1],
            },
            schema={
                "dataset_id": pl.UInt32,
                "result_execution_date": pl.Int64,
                "tool_execution_date": pl.Int64,
                "defect_id": pl.Int64,
            },
        )

        schema = record_merger._table_schema(df, drop_dataset_id=True)

        assert "dataset_id" not in schema
