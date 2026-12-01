from datetime import datetime, timedelta
from io import BytesIO
from time import perf_counter
from typing import Annotated, Any, cast

import duckdb
import pyarrow as pa
from fastapi import (
    APIRouter,
    HTTPException,
    Query,
    Response,
    status,
)
from orjson import loads

from mbmmi.db.query import replace_field_values
from webapp.dependencies import DefectParquetPathDep
from webapp.logging import logger

router = APIRouter()


# Defectの表示用列名変換用Map定義(SQLAlchemyのMappingが使えないので、ここで定義)
# K:表示用列名 V:Parquet列名
DEFECT_ITEM_MAPPING = {
    "defectId": "defect_id",
    "imageId": "image_id",
    "mFOVno": "mfov_no",
    "sFOVno": "sfov_no",
    "areaNo": "area_no",
    "defectNo": "defect_no",
    "defectClass": "defect_class",
    "abnormality": "abnormality",
    "width": "width",
    "height": "height",
    "area": "area",
    "gray": "gray",
    "grayDiff": "gray_diff",
    "layers": "layers",
    "caughtBy": "caught_by",
    "topLeftX": "top_left_x",
    "topLeftY": "top_left_y",
    "bottomRightX": "bottom_right_x",
    "bottomRightY": "bottom_right_y",
    "chipX": "chip_x",
    "chipY": "chip_y",
    "coordX": "coord_x",
    "coordY": "coord_y",
    "designX": "design_x",
    "designY": "design_y",
    "stageX": "stage_x",
    "stageY": "stage_y",
}


def _build_defect_parquet_sort_clause(sort_items: list[dict[str, Any]] | None) -> str:
    if not sort_items:
        return ""

    orders: list[str] = []
    for item in sort_items:
        field = item.get("field")
        if not isinstance(field, str):
            continue

        direction = item.get("direction")
        order_direction = "DESC" if direction == "desc" else "ASC"
        nulls = "NULLS LAST" if order_direction == "DESC" else "NULLS FIRST"
        orders.append(f'"{field}" {order_direction} {nulls}')

    return f" ORDER BY {', '.join(orders)}" if orders else ""


def _escape_like(value: str) -> str:
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def _build_defect_parquet_filter_clause(
    filter_model: dict[str, Any] | None,
) -> tuple[str, list[Any]]:
    if not filter_model:
        return "", []

    raw_items = filter_model.get("items")
    if not isinstance(raw_items, list):
        return "", []

    logic_operator = filter_model.get("logicOperator")
    joiner = " OR " if logic_operator == "or" else " AND "

    predicates: list[str] = []
    params: list[Any] = []

    for raw_item in raw_items:
        if not isinstance(raw_item, dict):
            continue

        column = raw_item.get("field")
        operator = raw_item.get("operator")
        value = raw_item.get("value")

        if not isinstance(column, str) or not isinstance(operator, str):
            continue

        if column is None:
            # 未知カラムは無視して続行
            continue

        col_expr = f'"{column}"'

        if operator in ("=", "equals"):
            predicates.append(f"{col_expr} = ?")
            params.append(value)
        elif operator == "!=":
            predicates.append(f"{col_expr} != ?")
            params.append(value)
        elif operator == "<":
            predicates.append(f"{col_expr} < ?")
            params.append(value)
        elif operator == "<=":
            predicates.append(f"{col_expr} <= ?")
            params.append(value)
        elif operator == ">":
            predicates.append(f"{col_expr} > ?")
            params.append(value)
        elif operator == ">=":
            predicates.append(f"{col_expr} >= ?")
            params.append(value)
        elif operator == "is":
            if "date" in column.lower() and value is not None:
                date_time = datetime.fromtimestamp(value)
                next_time = date_time + timedelta(minutes=1)
                predicates.append(f"(? <= {col_expr} AND {col_expr} < ?)")
                params.extend([date_time.timestamp(), next_time.timestamp()])
            else:
                predicates.append(f"{col_expr} IS NOT DISTINCT FROM ?")
                params.append(value)
        elif operator == "not":
            if "date" in column.lower() and value is not None:
                date_time = datetime.fromtimestamp(value)
                next_time = date_time + timedelta(minutes=1)
                predicates.append(f"({col_expr} < ? OR ? <= {col_expr})")
                params.extend([date_time.timestamp(), next_time.timestamp()])
            else:
                predicates.append(f"{col_expr} IS DISTINCT FROM ?")
                params.append(value)
        elif operator == "isEmpty":
            predicates.append(f"({col_expr} IS NULL OR {col_expr} = '')")
        elif operator == "isNotEmpty":
            predicates.append(f"({col_expr} IS NOT NULL OR {col_expr} != '')")
        elif operator in ("isAnyOf", "isNotAnyOf"):
            values = value if isinstance(value, list) else []
            if not values:
                continue
            if column == "layers" and values:
                # layers列は配列型
                if operator == "isAnyOf":
                    predicates.append("LIST_HAS_ANY(CAST(layers AS INTEGER[]), ?)")
                else:
                    predicates.append("NOT LIST_HAS_ANY(CAST(layers AS INTEGER[]), ?)")
                params.append(values)
            else:
                placeholders = ", ".join("?" for _ in values)
                if operator == "isAnyOf":
                    predicates.append(f"{col_expr} IN ({placeholders})")
                else:
                    predicates.append(f"{col_expr} NOT IN ({placeholders})")
                params.extend(values)
        elif operator == "contains":
            predicates.append(f"{col_expr} LIKE ? ESCAPE '\\\\'")
            params.append(f"%{_escape_like(str(value))}%")
        elif operator == "startsWith":
            predicates.append(f"{col_expr} LIKE ? ESCAPE '\\\\'")
            params.append(f"{_escape_like(str(value))}%")
        elif operator == "endsWith":
            predicates.append(f"{col_expr} LIKE ? ESCAPE '\\\\'")
            params.append(f"%{_escape_like(str(value))}")
        elif operator == "after" and value is not None:
            date_time = datetime.fromtimestamp(value)
            next_time = date_time + timedelta(minutes=1)
            predicates.append(f"{col_expr} >= ?")
            params.append(next_time.timestamp())
        elif operator == "onOrAfter":
            predicates.append(f"{col_expr} >= ?")
            params.append(value)
        elif operator == "before":
            predicates.append(f"{col_expr} < ?")
            params.append(value)
        elif operator == "onOrBefore" and value is not None:
            date_time = datetime.fromtimestamp(value)
            next_time = date_time + timedelta(minutes=1)
            predicates.append(f"{col_expr} < ?")
            params.append(next_time.timestamp())

    if not predicates:
        return "", []

    wrapped = [f"({predicate})" for predicate in predicates]
    return f" WHERE {joiner.join(wrapped)}", params


def _build_defect_parquet_select_clause() -> str:
    select_items = [
        f'"{column}" AS "{field}"' for field, column in DEFECT_ITEM_MAPPING.items()
    ]
    return ", ".join(select_items)


@router.get(
    "/{name}/defects",
    summary="Get Defects (Arrow)",
    response_description="欠陥情報一覧と合計件数を返す",
)
def get_defects_arrow(
    name: str,
    limit: int = 10000,
    start: int = 0,
    sort: str | None = None,
    filter: Annotated[str | None, Query(alias="filter")] = None,
    *,
    parquet_path: DefectParquetPathDep,
):
    """指定された条件でdefect一覧をArrow形式で返す
    総件数はHTTPヘッダのX-Total-Countに含める

    **データソース**
        - `~/mmi/data/Results/{name}/defects.parquet`

    """
    sort_ = loads(sort) if sort else None
    sort_model = replace_field_values(sort_, DEFECT_ITEM_MAPPING)
    filter_ = loads(filter) if filter else None
    filter_model = replace_field_values(filter_, DEFECT_ITEM_MAPPING)

    duckdb_conn = duckdb.connect()
    try:
        duckdb_conn.read_parquet(parquet_path).create_view("defects_source")
        where_clause, where_params = _build_defect_parquet_filter_clause(
            cast(dict[str, Any] | None, filter_model)
        )
        order_clause = _build_defect_parquet_sort_clause(
            cast(list[dict[str, Any]] | None, sort_model),
        )
        select_clause = _build_defect_parquet_select_clause()

        s_time = perf_counter()
        count_query = f"SELECT COUNT(*) AS total FROM defects_source{where_clause}"
        total = duckdb_conn.execute(count_query, where_params).fetchone()[0]
        logger.info("count executed in %.3f [msec]", (perf_counter() - s_time) * 1000)

        s_time = perf_counter()
        search_query = (
            f"SELECT {select_clause}, "
            "('/results/' || ? || '/' || "
            "CAST(mfov_no AS VARCHAR) || '/' || "
            "CAST(sfov_no AS VARCHAR) || '-' || "
            "CAST(defect_no AS VARCHAR) || '-defect.png') AS src "
            f"FROM defects_source{where_clause}{order_clause} LIMIT ? OFFSET ?"
        )
        result_arrow = duckdb_conn.execute(
            search_query, [name, *where_params, limit, start]
        ).to_arrow_reader()

        logger.info("search executed in %.3f [msec]", (perf_counter() - s_time) * 1000)

        stream = BytesIO()
        with pa.ipc.new_stream(stream, result_arrow.schema) as writer:
            row_count = 0
            batch_count = 0
            for batch in result_arrow:
                writer.write_batch(batch)
                row_count += batch.num_rows
                batch_count += 1

        logger.info("arrow rows before ipc=%d, batches=%d", row_count, batch_count)

        payload = stream.getvalue()
        logger.info("arrow ipc payload bytes=%d", len(payload))
    except Exception as e:
        logger.error("Error in get_defects_arrow: %s", str(e))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal Server Error while processing defects data.",
        )
    finally:
        duckdb_conn.close()

    return Response(
        content=payload,
        media_type="application/vnd.apache.arrow.stream",
        headers={"X-Total-Count": str(total)},
    )


@router.get(
    "/{name}/binning-defects-arrow",
    summary="Get Binning Defects (Arrow)",
    response_description="描画用に間引きした欠陥情報一覧を返す",
)
def get_binning_defects_arrow(
    # bin_x/y未指定時に 0 とすると大量のデータが返ってしまうので、デフォルト値を大きめに設定しておく
    bin_x: Annotated[int, Query(alias="binSizeX")] = 1_000_000,
    bin_y: Annotated[int, Query(alias="binSizeY")] = 1_000_000,
    stage_x_min: Annotated[int | None, Query(alias="stageMinX")] = None,
    stage_x_max: Annotated[int | None, Query(alias="stageMaxX")] = None,
    stage_y_min: Annotated[int | None, Query(alias="stageMinY")] = None,
    stage_y_max: Annotated[int | None, Query(alias="stageMaxY")] = None,
    filter: Annotated[str | None, Query(alias="filter")] = None,
    *,
    parquet_path: DefectParquetPathDep,
):
    """指定サイズ単位でbinningしたdefectを返すAPI (Arrow形式)

    **データソース**
        - `~/mmi/data/Results/{name}/defects.parquet`

    Args:
        name (str): 名称
        bin_x,bin_y (int): binningするサイズ (例: 10を指定すると、座標(0-9, 0-9)を1つのbinとみなす)
        stage_x_min,stage_x_max,stage_y_min,stage_y_max (int): 取得範囲のstage座標指定
        filter (str): フィルタ条件(JSON形式)

    Returns:
        Arrow IPCストリーム: 描画用Defect情報リスト
            {
                defectId: int,
                mfovno: int,
                sfovno: int,
                coordX: int,
                coordY: int
            }
    """
    filter_ = loads(filter) if filter else None
    filter_model = replace_field_values(filter_, DEFECT_ITEM_MAPPING)

    duckdb_conn = duckdb.connect()
    try:
        start_time = perf_counter()
        # 効率化のためフィルタ適用済みの一時ビューを作成
        where_clause, where_params = _build_defect_parquet_filter_clause(
            cast(dict[str, Any] | None, filter_model)
        )

        # stage座標の範囲指定がある場合は、WHERE句に追加
        stage_clause = ""
        stage_params: list[int] = []
        if stage_x_min is not None:
            stage_clause += " AND ? <= stage_x"
            stage_params.append(stage_x_min)
        if stage_x_max is not None:
            stage_clause += " AND stage_x <= ?"
            stage_params.append(stage_x_max)
        if stage_y_min is not None:
            stage_clause += " AND ? <= stage_y"
            stage_params.append(stage_y_min)
        if stage_y_max is not None:
            stage_clause += " AND stage_y <= ?"
            stage_params.append(stage_y_max)

        if where_clause == "":
            where_clause = "WHERE " + stage_clause[5:]
            where_params = stage_params
        else:
            where_clause += stage_clause
            where_params.extend(stage_params)

        print(f"where_clause: {where_clause}, {where_params}")

        # binサイズのどちらかが0の場合はそのまま取得
        if bin_x <= 0 or bin_y <= 0:
            QUERY = f"""
                SELECT
                    defect_id AS defectId,
                    mfov_no AS mfovno,
                    sfov_no AS sfovno,
                    CAST(FLOOR(stage_x) AS INTEGER) AS coordX,
                    CAST(FLOOR(stage_y) AS INTEGER) AS coordY
                FROM read_parquet('{parquet_path}')
                {where_clause}
                ORDER BY defect_id
            """
        else:
            # 指定サイズ単位でbinningしたdefectをarrow形式で返す
            QUERY = f"""
                WITH ranked AS (
                    SELECT
                        defect_id,
                        mfov_no,
                        sfov_no,
                        stage_x,
                        stage_y,
                        ROW_NUMBER() OVER (
                            PARTITION BY
                                FLOOR(stage_x / {bin_x}),
                                FLOOR(stage_y / {bin_y})
                            ORDER BY abnormality DESC
                        ) AS rn
                    FROM read_parquet('{parquet_path}')
                    {where_clause}
                ),
                picked AS (
                    SELECT
                        defect_id,
                        mfov_no,
                        sfov_no,
                        stage_x,
                        stage_y
                    FROM ranked
                    WHERE rn = 1
                )
                SELECT
                    defect_id AS defectId,
                    mfov_no AS mfovno,
                    sfov_no AS sfovno,
                    CAST(FLOOR(stage_x) AS INTEGER) AS coordX,
                    CAST(FLOOR(stage_y) AS INTEGER) AS coordY
                FROM picked
                ORDER BY defect_id
            """
        start_time = perf_counter()
        result_arrow = duckdb_conn.execute(QUERY, where_params).arrow()

        # Arrow IPCストリーム(非圧縮)を返す
        stream = BytesIO()
        with pa.ipc.new_stream(stream, result_arrow.schema) as writer:
            row_count = 0
            for batch in result_arrow:
                writer.write_batch(batch)
                row_count += batch.num_rows
        stream.seek(0)

        elapsed_time = perf_counter() - start_time
        logger.info(
            f"Execute binning query in {elapsed_time:.2f} seconds. [{row_count}] (binSize={bin_x},{bin_y})"
        )

        return Response(
            content=stream.read(), media_type="application/vnd.apache.arrow.stream"
        )

    finally:
        duckdb_conn.close()
