from pathlib import Path
from time import perf_counter
from typing import List, TypedDict

import duckdb
import polars as pl

""" 
DuckDBの検証用にダミーの defect.paruet ファイルを生成して
DuckDBで直接アクセスするサンプルコード
"""


class Defect(TypedDict):
    defect_id: pl.UInt32
    image_id: pl.UInt16
    mfov_no: pl.UInt8
    sfov_no: pl.UInt8
    area_no: pl.UInt8
    defect_no: pl.UInt16
    defect_class: pl.UInt16
    abnormality: pl.Float32
    width: pl.UInt8
    height: pl.UInt8
    area: pl.UInt8
    gray: pl.UInt8
    gray_diff: pl.UInt8
    layers: List[pl.UInt16]
    caught_by: pl.UInt8
    top_left_x: pl.UInt8
    top_left_y: pl.UInt8
    bottom_right_x: pl.UInt8
    bottom_right_y: pl.UInt8
    chip_x: pl.UInt8
    chip_y: pl.UInt8
    coord_x: pl.Float32
    coord_y: pl.Float32
    design_x: pl.Float32
    design_y: pl.Float32
    stage_x: pl.Float32
    stage_y: pl.Float32


DATA_DIR = Path("data")
DATA_FILE_PATH = Path.joinpath(DATA_DIR, "sk-defects.parquet")
N = 50_000_000
COORD_MAX = 20_000_000


def generate_defects(n: int) -> None:
    """
    ダミーの Defect データを生成してファイル保存する関数
    """
    base = pl.DataFrame({"idx": pl.int_range(0, n, eager=True, dtype=pl.UInt32)})

    # 生成時間を計測
    start_time = perf_counter()
    df = (
        base.with_columns(
            [
                (pl.col("idx") + 1).cast(pl.UInt32).alias("defect_id"),
                (pl.col("idx") % 50_000).cast(pl.UInt16).alias("image_id"),
                ((pl.col("idx") % 64) + 1).cast(pl.UInt8).alias("mfov_no"),
                ((pl.col("idx") * 3 % 64) + 1).cast(pl.UInt8).alias("sfov_no"),
                ((pl.col("idx") % 16) + 1).cast(pl.UInt8).alias("area_no"),
                ((pl.col("idx") + 10_000) % 65_536).cast(pl.UInt16).alias("defect_no"),
                ((pl.col("idx") % 12) + 1).cast(pl.UInt16).alias("defect_class"),
                (pl.col("idx") % 1_000)
                .cast(pl.Float32)
                .truediv(1_000)
                .alias("abnormality"),
                ((pl.col("idx") % 15) + 1).cast(pl.UInt8).alias("width"),
                ((pl.col("idx") * 3 % 15) + 1).cast(pl.UInt8).alias("height"),
                ((pl.col("idx") * 13) % 256).cast(pl.UInt8).alias("gray"),
                ((pl.col("idx") * 7) % 64).cast(pl.UInt8).alias("gray_diff"),
                (
                    pl.concat_list(
                        [
                            ((pl.col("idx") % 128) + 1).cast(pl.UInt16),
                            ((pl.col("idx") * 3 % 128) + 1).cast(pl.UInt16),
                            ((pl.col("idx") * 7 % 128) + 1).cast(pl.UInt16),
                        ]
                    )
                ).alias("layers"),
                (pl.col("idx") % 4).cast(pl.UInt8).alias("caught_by"),
                (pl.col("idx") * 5 % 230).cast(pl.UInt8).alias("top_left_x"),
                (pl.col("idx") * 7 % 230).cast(pl.UInt8).alias("top_left_y"),
                (pl.col("idx") * 11 % 256).cast(pl.UInt8).alias("chip_x"),
                (pl.col("idx") * 13 % 256).cast(pl.UInt8).alias("chip_y"),
            ]
        )
        .with_columns(
            [
                (pl.col("width") * pl.col("height")).cast(pl.UInt8).alias("area"),
                (pl.col("top_left_x") + pl.col("width"))
                .clip(0, 255)
                .cast(pl.UInt8)
                .alias("bottom_right_x"),
                (pl.col("top_left_y") + pl.col("height"))
                .clip(0, 255)
                .cast(pl.UInt8)
                .alias("bottom_right_y"),
                ((pl.col("idx") * 97) % (COORD_MAX + 1))
                .cast(pl.Float32)
                .alias("coord_x"),
                ((pl.col("idx") * 193) % (COORD_MAX + 1))
                .cast(pl.Float32)
                .alias("coord_y"),
                (pl.col("chip_x").cast(pl.Float32) * 0.5 + 0.25)
                .cast(pl.Float32)
                .alias("design_x"),
                (pl.col("chip_y").cast(pl.Float32) * 0.5 + 0.25)
                .cast(pl.Float32)
                .alias("design_y"),
                (pl.col("chip_x").cast(pl.Float32) * 0.5 + 0.5)
                .cast(pl.Float32)
                .alias("stage_x"),
                (pl.col("chip_y").cast(pl.Float32) * 0.5 + 0.5)
                .cast(pl.Float32)
                .alias("stage_y"),
            ]
        )
        .select(
            [
                "defect_id",
                "image_id",
                "mfov_no",
                "sfov_no",
                "area_no",
                "defect_no",
                "defect_class",
                "abnormality",
                "width",
                "height",
                "area",
                "gray",
                "gray_diff",
                "layers",
                "caught_by",
                "top_left_x",
                "top_left_y",
                "bottom_right_x",
                "bottom_right_y",
                "chip_x",
                "chip_y",
                "coord_x",
                "coord_y",
                "design_x",
                "design_y",
                "stage_x",
                "stage_y",
            ]
        )
    )
    elapsed_time = perf_counter() - start_time
    print(f"Generated {n} defects in {elapsed_time:.2f} seconds.")

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    # zstd で圧縮保存
    df.write_parquet(
        DATA_FILE_PATH,
        compression="zstd",
    )


# データファイルが存在しなければ生成する
if not DATA_FILE_PATH.exists():
    generate_defects(N)


# 保存されたファイルをPolarsでアクセス
# start_time = perf_counter()
# pl_df = (
#     pl.read_parquet(DATA_FILE_PATH)
#     .select("defect_id", "mfov_no", "sfov_no", "chip_x", "chip_y", "coord_x", "coord_y")
#     .filter(pl.col("defect_id") > 10_000_000)
# )
# elapsed_time = perf_counter() - start_time
# print(f"Read defects.parquet in {elapsed_time:.2f} seconds.")
# print(pl_df.height)
# print(pl_df.head(10))


# 保存されたファイルにduckDBで直接アクセス
start_time = perf_counter()
GRID_SIZE = 1_000_000

filters = [
    "abnormality > 0.5",
    "(chipX,chipY) IN [(3, 2), (1, 3), (4, 5)]",
]

filtered_df = duckdb.read_parquet(DATA_FILE_PATH)
for filter in filters:
    filtered_df = filtered_df.filter(filter)


SAMPLING_QUERY = f"""
SELECT
    defectId, 
    mfovNo,
    sfovNo,
    chipX,
    chipY,
    FLOOR(coordX) AS coordX,
    FLOOR(coordY) AS coordY
FROM (
    SELECT
        *,
        ROW_NUMBER() OVER (
            PARTITION BY
                FLOOR(coordX / {GRID_SIZE}),
                FLOOR(coordY / {GRID_SIZE})
            ORDER BY abnormality DESC
        ) AS rn
    FROM filtered_df
)
WHERE rn = 1
ORDER BY defectId
"""

result = duckdb.sql(SAMPLING_QUERY).pl()
elapsed_time = perf_counter() - start_time
print(f"Read defects.parquet with DuckDB in {elapsed_time:.2f} seconds.")
print(result.height)
print(result.head(10))
