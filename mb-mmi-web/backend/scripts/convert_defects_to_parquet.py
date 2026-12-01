import sqlite3
from pathlib import Path
from time import perf_counter

import duckdb
import polars as pl

"""
DuckDBの検証用に既存の sqlite.dbから defect.parquet ファイルを生成するスクリプト
"""
IMAGES_DB_PATH = "/home/kwatanabe/images.db"
PARQUET_PATH = "data/sk-defects.parquet"


def convert_sqlite_to_parquet(sqlite_path: str, parquet_path: str) -> None:
    con = sqlite3.connect(sqlite_path)
    df = pl.read_database(
        query="""
      SELECT *
      FROM defects
      """,
        connection=con,
    )

    # (0, 2) を基準データとして残しつつ、chipX/chipY を 0-10 全組み合わせに展開する
    chip_pairs = [(0, 2)] + [
        (chip_x, chip_y)
        for chip_x in range(11)
        for chip_y in range(11)
        if (chip_x, chip_y) != (0, 2)
    ]

    pair_df = pl.DataFrame(
        {
            "chipX_new": [chip_x for chip_x, _ in chip_pairs],
            "chipY_new": [chip_y for _, chip_y in chip_pairs],
            "replica_index": list(range(len(chip_pairs))),
        }
    )
    start_time = perf_counter()

    expanded_df = (
        df.lazy()
        .join(pair_df.lazy(), how="cross")
        .with_columns(
            [
                (pl.col("defectId") + pl.col("replica_index") * 1_000_000).alias(
                    "defectId"
                ),
                pl.col("chipX_new").alias("chipX"),
                pl.col("chipY_new").alias("chipY"),
            ]
        )
        .drop(["chipX_new", "chipY_new", "replica_index"])
        .collect()
    )

    expanded_df.write_parquet(
        parquet_path,
        compression="zstd",
    )
    elapsed_time = perf_counter() - start_time
    print(f"Expanded and saved defects.parquet in {elapsed_time:.2f} seconds.")
    print(expanded_df.height)


if not Path(PARQUET_PATH).exists():
    convert_sqlite_to_parquet(IMAGES_DB_PATH, PARQUET_PATH)

# 以降は生成された Parquet ファイルにduckDBでアクセスするサンプルコード
# 先頭10件を表示
result_df = duckdb.sql(f"SELECT * FROM read_parquet('{PARQUET_PATH}') LIMIT 10").pl()
print(result_df)
