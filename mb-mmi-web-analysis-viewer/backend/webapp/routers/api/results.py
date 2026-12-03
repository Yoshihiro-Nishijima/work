import os
import pathlib
import shutil
from collections.abc import Sequence
from contextlib import suppress
from datetime import datetime
from enum import StrEnum
from io import BytesIO
from logging import DEBUG
from os import PathLike
from subprocess import CompletedProcess
from time import perf_counter
from typing import Annotated, Literal, NotRequired, TypeAlias, TypedDict, cast

import anyio
import duckdb
import orjson
from anyio import create_task_group, run_process
from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Path,
    Query,
    Request,
    Response,
    status,
)
from fastapi.responses import FileResponse, JSONResponse, ORJSONResponse
from orjson import loads
from pydantic import BaseModel, ConfigDict, Field, ValidationError
from sqlalchemy import (
    ColumnElement,
    Connection,
    and_,
    func,
    or_,
    select,
    tuple_,
    update,
)
from sqlalchemy.exc import OperationalError, SQLAlchemyError
from sqlalchemy.sql.functions import sum as sum_

import mbmmi.result.re_execute as re_exec
import mbmmi.util.utils as utils
from mbmmi.db.query import (
    FilterItem,
    FilterModel,
    SearchModel,
    filter_ as apply_filter,
    generate_filter_comps,
    replace_field_values,
    searchAndCount,
)
from mbmmi.env import Settings
from mbmmi.model.list import ModelListsContext
from mbmmi.recipe import Common, Mode, merge
from mbmmi.recipe.mode import WildMode
from mbmmi.result import Result, ResultImage
from mbmmi.result.engine import Defect, EngineResult, list_defects
from mbmmi.result.image import MP, MSR, MFov, RawResult, SFovs
from mbmmi.result.image import Defect as Defect_
from mbmmi.result.image import Fov as Fov_
from mbmmi.result.path import ResultPath
from mbmmi.tool_data import zip_sfov_thumbnails as _zip_sfov_thumbnails
from webapp.dds import is_design_imported
from webapp.dependencies import (
    DataDBDep,
    DefectAbnormalityThresholdDep,
    DefectParquetPathDep,
    DeleteQueueServiceDep,
    ImagesDBDep,
    ResultPathDep,
    ResultRecordDep,
    SettingsDep,
    TOOLDataNameFromResultNameDep,
    TOOLDataPathFromResultNameDep,
    get_host_recipe,
)
from webapp.logging import logger

router = APIRouter()


ResultRecord = TypedDict(  # type: ignore[misc]
    "ResultRecord",
    {
        str(c.name): (
            c.type.python_type | None
            if c is Result.process_time.property.columns[0]
            else c.type.python_type
        )
        for c in Result.__mapper__.c
    },  # type: ignore
)
ResultPage = TypedDict("ResultPage", {"total": int, "results": list[ResultRecord]})
ResultJSONRecord = TypedDict(
    "ResultJSONRecord",
    {
        "toolData": str,
        "class": str,
        "defectCount": int,
        "defectDensity": float,
        "waferId": NotRequired[str | None],
    },
)


@router.post(
    "/search",
    response_model=ResultPage,
    summary="Search Results",
    response_description="検索結果のリストと総件数を返す",
)
async def search_results(
    model: SearchModel, conn: DataDBDep, dq: DeleteQueueServiceDep
):
    """リザルト一覧の検索

    **データソース**
        - `/run/mmi/data.db/Results`

    """
    total: int = 0
    results = []

    # 削除キューに追加した分を除外するために、削除キューに含まれるResultNameを取得
    ignore_result_names = await dq.get_result_names()
    # 検索フィルタに削除キューの除外条件を追加する
    # 既存のfilterがある場合はitemsに追加し、なければ新規に作成する
    if model.filter:
        new_filter = dict(model.filter)  # shallow copy
        items = new_filter.get("items") or []
        # ensure list
        items = list(items) if isinstance(items, list) else [items]
        items.append(
            {
                "field": "name",
                "operator": "isNotAnyOf",
                "value": list(ignore_result_names),
            }
        )
        new_filter["items"] = items
        if "logicOperator" not in new_filter:
            new_filter["logicOperator"] = "and"
    else:
        new_filter = {
            "items": [
                {
                    "field": "name",
                    "operator": "isNotAnyOf",
                    "value": list(ignore_result_names),
                }
            ],
            "logicOperator": "and",
        }

    search_stmt, count_stmt = searchAndCount(
        Result.__table__,
        SearchModel(
            filter=new_filter, start=model.start, limit=model.limit, sort=model.sort
        ),
    )

    results = [dict(row) for row in conn.execute(search_stmt).mappings()]
    total = conn.execute(count_stmt).scalar_one()

    return ORJSONResponse({"total": total, "results": results})


@router.get(
    "/{name}",
    response_model=ResultJSONRecord,
    summary="Get Result",
    response_description="指定したResultの基本情報を返す",
)
def get_record(record: ResultRecordDep):
    """sFOVSEM欠陥情報の取得

    **データソース**
        - `/run/mmi/data.db/Results`

    """
    response: ResultJSONRecord = {
        "toolData": record["toolData"],
        "class": record["class"],
        "defectCount": record["defectCount"],
        "defectDensity": record["defectDensity"],
    }
    if "waferId" in record:
        response["waferId"] = record["waferId"]
    return ORJSONResponse(response)


class DefectForMap(TypedDict):
    """Map表示用のDefect情報"""

    defectId: int
    defectClass: int | None
    mfovno: int
    sfovno: int
    coordX: int
    coordY: int


class DefectForMapByChip(TypedDict):
    """Map表示用のChip毎Defect情報"""

    indexX: int
    indexY: int
    defects: Sequence[DefectForMap]


# Defect範囲取得上限
DEFECTS_LIMIT = [
    0,
    100_000,
    50_000,
    50_000,
    50_000,
    50_000,
    10_000,
    5_000,
    2_000,
    1_000,
]


def sampling_defects(
    conn: Connection,
    chip_x: int,
    chip_y: int,
    min_coord_x: int,
    max_coord_x: int,
    min_coord_y: int,
    max_coord_y: int,
    filter_comps: ColumnElement[bool] | None,
    filter_mfov_comps: ColumnElement[bool] | None,
    rank: int,
    abnormality_threshold: int | None = None,
) -> list[DefectForMap]:
    """指定されたchipとエリア内のdefectをサンプリングして取得

    Args:
        conn: データベース接続
        chip_x: chip X座標
        chip_y: chip Y座標
        min_coord_x, max_coord_x: mFov X座標範囲
        min_coord_y, max_coord_y: mFov Y座標範囲
        filter_comps: Defectテーブルに対するフィルタ条件 (Noneの場合は条件なし)
        filter_mfov_comps: mFovテーブルに対するフィルタ条件 (Noneの場合は条件なし)
        rank: サンプリングランク (1-10)
        abnormality_threshold: abnormality閾値 (Noneの場合は適用しない)

    Returns:
        取得したdefectのリスト
    """
    defects_by_chip = []

    where_clauses: list[ColumnElement[bool]] = []

    # サブクエリでmfov_noリストを取得
    where_clauses.extend(
        [
            MFov.chip_x == chip_x,
            MFov.chip_y == chip_y,
            MFov.mfov_x.between(min_coord_x, max_coord_x),
            MFov.mfov_y.between(min_coord_y, max_coord_y),
        ]
    )
    if filter_mfov_comps is not None:
        where_clauses.append(filter_mfov_comps)
    mfov_subquery = select(MFov.mfov_no).where(*where_clauses).subquery()

    where_clauses.clear()
    where_clauses.append(Defect_.mfov_no.in_(select(mfov_subquery.c.mfov_no)))

    if abnormality_threshold is not None and abnormality_threshold > 0:
        where_clauses.append(Defect_.abnormality >= abnormality_threshold)

    if filter_comps is not None:
        where_clauses.append(filter_comps)

    defect_stmt = select(
        Defect_.defect_id,
        Defect_.defect_class,
        Defect_.mfov_no,
        Defect_.sfov_no,
        Defect_.coord_x,
        Defect_.coord_y,
    ).where(*where_clauses)

    if rank > 1:
        defect_stmt = defect_stmt.limit(DEFECTS_LIMIT[rank - 1])
    if rank > 8:
        defect_stmt = defect_stmt.order_by(func.random())

    for row in conn.execute(defect_stmt).fetchall():
        defects_by_chip.append(
            DefectForMap(
                defectId=row[0],
                defectClass=row[1],
                mfovno=row[2],
                sfovno=row[3],
                coordX=int(row[4]),
                coordY=int(row[5]),
            )
        )

    return defects_by_chip


@router.get(
    "/{name}/chipX={chip_x};chipY={chip_y};minCoordX={min_coord_x};maxCoordX={max_coord_x};"
    "minCoordY={min_coord_y};maxCoordY={max_coord_y}",
    response_model=Sequence[DefectForMapByChip],
    summary="Defects in Area",
    response_description="指定範囲内のDefectをChip単位で返す",
)
def get_defects_in_area(
    # nameは DIのimage.dbの取得に使用しているので削除しないこと
    name: str,
    chip_x: int,
    chip_y: int,
    min_coord_x: int,
    max_coord_x: int,
    min_coord_y: int,
    max_coord_y: int,
    rank: int = 1,
    filter: Annotated[str | None, Query()] = None,
    *,
    conn: ImagesDBDep,
    abnormality_threshold: DefectAbnormalityThresholdDep,
):
    """範囲指定Defect取得

    **データソース**
        - `~/mmi/data/Results/{name}/image.db/defects, mfovs`

    Args:
    ---
        name (str): 名称
        min_chip_x (int): 取得範囲最小chipX (idwが管理しているChip座標を指定)
        max_chip_x (int): 取得範囲最大chipX (idwが管理しているChip座標を指定)
        min_chip_y (int): 取得範囲最小chipY (idwが管理しているChip座標を指定)
        max_chip_y (int): 取得範囲最大chipY (idwが管理しているChip座標を指定)
        min_coord_x (float): 取得範囲最小X座標
                             (wafer左端を0, 右端をwaferSizeとした座標を指定)
        max_coord_x (float): 取得範囲最大X座標
                             (wafer左端を0, 右端をwaferSizeとした座標を指定)
        min_coord_y (float): 取得範囲最小Y座標
                             (wafer上端を0, 下端をwaferSizeとした座標を指定)
        max_coord_y (float): 取得範囲最大Y座標
                             (wafer上端を0, 下端をwaferSizeとした座標を指定)
        rank (int): 取得ランク(1-10. 大きいほど間引きして取得)
        filter (Annotated[str  |  None, Query, optional):
            フィルタ条件. Defaults to None.
        conn (ImagesDBDep): ImageDB接続
        tool_path (TOOLDataPathFromResultNameDep): ツールディレクトリのパス
        abnormality_threshold (int): 閾値

    Returns:
    ---
        DefectForMapByChip[]: Chip毎のDefectリスト
    """
    try:
        # rank指定を範囲内に調整
        clamped_rank = max(1, min(10, rank))

        # URLクエリから検索フィルタを作成する
        filter_items = []
        filter_mfovs = []
        filters = {}
        use_abnormality_filter = False
        if filter:
            filters = (
                replace_field_values(loads(filter), DEFECT_ITEM_REVERSE_MAPPING),
            )[0]
            for filter_obj in filters.get("items"):
                filter_item = FilterItem(**filter_obj)
                # mFov条件は別テーブルで使用するので別管理
                if filter_item.field == "mFOVno":
                    filter_mfovs.append(
                        FilterItem(
                            field="mfovNo",
                            operator=filter_item.operator,
                            value=filter_item.value,
                        )
                    )
                else:
                    if filter_item.field == "abnormality":
                        use_abnormality_filter = True
                    filter_items.append(filter_item)

        filter_comp_list = generate_filter_comps(Defect_.__table__, filter_items)
        filter_mfov_comp_list = generate_filter_comps(MFov.__table__, filter_mfovs)
        # 検索フィルタの OR/AND条件設定
        if filters.get("logicOperator") == "or":
            filter_comps = or_(*filter_comp_list) if filter_comp_list else None
            filter_mfov_comps = (
                or_(*filter_mfov_comp_list) if filter_mfov_comp_list else None
            )
        else:
            filter_comps = and_(*filter_comp_list) if filter_comp_list else None
            filter_mfov_comps = (
                and_(*filter_mfov_comp_list) if filter_mfov_comp_list else None
            )
        defects_by_chip = sampling_defects(
            conn,
            chip_x,
            chip_y,
            min_coord_x,
            max_coord_x,
            min_coord_y,
            max_coord_y,
            filter_comps,
            filter_mfov_comps,
            clamped_rank,
            None if use_abnormality_filter else abnormality_threshold,
        )

        return ORJSONResponse(
            [{"indexX": chip_x, "indexY": chip_y, "defects": defects_by_chip}]
        )
    except TimeoutError as te:
        print("TimeoutError", te)
        raise HTTPException(  # noqa: B904
            status_code=status.HTTP_504_GATEWAY_TIMEOUT, detail="Query Time Out."
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"{type(e)} {e!s}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)  # noqa: B904


def _fetch_defects_in_chips(
    conn: Connection,
    chip_positions: Sequence[tuple[int, int]],
) -> list[DefectForMapByChip]:
    if len(chip_positions) == 0:
        return []

    grouped_defects: dict[tuple[int, int], list[DefectForMap]] = {
        chip_position: [] for chip_position in chip_positions
    }

    ranked_defects = (
        select(
            Defect_.chip_x.label("chip_x"),
            Defect_.chip_y.label("chip_y"),
            Defect_.defect_id.label("defect_id"),
            Defect_.defect_class.label("defect_class"),
            Defect_.mfov_no.label("mfov_no"),
            Defect_.sfov_no.label("sfov_no"),
            Defect_.coord_x.label("coord_x"),
            Defect_.coord_y.label("coord_y"),
            func.row_number()
            .over(
                partition_by=(Defect_.chip_x, Defect_.chip_y, Defect_.mfov_no),
                order_by=(Defect_.abnormality.desc(), Defect_.defect_id.asc()),
            )
            .label("row_number"),
        )
        .where(tuple_(Defect_.chip_x, Defect_.chip_y).in_(chip_positions))
        .subquery()
    )
    defect_stmt = (
        select(
            ranked_defects.c.chip_x,
            ranked_defects.c.chip_y,
            ranked_defects.c.defect_id,
            ranked_defects.c.defect_class,
            ranked_defects.c.mfov_no,
            ranked_defects.c.sfov_no,
            ranked_defects.c.coord_x,
            ranked_defects.c.coord_y,
        )
        .where(ranked_defects.c.row_number == 1)
        .order_by(
            ranked_defects.c.chip_x,
            ranked_defects.c.chip_y,
            ranked_defects.c.mfov_no,
        )
    )

    for row in conn.execute(defect_stmt):
        chip_position = (row[0], row[1])
        grouped_defects[chip_position].append(
            DefectForMap(
                defectId=row[2],
                defectClass=row[3],
                mfovno=row[4],
                sfovno=row[5],
                coordX=int(row[6]),
                coordY=int(row[7]),
            )
        )

    return [
        {
            "indexX": chip_x,
            "indexY": chip_y,
            "defects": grouped_defects[(chip_x, chip_y)],
        }
        for chip_x, chip_y in chip_positions
    ]


# 指定サイズ単位でbinningしたdefectを返すAPI
@router.get(
    "/{name}/binning-defects",
    response_model=Sequence[DefectForMapByChip],
    summary="Binning Defects",
)

def get_binning_defects(
    # nameは DIのimage.dbの取得に使用しているので削除しないこと
    name: str,
    chips: Annotated[list[str], Query(alias="chips")],
    bin_size: Annotated[int, Query(alias="binSize")] = 10_000,
    filter_: Annotated[str | None, Query(alias="filter")] = None,
    *,
    parquet_path: DefectParquetPathDep,
):
    """binning Defect取得

    **データソース**
        - `~/mmi/data/Results/{name}/defects.parquet`

    Args:
    ---
        name (str): 名称
        chip_x (int): chipX座標
        chip_y (int): chipY座標
        bin_size (int): binningするサイズ (例: 10を指定すると、座標(0-9, 0-9)を1つのbinとみなす)

    Returns:
    ---
        DefectForMapByChip[]: Chip毎のDefectリスト
    """
    start_time = perf_counter()
    filtered_df = duckdb.read_parquet(parquet_path)

    bin_size = bin_size * 10

    # TODO: filterの内容をDuckDB用に加工が必要. とりあえず現時点では chips の分だけ追加する
    # filter__ = loads(filter_) if filter_ else None
    # for expr in generate_filter_comps(Defect_.table, filter__ or []):
    #     filtered_df = filtered_df.filter(expr)

    # Chip座標のリストをDuckDBのIN句に変換してフィルタリング
    if len(chips) > 0:
        chip_filter: str = "(chipX,chipY) IN ["
        for chip in chips:
            try:
                chip_x_str, chip_y_str = chip.split(",", maxsplit=1)
                chip_filter += f"({chip_x_str}, {chip_y_str}), "
            except ValueError as exc:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=f"Invalid chip format: {chip}",
                ) from exc
        chip_filter = chip_filter[:-2] + "]"  # 最後の ", " を削除して閉じる
        logger.info(f"Chip filter for DuckDB: {chip_filter}")
        filtered_df = filtered_df.filter(chip_filter)
    elapsed_time = perf_counter() - start_time

    logger.info(
        f"Read defects.parquet and filtered with DuckDB in {elapsed_time:.2f} seconds. chips={chips}, binSize={bin_size}"
    )

    BINNING_QUERY = f"""
    SELECT
        defectId,
        defectClass,
        mFOVno AS mfovNo,
        sFOVno AS sfovNo,
        chipX,
        chipY,
        FLOOR(coordX) AS coordX,
        FLOOR(coordY) AS coordY
    FROM (
        SELECT
            *,
            ROW_NUMBER() OVER (
                PARTITION BY
                    FLOOR(coordX / {bin_size}),
                    FLOOR(coordY / {bin_size})
                ORDER BY abnormality DESC
            ) AS rn
        FROM filtered_df
    )
    WHERE rn = 1
    ORDER BY defectId

    """

    start_time = perf_counter()
    result_df = duckdb.sql(BINNING_QUERY).pl()
    elapsed_time = perf_counter() - start_time
    logger.info(
        f"Execute binning query in {elapsed_time:.2f} seconds. (chips={chips}, binSize={bin_size})"
    )

    # chipX, chipYごとにDefectをグループ化して返す
    start_time = perf_counter()
    grouped_defects: dict[tuple[int, int], list[DefectForMap]] = {}
    for row in result_df.iter_rows(named=True):
        chip_position = (row["chipX"], row["chipY"])
        if chip_position not in grouped_defects:
            grouped_defects[chip_position] = []
        grouped_defects[chip_position].append(
            DefectForMap(
                defectId=row["defectId"],
                defectClass=row["defectClass"],
                mfovno=row["mfovNo"],
                sfovno=row["sfovNo"],
                coordX=int(row["coordX"]),
                coordY=int(row["coordY"]),
            )
        )
    elapsed_time = perf_counter() - start_time
    logger.info(f"Group defects by chip in {elapsed_time:.2f} seconds.")

    return ORJSONResponse(
        [
            {
                "indexX": chip_x,
                "indexY": chip_y,
                "defects": grouped_defects.get((chip_x, chip_y), []),
            }
            for chip_x, chip_y in grouped_defects.keys()
        ]
    )


@router.get(
    "/{name}/chip-defects",
    response_model=Sequence[DefectForMapByChip],
    summary="Search Defects in Chips",
)
def get_defects_in_chip(
    # nameは DIのimage.dbの取得に使用しているので削除しないこと
    name: str,
    chips: Annotated[list[str], Query()],
    conn: ImagesDBDep,
):
    """複数Chip内Defect取得

    Args:
    ---
        name (str): Result名
        chips (list[str]): chip座標のリスト("chipX,chipY")
        conn (ImagesDBDep): name に該当する ImageDB接続

    **データソース**
        - `~/mmi/data/Results/{name}/image.db/defects`

    """

    chip_positions: list[tuple[int, int]] = []
    for chip in chips:
        try:
            chip_x_str, chip_y_str = chip.split(",", maxsplit=1)
            chip_positions.append((int(chip_x_str), int(chip_y_str)))
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Invalid chip format: {chip}",
            ) from exc

    start_time = perf_counter()
    result = _fetch_defects_in_chips(conn, chip_positions)
    elapsed_time = perf_counter() - start_time
    print(
        "### get_defects_in_chip execute time: "
        f"{elapsed_time:.4f}s (chips={len(chip_positions)})"
    )

    return ORJSONResponse(result)


ResultImageRecord = TypedDict(  # type: ignore[misc]
    "ResultImageRecord",
    {
        str(c.name): int | None  # type: ignore
        if c.name == "defectNum"
        else c.type.python_type
        for c in ResultImage.__mapper__.c
    },
)
ResultImagePage = TypedDict(
    "ResultImagePage", {"total": int, "fovs": list[ResultImageRecord]}
)


class Chip(TypedDict):
    indexX: int
    indexY: int
    defectNum: int | None


@router.get(
    "/{name}/chips",
    summary="List Chips",
    response_model=Sequence[Chip],
    response_description="Chip毎の欠陥数を返す",
)
def get_chips(conn: ImagesDBDep):
    """Chip毎の欠陥数取得

    **データソース**
        - `~/mmi/data/Results/{name}/image.db/msrs, mfovs, results`

    """

    # # 動作確認用に、ダミーデータを返す
    # return ORJSONResponse(
    #    [
    #         {"indexX": 0, "indexY": 2, "defectNum": 10},
    #         {"indexX": 1, "indexY": 3, "defectNum": 20},
    #         {"indexX": 5, "indexY": 2, "defectNum": 30},
    #         {"indexX": 1, "indexY": 1, "defectNum": 40},
    #     ]
    # )

    return ORJSONResponse(
        [
            dict(row)
            for row in conn.execute(
                select(
                    MSR.chip_x.label("indexX"),
                    MSR.chip_y.label("indexY"),
                    sum_(RawResult.num_defects).label("defectNum"),
                )
                .join(MFov, MFov.seq_no == MSR.seq_no)
                .join(RawResult, MFov.mfov_no == RawResult.mfov_no)
                .group_by(MSR.chip_x, MSR.chip_y)
            ).mappings()
        ]
    )


class ChipDefectCount(BaseModel):
    chipX: int
    chipY: int
    count: int


@router.get(
    "/{name}/chip-defect-counts",
    response_model=Sequence[ChipDefectCount],
    summary="Count Defects by Chip",
    response_description="ResultデータがあるChip毎の欠陥数を返す",
)
def get_chip_defect_counts(conn: ImagesDBDep):
    result_chips = (
        select(
            MSR.chip_x.label("chip_x"),
            MSR.chip_y.label("chip_y"),
        )
        .join(MFov, MFov.seq_no == MSR.seq_no)
        .join(RawResult, RawResult.mfov_no == MFov.mfov_no)
        .distinct()
        .subquery()
    )
    defect_counts = (
        select(
            Defect_.chip_x.label("chip_x"),
            Defect_.chip_y.label("chip_y"),
            func.count(Defect_.defect_id).label("count"),
        )
        .group_by(Defect_.chip_x, Defect_.chip_y)
        .subquery()
    )
    stmt = (
        select(
            result_chips.c.chip_x.label("chipX"),
            result_chips.c.chip_y.label("chipY"),
            func.coalesce(defect_counts.c.count, 0).label("count"),
        )
        .select_from(
            result_chips.outerjoin(
                defect_counts,
                and_(
                    defect_counts.c.chip_x == result_chips.c.chip_x,
                    defect_counts.c.chip_y == result_chips.c.chip_y,
                ),
            )
        )
        .order_by(result_chips.c.chip_x, result_chips.c.chip_y)
    )
    return ORJSONResponse([dict(row) for row in conn.execute(stmt).mappings()])


class DefectsInMFov(TypedDict):
    mfovNo: int
    areaNo: int
    mfovX: int
    mfovY: int
    defectNum: int | None


@router.get(
    "/{name}/mfovs/chipx={chip_x};chipy={chip_y}",
    response_model=Sequence[DefectsInMFov],
    summary="List mFOVs",
    response_description="Chip内のmFOV一覧と欠陥数を返す",
)
def get_mfovs(chip_x: int, chip_y: int, conn: ImagesDBDep):
    """Chip内のmFov一覧取得

    **データソース**
        - `~/mmi/data/Results/{name}/image.db/mfovs, msrs, results`

    """

    def query(mfov_x, mfov_y):
        return (
            select(
                MFov.mfov_no,
                mfov_x,
                mfov_y,
                MSR.area_no,
                sum_(RawResult.num_defects).label("defectNum"),
            )
            .join(MSR, MFov.seq_no == MSR.seq_no)
            .join(RawResult, MFov.mfov_no == RawResult.mfov_no)
            .where(MSR.chip_x == chip_x, MSR.chip_y == chip_y)
            .group_by(MFov.mfov_no)
        )

    try:
        results = conn.execute(
            query(
                (MFov.mfov_x - MFov.image_shift_x).label("mfovX"),
                (MFov.mfov_y - MFov.image_shift_y).label("mfovY"),
            )
        ).mappings()
    except OperationalError as exc:
        if "no such column: mfovs.imageShiftX" not in str(exc):
            raise
        results = conn.execute(query(MFov.mfov_x, MFov.mfov_y)).mappings()
    mfovs = [dict(row) for row in results]
    return ORJSONResponse(mfovs)


class Size(TypedDict):
    width: int
    height: int


class MapInfo(TypedDict):
    thumbnailSize: Size


@router.get(
    "/{name}/fovs",
    response_model=ResultImagePage,
    summary="Search FOVs",
    response_description="FOV情報一覧と合計件数",
)
def get_fovs(
    limit: int = 10000,
    start: int = 0,
    sort: str | None = None,
    filter_: Annotated[str | None, Query(alias="filter")] = None,
    *,
    conn: ImagesDBDep,
):
    """Fov一覧取得

    **データソース**
        - `~/mmi/data/Results/{name}/image.db/images`

    """
    sort_ = loads(sort) if sort else None
    filter__ = loads(filter_) if filter_ else None
    model = SearchModel(start=start, limit=limit, sort=sort_, filter=filter__)

    fovs = []

    s_time = None
    if logger.isEnabledFor(DEBUG):
        s_time = perf_counter()

    search_stmt, count_stmt = searchAndCount(ResultImage.__table__, model)
    fovs = [dict(row) for row in conn.execute(search_stmt).mappings()]
    if logger.isEnabledFor(DEBUG):
        logger.debug("search executed in %.3f [msec]", (perf_counter() - s_time) * 1000)

    if logger.isEnabledFor(DEBUG):
        s_time = perf_counter()
    total = conn.execute(count_stmt).scalar_one()
    if logger.isEnabledFor(DEBUG):
        logger.debug("count executed in %.3f [msec]", (perf_counter() - s_time) * 1000)

    return ORJSONResponse({"total": total, "fovs": fovs})


class Fov(TypedDict):
    imageNo: int
    mfovNo: int
    sfovNo: int
    seqNo: int
    areaNo: int
    chipX: int
    chipY: int
    sfovX: int
    sfovY: int
    pixelSize: float
    scanMode: str
    frame: int


@router.get(
    "/{name}/fovs/{mfov_no}/{sfov_no}",
    response_model=Fov,
    summary="Get FOV",
    response_description="指定したsFOVの付帯情報を返す",
)
def get_fov(
    mfov_no: int,
    sfov_no: int,
    conn: ImagesDBDep,
    tool_path: TOOLDataPathFromResultNameDep,
):
    """sFOV付帯情報取得

    **データソース**
        - `~/mmi/data/Results/{name}/image.db/fovs`

    """

    def query(sfov_x, sfov_y):
        return select(
            Fov_.image_no,
            Fov_.mfov_no,
            Fov_.sfov_no,
            Fov_.seq_no,
            Fov_.area_no,
            Fov_.chip_x,
            Fov_.chip_y,
            sfov_x,
            sfov_y,
        ).where(Fov_.mfov_no == mfov_no, Fov_.sfov_no == sfov_no)

    try:
        result = conn.execute(
            query(
                (Fov_.sfov_x - Fov_.image_shift_x).label("sfovX"),
                (Fov_.sfov_y - Fov_.image_shift_y).label("sfovY"),
            )
        )
    except OperationalError as exc:
        if "no such column: fovs.imageShiftX" not in str(exc):
            raise
        result = conn.execute(query(Fov_.sfov_x, Fov_.sfov_y))

    fov = dict(result.mappings().one())
    iaip = get_host_recipe(tool_path).iaips[fov["areaNo"]]

    fov["pixelSize"] = iaip.nm_per_pixel
    fov["scanMode"] = iaip.scan_mode
    fov["frame"] = iaip.frame

    return ORJSONResponse(fov)


@router.get(
    "/{name}/{mfov_no}-thumbnail/",
    summary="Download sFOV Thumbnails",
    response_description="mFOV配下のsFOVサムネイル群をZIPで返す",
)
async def zip_sfov_thumbnails(
    mfov_no: Annotated[int, Path(gt=0)],
    tool_data_name: TOOLDataNameFromResultNameDep,
    settings: SettingsDep,
):
    """sFovサムネイルZIP化

    **データソース**
        - `~/mmi/data/Tool/{tool_data_name}/...`

    """
    with BytesIO() as file:
        await _zip_sfov_thumbnails(
            file, settings.tool_data_path(tool_data_name), mfov_no
        )

        return Response(file.getvalue(), media_type="application/zip")


class Defects(TypedDict):
    total: int
    defects: Sequence[Defect]


async def load_defects(
    defect_path: str | PathLike[str], common_path: str | PathLike[str]
) -> Defects:
    common = Common.model_validate_json(await anyio.Path(common_path).read_bytes())

    if not common.has_defect_inspection:
        return {"total": 0, "defects": []}

    result = loads(await anyio.Path(defect_path).read_bytes())

    defects = list_defects(result, common)

    return {"total": len(defects), "defects": defects}


class NumDefects(TypedDict):
    column: Literal["Defects"]
    data: int


class Density(TypedDict):
    column: Literal["Density"]
    data: str


DefectSummary: TypeAlias = tuple[NumDefects, Density]


async def load_defect_summary(
    defect_path: str | PathLike[str], record_path: str | PathLike[str]
) -> DefectSummary:
    num_defects = 0
    density = 0.0

    async def load_result():
        nonlocal num_defects

        if adr := cast(
            EngineResult,
            loads(await anyio.Path(defect_path).read_bytes()),
        ).get("adr"):
            num_defects = adr["defectNum"]

    async def load_record():
        nonlocal density

        density = cast(
            ResultJSONRecord,
            loads(await anyio.Path(record_path).read_bytes()),
        )["defectDensity"]

    async with create_task_group() as tg:
        tg.start_soon(load_result)
        tg.start_soon(load_record)

    return (
        {"column": "Defects", "data": num_defects},
        {"column": "Density", "data": f"{density} / mm²"},
    )


@router.get(
    "/{name}/fovs/{mfov_no}/{sfov_no}/summary",
    response_model=DefectSummary,
    summary="Get Defect Summary",
    response_description="指定したFOVの欠陥数と密度を返す",
)
async def get_summary(mfov_no: int, sfov_no: int, result_path: ResultPathDep):
    """Defectサマリー取得

    データソース:
    ---
        ~/mmi/data/Results/{name}/{mfov_no}/{sfov_no}.json
        ~/mmi/data/Results/{name}/record.json

    """
    return ORJSONResponse(
        await load_defect_summary(
            result_path.defect(mfov_no, sfov_no), result_path.record()
        )
    )


class Area(TypedDict):
    areaNo: int
    fovWidth: float
    fovHeight: float
    imageMfovCount: int | None


@router.get(
    "/{name}/areas",
    response_model=Sequence[Area],
    summary="List Areas",
    response_description="エリア一覧とFOVの寸法を返す",
)
async def read_areas(conn: ImagesDBDep):
    """Area情報一覧の取得

    **データソース**
        - `~/mmi/data/Results/{name}/image.db/mps`

    """
    areas = [
        dict(row)
        for row in conn.execute(
            select(MP.area_no, MP.fov_width, MP.fov_height)
        ).mappings()
    ]
    area_numbers = {area["areaNo"] for area in areas}

    try:
        image_mfov_counts = {
            row["areaNo"]: row["imageMfovCount"]
            for row in conn.execute(
                select(
                    ResultImage.area_no.label("areaNo"),
                    func.count(func.distinct(ResultImage.mfov_no)).label(
                        "imageMfovCount"
                    ),
                ).group_by(ResultImage.area_no)
            ).mappings()
        }
        has_area_mismatch = not image_mfov_counts.keys() <= area_numbers
    except SQLAlchemyError:
        image_mfov_counts = {}
        has_area_mismatch = True

    for area in areas:
        area["imageMfovCount"] = (
            None if has_area_mismatch else image_mfov_counts.get(area["areaNo"], 0)
        )

    return ORJSONResponse(areas)


@router.get(
    "/{name}/recipe/common",
    response_model=Common,
    summary="Read Common Recipe",
    response_description="Resultの共通パラメータを返す",
)
async def read_common_recipe(result_path: ResultPathDep):
    """共通パラメータ取得

    **データソース**
        - `~/mmi/data/Results/{name}/recipe/mmi_common_param.json`

    """
    common_path = result_path.recipe().common()
    if not await anyio.Path(common_path).exists():
        return Response("", status.HTTP_404_NOT_FOUND)
    return FileResponse(common_path, media_type="application/json")


@router.get(
    "/{name}/recipe/modes/{area_no}",
    response_model=Mode,
    summary="Read Mode Recipe",
    response_description="指定したエリアのモード別パラメータを返す",
)
async def read_mode_recipe(area_no: int, result_path: ResultPathDep):
    """モード別パラメータ取得

    **データソース**
        - `~/mmi/data/Results/{name}/recipe/MMIP{areaNo}/mmi_mode_param.json`

    """
    return FileResponse(
        result_path.recipe().mode(area_no), media_type="application/json"
    )


class ReExecuteMode(BaseModel):
    model_config = ConfigDict(frozen=True)

    no: int = Field(..., description="エリアNo.")
    mode: WildMode = Field(..., description="modeのレシピ")


class ReExecuteRecipe(BaseModel):
    model_config = ConfigDict(frozen=True)

    common: Common = Field(..., description="共通レシピ")
    modes: list[ReExecuteMode] = Field(..., description="modeレシピのリスト")


@router.post(
    "/{name}/re-execute",
    summary="Re-execute",
    response_description="Resultに対して再検査を実行する",
    responses={
        200: {"description": "re-execute成功"},
        400: {
            "description": 'POSTパラメータのjob_typeが"D2D かつ "'
            'Tool/{tool_data_name}/record.jsonの"d2dAvailable"がFalse である'
        },
        422: {"description": "バリデーションに失敗"},
        409: {"description": "排他ロック中"},
        500: {
            "description": "サーバが処理に失敗した(ディレクトリの作成に失敗、"
            "マージに失敗、再検査に失敗等など)"
        },
    },
)
async def re_execute(
    recipe: ReExecuteRecipe,
    tool_data_name: TOOLDataNameFromResultNameDep,
    request: Request,
    settings: SettingsDep,
    original_result_path: ResultPathDep,
    name: str = Path(..., description="result名"),
):
    """検査再実行

    データソース:
    ---
        /run/mmi/data.db`
        ~/mmi/data/Tool/{tool_data_name}/record.json
        ~/mmi/data/Results/{name}/area_list.json
        ~/mmi/data/Results/{name}/recipe/mmi_common_param.json
        ~/mmi/data/Results/{name}/recipe/MMIP{areaNo}/mmi_mode_param.json
    """
    if recipe.common.job_type == "D2D":
        d2d_available = loads(
            await anyio.Path(
                settings.tool_data_path(tool_data_name).record()
            ).read_bytes()
        ).get("d2dAvailable")
        if not d2d_available:
            return Response(
                "No reference images",
                status.HTTP_400_BAD_REQUEST,
                media_type="text/plain",
            )

    body = await request.body()

    try:
        _, new_result_dir = utils.make_datetime_directory(
            pathlib.Path(settings.result_dir),
            datetime.now(),
            f"%Y%m%d_%H%M%S_{tool_data_name}",
        )
        new_result_path = ResultPath(new_result_dir)
        await re_exec.make_mode_dirs(original_result_path, new_result_path)
    except Exception:
        logger.exception("Making directory failed.")
        return Response(
            "Merging recipe failed",
            status.HTTP_500_INTERNAL_SERVER_ERROR,
            media_type="text/plain",
        )

    # modelリスト遅延取得
    model_lists = ModelListsContext(
        d2db=request.state.d2db_model_list,
        d2d=request.state.d2d_model_list,
        adc=request.state.adc_model_list,
    )

    try:
        await merge.merge(
            os.fspath(original_result_path),
            new_result_dir,
            settings,
            body,
            model_lists,
            is_design_imported=is_design_imported,
        )
    except ValidationError as e:
        logger.exception(f"merge validation error. {e.errors()}")

        try:
            await anyio.to_thread.run_sync(shutil.rmtree, new_result_dir)
        except Exception:
            logger.exception(f"Removing directory failed. [{new_result_dir}]")

        return JSONResponse(
            content=orjson.loads(
                e.json(
                    include_context=False,
                    include_url=False,
                    include_input=False,
                )
            ),
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        )
    except Exception:
        logger.exception("merge error")

        try:
            await anyio.to_thread.run_sync(shutil.rmtree, new_result_dir)
        except Exception:
            logger.exception(f"Removing directory failed. [{new_result_dir}]")

        return Response(
            "Merging recipe failed",
            status.HTTP_500_INTERNAL_SERVER_ERROR,
            media_type="text/plain",
        )

    process = await re_exec.re_execute(
        tool_data_name,
        os.path.basename(original_result_path),
        os.path.basename(new_result_dir),
        settings,
    )

    if process.returncode != 0:
        logger.error(f"re-execute {name}: [{process}]")
        if process.returncode == 3:
            # 共有ロック失敗
            logger.warning(f"Share Lock failed: {tool_data_name}")
            return ORJSONResponse(
                {"error": "Data is in use. \r\nPlease try again later."},
                status_code=status.HTTP_409_CONFLICT,
            )

        try:
            await anyio.to_thread.run_sync(shutil.rmtree, new_result_dir)
        except Exception:
            logger.exception(f"Removing directory failed. [{new_result_dir}]")

        return Response(
            "Re-Execution failed",
            status.HTTP_500_INTERNAL_SERVER_ERROR,
            media_type="text/plain",
        )


@router.get(
    "/{name}/sfovs",
    response_model=Fov,
    summary="List sFOVs",
    response_description="sFOV番号と座標を返す",
)
def get_sfovs(conn: ImagesDBDep):
    """sFov座標情報取得

    **データソース**
        - `~/mmi/data/Results/{name}/image.db/sfovs`

    """
    return ORJSONResponse(
        [
            dict(row)
            for row in conn.execute(select(SFovs.sfov_no, SFovs.x, SFovs.y)).mappings()
        ]
    )


# Defectの表示用列名変換用Map定義
# K:DB列名 V:表示用列名
DEFECT_ITEM_MAPPING = {
    "sizeX": "width",
    "sizeY": "height",
}

# DefectのDB用列名変換用Map定義
# K:表示用列名 V:DB列名
DEFECT_ITEM_REVERSE_MAPPING = {v: k for k, v in DEFECT_ITEM_MAPPING.items()}


class DefectClassCount(BaseModel):
    defectClass: int
    count: int


@router.get(
    "/{name}/defect-class-counts",
    response_model=list[DefectClassCount],
    summary="Count Defects by Class",
    response_description="defectClassごとの欠陥数を返す",
)
def get_defect_class_counts(
    name: str,
    chip_x: Annotated[int, Query(alias="chipX")],
    chip_y: Annotated[int, Query(alias="chipY")],
    mfov_no: Annotated[int | None, Query(alias="mFOVno")] = None,
    sfov_no: Annotated[int | None, Query(alias="sFOVno")] = None,
    filter_: Annotated[str | None, Query(alias="filter")] = None,
    *,
    conn: ImagesDBDep,
):
    if sfov_no is not None and mfov_no is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="mFOVno is required when sFOVno is specified",
        )

    stmt = select(
        Defect_.defect_class.label("defectClass"),
        func.count().label("count"),
    )
    if filter_:
        filter_model = FilterModel.model_validate(
            replace_field_values(loads(filter_), DEFECT_ITEM_REVERSE_MAPPING)
        )
        stmt = apply_filter(stmt, Defect_.__table__, filter_model)

    stmt = stmt.where(
        Defect_.chip_x == chip_x,
        Defect_.chip_y == chip_y,
    )
    if mfov_no is not None:
        stmt = stmt.where(Defect_.mfov_no == mfov_no)
    if sfov_no is not None:
        stmt = stmt.where(Defect_.sfov_no == sfov_no)

    stmt = stmt.group_by(Defect_.defect_class).order_by(Defect_.defect_class)
    return ORJSONResponse([dict(row) for row in conn.execute(stmt).mappings()])


@router.get(
    "/{name}/defects",
    response_model=Sequence[Defect_],
    summary="Search Defects",
    response_description="欠陥情報一覧と合計件数を返す",
)
def get_defects_info(
    name: str,
    limit: int = 10000,
    start: int = 0,
    sort: str | None = None,
    filter_: Annotated[str | None, Query(alias="filter")] = None,
    *,
    conn: ImagesDBDep,
):
    """Defect情報の検索

    **データソース**
        - `~/mmi/data/Results/{name}/image.db/defects`

    """
    sort_ = loads(sort) if sort else None
    filter__ = loads(filter_) if filter_ else None
    model = SearchModel(
        start=start,
        limit=limit,
        sort=replace_field_values(sort_, DEFECT_ITEM_REVERSE_MAPPING),
        filter=replace_field_values(filter__, DEFECT_ITEM_REVERSE_MAPPING),
    )

    defects = []

    s_time = None
    if logger.isEnabledFor(DEBUG):
        s_time = perf_counter()
    search_stmt, count_stmt = searchAndCount(Defect_.__table__, model)
    rows = conn.execute(search_stmt)
    if logger.isEnabledFor(DEBUG):
        logger.debug("search executed in %.3f [msec]", (perf_counter() - s_time) * 1000)
    for row in rows.mappings():
        defect = {DEFECT_ITEM_MAPPING.get(k, k): v for k, v in row.items()}
        with suppress(KeyError):
            defect["src"] = (
                f"/results/{name}/{defect['mFOVno']}/"
                f"{defect['sFOVno']}-{defect['defectNo']}-defect.png"
            )
        defects.append(defect)
    if logger.isEnabledFor(DEBUG):
        s_time = perf_counter()
    total = conn.execute(count_stmt).scalar_one()
    if logger.isEnabledFor(DEBUG):
        logger.debug("count executed in %.3f [msec]", (perf_counter() - s_time) * 1000)
    return ORJSONResponse({"total": total, "defects": defects})


async def re_upload(
    name: str, idx: int, settings: SettingsDep
) -> CompletedProcess[bytes]:
    return await run_process(
        [settings.reupload_bin, name, "index", str(idx)],
        check=False,
    )


@router.post(
    "/{name}/re-upload/{idx}",
    summary="Re-upload",
    response_description="再アップロードコマンドの結果を返す",
)
async def re_upload_api(
    name: str,
    idx: int,
    process: Annotated[CompletedProcess[bytes], Depends(re_upload)],
):
    """再アップロード実行

    **データソース**
        - `settings.reupload_bin`

    """
    if process.returncode != 0:
        logger.error(f"re-upload {name} {idx}: {process}")
        return Response(
            process.stdout.decode().rstrip(),
            status.HTTP_500_INTERNAL_SERVER_ERROR,
            media_type="text/plain",
        )

    return Response(
        process.stdout.decode().rstrip(), status.HTTP_200_OK, media_type="text/plain"
    )


class RefType(StrEnum):
    ref1 = "ref1"
    ref2 = "ref2"


@router.get(
    "/{name}/{mfov_no}/{sfov_no}/{ref_type}/offset",
    summary="Get Reference Offset",
    response_description="指定したFOVの参照画像オフセットを返す",
)
async def get_reference_offset(
    mfov_no: int,
    sfov_no: int,
    ref_type: RefType,
    result_path: ResultPathDep,
):
    """参照画像オフセット取得

    **データソース**
        - `~/mmi/data/Results/{name}/defect/{mfov_no}/{sfov_no}.json`

    """
    adr = cast(
        EngineResult,
        loads(await anyio.Path(result_path.defect(mfov_no, sfov_no)).read_bytes()),
    ).get("adr")

    offset = (0, 0)

    if adr:
        match ref_type:
            case "ref1":
                offset = adr.get("shift", offset)
            case "ref2":
                offset = adr.get("shift2", offset)

    return ORJSONResponse(dict(zip(("x", "y"), offset)))


@router.post(
    "/{name}/lock",
    summary="Lock Result",
    response_description="Resultをロックする",
    responses={
        200: {"description": "ロック成功(ロック中含む)"},
        401: {"description": "セッション不正"},
        404: {"description": "対象Resultなし"},
    },
)
async def lock(
    name: str,
    conn: DataDBDep,
    settings: SettingsDep,
):
    """Resultロック

    データソース:
    ---
        /run/mmi/data.db/Results
        ~/mmi/data/Results/{name}/delete.lock

    Args:
    ---
        name (str): Result名
        conn (Connection): data.db接続DI
        settings (Settings): 設定情報DI
    """
    return await _update_result_lock(name, conn, settings)


@router.delete(
    "/{name}/lock",
    summary="Unlock Result",
    response_description="Resultをアンロックする",
    responses={
        200: {"description": "アンロック成功(アンロック中含む)"},
        401: {"description": "セッション不正"},
        404: {"description": "対象Resultなし"},
    },
)
async def unlock(name: str, conn: DataDBDep, settings: SettingsDep):
    """Resultアンロック

    データソース:
    ---
        /run/mmi/data.db/Results
        ~/mmi/data/Results/{name}/delete.lock

    Args:
    ---
        name (str): Result名
        conn (Connection): data.db接続DI
        settings (Settings): 設定情報DI
    """
    return await _update_result_lock(name, conn, settings, False)


async def _update_result_lock(
    result_name: str, conn: Connection, settings: Settings, lock: bool = True
) -> ORJSONResponse:
    """Resultロック状態更新
    - Resultテーブルのis_locked更新
    - ロックファイルの作成/削除

    Args:
    ---
        result_name (str): Result名
        conn (Connection): data.db接続DI
        settings (Settings): 設定情報
        lock (bool, optional): ロックするか否か. Defaults to True.

    Returns:
        ORJSONResponse: 更新結果. (200, 404, 500)
    """
    current_is_locked = conn.execute(
        select(Result.is_locked).where(Result.name == result_name)
    ).scalar_one_or_none()
    if current_is_locked is None:
        # 該当 Result 無し
        return ORJSONResponse(
            {"error": f"Results '{result_name}' not found"},
            status_code=status.HTTP_404_NOT_FOUND,
        )

    # Lock状態が変わらないなら何もしない
    if (lock and current_is_locked == 1) or (not lock and current_is_locked == 0):
        return Response()

    lock_file_action: str | None = None
    try:
        # Resultテーブルのis_locked更新
        conn.execute(
            update(Result)
            .where(Result.name == result_name)
            .values(is_locked=1 if lock else 0)
        )

        # ロックファイルの作成/削除
        lock_file_path = settings.result_path(result_name).lock_file()
        if lock:
            # ロックファイル作成
            await anyio.Path(lock_file_path).touch()
            lock_file_action = "created"
        elif not lock:
            # ロックファイル削除
            await anyio.Path(lock_file_path).unlink(missing_ok=True)
            lock_file_action = "deleted"

        conn.commit()
        return Response()
    except (SQLAlchemyError, OSError, ValueError) as e:
        conn.rollback()
        if lock_file_action == "created":
            try:
                await anyio.Path(lock_file_path).unlink(missing_ok=True)
            except Exception as revert_error:
                logger.warning(f"Failed to revert lock file: {revert_error!s}")
        elif lock_file_action == "deleted":
            try:
                await anyio.Path(lock_file_path).touch()
            except Exception as revert_error:
                logger.warning(f"Failed to restore lock file: {revert_error!s}")
        logger.exception(f"{type(e)} {e!s}")
        return ORJSONResponse(
            {"error": f"Failed to lock result '{result_name}': {e!s}"},
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )
