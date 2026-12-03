"""Arrow ファイル操作のユーティリティ関数"""

from pathlib import Path

import anyio
import polars as pl


async def ensure_directory_exists(arrow_path: Path) -> None:
    """ディレクトリが存在しない場合に作成"""
    await anyio.Path(arrow_path).parent.mkdir(parents=True, exist_ok=True)


async def load_from_arrow(arrow_path: Path) -> pl.LazyFrame:
    """
    Arrowファイルからデータを読み込む

    Args:
        arrow_path (Path): Arrowファイルのパス

    Returns:
        pl.LazyFrame: 抽出したデータのPolars LazyFrame

    Raises:
        FileNotFoundError: ファイルが存在しない場合
    """
    # scan_ipc実行時はファイルが存在しなくてもエラーが発生しないため、
    # 事前に存在チェックを行う
    if not await anyio.Path(arrow_path).exists():
        raise FileNotFoundError(2, f"No such file: {arrow_path}", str(arrow_path))

    def _read_arrow():
        return pl.scan_ipc(str(arrow_path))

    return await anyio.to_thread.run_sync(_read_arrow)


async def count_rows(lf: pl.LazyFrame) -> int:
    """
    LazyFrame の行数を取得して返す。

    この関数は LazyFrame をスキャンして `pl.len()` を評価するため、
    内部で小さな collect を行う。重いデータ全体をメモリに展開しない。

    Args:
        lf (pl.LazyFrame): 行数をカウントする LazyFrame

    Returns:
        int: 行数
    """

    def _count():
        df = lf.select(pl.len().alias("n")).collect()
        return int(df["n"][0]) if df.height > 0 else 0

    return await anyio.to_thread.run_sync(_count)


async def append_arrow_file(
    arrow_path: Path,
    new_table: pl.LazyFrame | pl.DataFrame,
    *,
    compat_level: pl.CompatLevel | None = None,
    concat_how: str | None = None,
) -> None:
    """
    新規テーブルを既存ファイルの末尾に追記して保存

    Args:
        arrow_path (Path): 保存先のArrowファイルパス
        new_table (pl.LazyFrame | pl.DataFrame): 追記する新規テーブル
        compat_level (pl.CompatLevel | None): Polars の互換性レベル。
            古いバージョンの pyarrow との互換性が必要な場合に指定
        concat_how (str | None): pl.concat の how 指定。既存ファイルとの型差異を
            吸収する必要がある場合に使用する。
    """
    # 空のテーブルは追記不要
    if isinstance(new_table, pl.DataFrame):
        if len(new_table) == 0:
            return
        new_table_lf = new_table.lazy()
    else:
        # LazyFrameの場合は行数を確認
        if await count_rows(new_table) == 0:
            return
        new_table_lf = new_table

    # 既存ファイルが存在しない場合は,新規ファイルとして保存して終了
    try:
        existing_table = await load_from_arrow(arrow_path)
    except FileNotFoundError:
        await save_arrow_file(new_table, arrow_path, compat_level=compat_level)
        return

    # 既存テーブルと新規テーブルを結合
    if concat_how:
        combined_table = pl.concat([existing_table, new_table_lf], how=concat_how)
    else:
        combined_table = pl.concat([existing_table, new_table_lf])
    await save_arrow_file(combined_table, arrow_path, compat_level=compat_level)


async def save_arrow_file(
    table: pl.LazyFrame | pl.DataFrame,
    arrow_path: Path,
    *,
    compat_level: pl.CompatLevel | None = None,
) -> None:
    """
    Polars LazyFrame を Arrow IPC ファイルに保存

    一時ファイル(.tmp)に書き込んでからリネームすることで、
    書き込み途中の不完全なファイルが残ることを防ぐ

    Args:
        table (pl.LazyFrame | pl.DataFrame): Polars LazyFrame または DataFrame
        arrow_path (Path): 保存先のArrowファイルパス
        compat_level (pl.CompatLevel | None): Polars の互換性レベル。
            古いバージョンの pyarrow との互換性が必要な場合に指定
    """
    tmp_path = arrow_path.with_suffix(arrow_path.suffix + ".tmp")
    await ensure_directory_exists(tmp_path)

    # 一時ファイルに書き込み
    def _write_tmp_from_lazy():
        table.sink_ipc(str(tmp_path), compat_level=compat_level)

    def _write_tmp_from_df():
        table.write_ipc(str(tmp_path), compat_level=compat_level)

    # LazyFrame の場合は評価して書き込み、DataFrame の場合はそのまま書き出す
    if isinstance(table, pl.LazyFrame):
        await anyio.to_thread.run_sync(_write_tmp_from_lazy)
    else:
        await anyio.to_thread.run_sync(_write_tmp_from_df)

    # アトミックにリネーム
    await anyio.Path(tmp_path).rename(anyio.Path(arrow_path))
