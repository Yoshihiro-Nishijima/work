import polars as pl
import pytest

from mbmmi.util.arrow_utils import (
    append_arrow_file,
    count_rows,
    ensure_directory_exists,
    load_from_arrow,
    save_arrow_file,
)


@pytest.fixture
def sample_table() -> pl.DataFrame:
    """テスト用のサンプル Polars DataFrame を作成。"""
    data = {"column1": [1, 2, 3], "column2": ["a", "b", "c"]}
    return pl.DataFrame(data)


@pytest.fixture
def empty_table(sample_table: pl.DataFrame) -> pl.DataFrame:
    """テスト用の空の Polars DataFrame を作成。"""
    return sample_table.limit(0)


@pytest.mark.anyio
async def test_ensure_directory_exists(tmp_path) -> None:
    """ディレクトリが存在しない場合に作成されることをテスト。"""
    # Arrange
    arrow_path = tmp_path / "subdir" / "nested" / "test.arrow"
    assert not arrow_path.parent.exists()

    # Act
    await ensure_directory_exists(arrow_path)

    # Assert
    assert arrow_path.parent.exists()


@pytest.mark.anyio
async def test_ensure_directory_exists_already_exists(tmp_path) -> None:
    """ディレクトリが既に存在する場合でもエラーにならないことをテスト。"""
    # Arrange
    arrow_path = tmp_path / "existing_dir" / "test.arrow"
    arrow_path.parent.mkdir(parents=True)
    assert arrow_path.parent.exists()

    # Act & Assert
    await ensure_directory_exists(arrow_path)
    assert arrow_path.parent.exists()


@pytest.mark.anyio
async def test_load_from_arrow(sample_table: pl.DataFrame, tmp_path) -> None:
    """Arrowファイルからデータを読み込むテスト。"""
    # Arrange
    arrow_path = tmp_path / "test.arrow"
    await save_arrow_file(sample_table, arrow_path)

    # Act
    loaded_table = await load_from_arrow(arrow_path)

    # Assert
    assert loaded_table.collect().equals(sample_table)


@pytest.mark.anyio
async def test_load_from_arrow_file_not_found(tmp_path) -> None:
    """存在しないファイルに対して load_from_arrow を呼び出すと
    FileNotFoundError が発生すること"""
    # Arrange
    nonexistent_path = tmp_path / "nonexistent.arrow"

    # Act & Assert
    with pytest.raises(FileNotFoundError):
        await load_from_arrow(nonexistent_path)


@pytest.mark.anyio
async def test_append_arrow_file_missing_file_lazyframe_new_data(
    sample_table: pl.DataFrame, tmp_path
) -> None:
    """
    入力データ型: LazyFrame
    既存ファイル: ファイルなし
    新データ: データあり
    """
    # Arrange
    arrow_path = tmp_path / "test.arrow"

    # Act
    await append_arrow_file(arrow_path, sample_table.lazy())

    # Assert
    # ファイルが存在し、テーブルが含まれていることを確認
    assert arrow_path.exists()
    loaded_table = await load_from_arrow(arrow_path)
    assert loaded_table.collect().equals(sample_table)


@pytest.mark.anyio
async def test_append_arrow_file_existing_file_with_data_lazyframe_new_data(
    sample_table: pl.DataFrame, tmp_path
) -> None:
    """
    入力データ型: LazyFrame
    既存ファイル: データあり
    新データ: データあり
    """
    # Arrange
    arrow_path = tmp_path / "test.arrow"
    # 初期テーブルを作成
    initial_table = pl.DataFrame({"column1": [4, 5], "column2": ["d", "e"]})
    await save_arrow_file(initial_table, arrow_path)

    existing_table = await load_from_arrow(arrow_path)
    assert existing_table.collect().equals(initial_table)

    # Act
    # 新しいテーブルと追記
    await append_arrow_file(arrow_path, sample_table.lazy())

    # Assert
    # 追記されたテーブルを確認
    loaded_table = await load_from_arrow(arrow_path)
    expected = pl.DataFrame(
        {"column1": [4, 5, 1, 2, 3], "column2": ["d", "e", "a", "b", "c"]}
    )
    assert loaded_table.collect().equals(expected)


@pytest.mark.anyio
async def test_append_arrow_file_existing_file_with_data_lazyframe_empty_new(
    empty_table: pl.DataFrame,
    sample_table: pl.DataFrame,
    tmp_path,
) -> None:
    """
    入力データ型: LazyFrame
    既存ファイル: データあり
    新データ: 空
    """
    # Arrange
    arrow_path = tmp_path / "test.arrow"
    await save_arrow_file(sample_table, arrow_path)

    # Act
    await append_arrow_file(arrow_path, empty_table.lazy())

    # Assert
    loaded_table = await load_from_arrow(arrow_path)
    assert loaded_table.collect().equals(sample_table)


@pytest.mark.anyio
async def test_append_arrow_file_existing_file_with_data_dataframe_empty_new(
    empty_table: pl.DataFrame,
    sample_table: pl.DataFrame,
    tmp_path,
) -> None:
    """
    入力データ型: DataFrame
    既存ファイル: データあり
    新データ: 空
    """
    # Arrange
    arrow_path = tmp_path / "test.arrow"
    await save_arrow_file(sample_table, arrow_path)

    # Act
    await append_arrow_file(arrow_path, empty_table)

    # Assert
    loaded_table = await load_from_arrow(arrow_path)
    assert loaded_table.collect().equals(sample_table)


@pytest.mark.anyio
async def test_append_arrow_file_existing_file_empty_lazyframe_new_data(
    empty_table: pl.DataFrame,
    sample_table: pl.DataFrame,
    tmp_path,
) -> None:
    """
    入力データ型: LazyFrame
    既存ファイル: データなし
    新データ: データあり
    """
    # Arrange
    arrow_path = tmp_path / "test.arrow"
    await save_arrow_file(empty_table, arrow_path)

    # Act
    await append_arrow_file(arrow_path, sample_table.lazy())

    # Assert
    loaded_table = await load_from_arrow(arrow_path)
    expected = pl.DataFrame({"column1": [1, 2, 3], "column2": ["a", "b", "c"]})
    assert loaded_table.collect().equals(expected)


@pytest.mark.anyio
async def test_append_arrow_file_existing_file_empty_lazyframe_empty_new(
    empty_table: pl.DataFrame,
    tmp_path,
) -> None:
    """
    入力データ型: LazyFrame
    既存ファイル: データなし
    新データ: 空
    """
    # Arrange
    arrow_path = tmp_path / "test.arrow"
    await save_arrow_file(empty_table, arrow_path)

    # Act
    await append_arrow_file(arrow_path, empty_table.lazy())

    # Assert
    loaded_table = await load_from_arrow(arrow_path)
    assert loaded_table.collect().equals(empty_table)


@pytest.mark.anyio
async def test_append_arrow_file_existing_file_empty_dataframe_new_data(
    empty_table: pl.DataFrame,
    sample_table: pl.DataFrame,
    tmp_path,
) -> None:
    """
    入力データ型: DataFrame
    既存ファイル: データなし
    新データ: データあり
    """
    # Arrange
    arrow_path = tmp_path / "test.arrow"
    await save_arrow_file(empty_table, arrow_path)

    # Act
    await append_arrow_file(arrow_path, sample_table)

    # Assert
    loaded_table = await load_from_arrow(arrow_path)
    expected = pl.DataFrame({"column1": [1, 2, 3], "column2": ["a", "b", "c"]})
    assert loaded_table.collect().equals(expected)


@pytest.mark.anyio
async def test_append_arrow_file_existing_file_empty_dataframe_empty_new(
    empty_table: pl.DataFrame,
    tmp_path,
) -> None:
    """
    入力データ型: DataFrame
    既存ファイル: データなし
    新データ: 空
    """
    # Arrange
    arrow_path = tmp_path / "test.arrow"
    await save_arrow_file(empty_table, arrow_path)

    # Act
    await append_arrow_file(arrow_path, empty_table)

    # Assert
    loaded_table = await load_from_arrow(arrow_path)
    assert loaded_table.collect().equals(empty_table)


@pytest.mark.anyio
async def test_append_arrow_file_creates_directory(
    sample_table: pl.DataFrame, tmp_path
) -> None:
    """入力データ型: DataFrame, 既存ディレクトリ: ディレクトリなし, 新データ: あり"""
    # Arrange
    arrow_path = tmp_path / "subdir" / "test.arrow"
    assert not arrow_path.parent.exists()

    # Act
    await append_arrow_file(arrow_path, sample_table)

    # Assert
    assert arrow_path.parent.exists()
    assert arrow_path.exists()


@pytest.mark.anyio
async def test_append_arrow_file_missing_file_dataframe_new_data(
    sample_table: pl.DataFrame, tmp_path
) -> None:
    """
    入力データ型: DataFrame
    既存ファイル: ファイルなし
    新データ: データあり
    """
    # Arrange
    arrow_path = tmp_path / "test.arrow"

    # Act: DataFrameをそのまま渡す (LazyFrameでなく)
    await append_arrow_file(arrow_path, sample_table)

    # Assert
    assert arrow_path.exists()
    loaded_table = await load_from_arrow(arrow_path)
    assert loaded_table.collect().equals(sample_table)


@pytest.mark.anyio
async def test_append_arrow_file_existing_file_with_data_dataframe_new_data(
    sample_table: pl.DataFrame, tmp_path
) -> None:
    """
    入力データ型: DataFrame
    既存ファイル: データあり
    新データ: データあり
    """
    # Arrange
    arrow_path = tmp_path / "test.arrow"
    initial_table = pl.DataFrame({"column1": [4, 5], "column2": ["d", "e"]})
    await save_arrow_file(initial_table, arrow_path)

    # Act: DataFrameを追記
    await append_arrow_file(arrow_path, sample_table)

    # Assert
    loaded_table = await load_from_arrow(arrow_path)
    expected = pl.DataFrame(
        {"column1": [4, 5, 1, 2, 3], "column2": ["d", "e", "a", "b", "c"]}
    )
    assert loaded_table.collect().equals(expected)


@pytest.mark.anyio
async def test_append_arrow_file_concat_how_vertical_relaxed(tmp_path) -> None:
    """concat_how 指定で型差異があっても結合できることを確認する"""
    arrow_path = tmp_path / "test.arrow"
    existing_table = pl.DataFrame(
        {
            "category": pl.Series("category", [1, 2], dtype=pl.UInt8),
        }
    )
    await save_arrow_file(existing_table, arrow_path)

    new_table = pl.DataFrame({"category": [3, 4]})
    await append_arrow_file(
        arrow_path,
        new_table,
        concat_how="vertical_relaxed",
    )

    loaded_table = await load_from_arrow(arrow_path)
    collected = loaded_table.collect()
    assert collected["category"].to_list() == [1, 2, 3, 4]


@pytest.mark.anyio
async def test_save_arrow_file_with_lazyframe(
    sample_table: pl.DataFrame, tmp_path
) -> None:
    """`pl.LazyFrame` を渡したときに正しく保存されることをテスト。"""
    # Arrange
    arrow_path = tmp_path / "lazy_test.arrow"
    lf = sample_table.lazy()

    # Act
    await save_arrow_file(lf, arrow_path)

    # Assert
    assert arrow_path.exists()
    loaded_table = await load_from_arrow(arrow_path)
    assert loaded_table.collect().equals(sample_table)


@pytest.mark.anyio
async def test_save_arrow_file_with_dataframe(
    sample_table: pl.DataFrame, tmp_path
) -> None:
    """`pl.DataFrame` を渡したときに正しく保存されることをテスト。"""
    # Arrange
    arrow_path = tmp_path / "df_test.arrow"

    # Act
    await save_arrow_file(sample_table, arrow_path)

    # Assert
    assert arrow_path.exists()
    loaded_table = await load_from_arrow(arrow_path)
    assert loaded_table.collect().equals(sample_table)


@pytest.mark.anyio
async def test_save_arrow_file_overwrites(sample_table: pl.DataFrame, tmp_path) -> None:
    """既存ファイルを上書き保存するテスト。"""
    # Arrange
    arrow_path = tmp_path / "test.arrow"
    initial_table = pl.DataFrame({"column1": [4, 5], "column2": ["d", "e"]})
    await save_arrow_file(initial_table, arrow_path)

    # Act
    await save_arrow_file(sample_table, arrow_path)

    # Assert
    loaded_table = await load_from_arrow(arrow_path)
    assert loaded_table.collect().equals(sample_table)


@pytest.mark.anyio
async def test_save_arrow_file_creates_directory(
    sample_table: pl.DataFrame, tmp_path
) -> None:
    """ディレクトリが存在しない場合に作成することをテスト。"""
    # Arrange
    arrow_path = tmp_path / "nested" / "subdir" / "test.arrow"
    assert not arrow_path.parent.exists()

    # Act
    await save_arrow_file(sample_table, arrow_path)

    # Assert
    assert arrow_path.parent.exists()
    assert arrow_path.exists()


@pytest.mark.anyio
async def test_count_rows():
    """count_rows が正しい行数を返すこと"""
    # Arrange
    lf = pl.DataFrame({"a": [1, 2, 3]}).lazy()

    # Act
    n = await count_rows(lf)

    # Assert
    assert n == 3


@pytest.mark.anyio
async def test_count_rows_on_empty_lazyframe():
    """空の LazyFrame に対して `count_rows` が 0 を返すこと"""
    # Arrange
    lf = pl.DataFrame({"a": []}).lazy()

    # Act
    n = await count_rows(lf)

    # Assert
    assert n == 0
