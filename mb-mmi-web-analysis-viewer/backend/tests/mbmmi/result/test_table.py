from pathlib import Path

import pytest
from sqlalchemy import Connection, create_engine, inspect, select, text
from sqlalchemy.orm import Session

from mbmmi.db import create_engine_readonly, create_engine_readwrite
from mbmmi.db.query import (
    FilterItem,
    FilterModel,
    PaginationModel,
    SearchModel,
    SortItem,
    filter_,
    paginate,
    search,
    searchAndCount,
    sort_,
)
from mbmmi.recipe import JobType
from mbmmi.result.table import Result, init_data_db
from mbmmi.tool_data.table import TOOLData
from tests.dbutils import create_results


def test_result_schema():
    schema = [(str(c.name), c.type.python_type) for c in Result.__mapper__.c]

    assert schema == [
        ("name", str),
        ("toolData", str),
        ("status", int),
        ("executionDate", int),
        ("reExecuted", int),
        ("class", str),
        ("idw", str),
        ("idp", str),
        ("recipe", str),
        ("port", str),
        ("slotNo", int),
        ("lotID", str),
        ("processID", str),
        ("jobType", str),
        ("operator", str),
        ("imageNum", int),
        ("hasDesign", int),
        ("diskSize", int),
        ("isLocked", int),
        ("comment", str),
        ("processTime", int),
        ("error", str),
    ]


@pytest.fixture(scope="module")
def db_conn():
    engine = create_engine("sqlite://")
    create_results(engine)

    with engine.connect() as conn:
        yield conn


def test_filter_by_name(db_conn: Connection):
    model = FilterModel(
        items=[
            FilterItem(
                field="name",
                operator="=",
                value="20230202_090508_20221222_093332_MB_MMI_4nm",
            ),
        ],
        logicOperator=None,
    )
    stmt = filter_(select(Result), Result.__table__, model)
    res = db_conn.execute(stmt).mappings().one_or_none()

    assert res is not None
    assert res["name"] == "20230202_090508_20221222_093332_MB_MMI_4nm"


def test_filter_by_name_and_status(db_conn: Connection):
    model = FilterModel(
        items=[
            FilterItem(
                field="name",
                operator="=",
                value="20230202_090508_20221222_093332_MB_MMI_4nm",
            ),
            FilterItem(
                field="status",
                operator="=",
                value=1,
            ),
        ],
        logicOperator="and",
    )
    stmt = filter_(select(Result), Result.__table__, model)
    res = db_conn.execute(stmt).mappings().one_or_none()

    assert res is None


def test_filter_by_name_or_status(db_conn: Connection):
    model = FilterModel(
        items=[
            FilterItem(
                field="name",
                operator="=",
                value="20230202_090508_20221222_093332_MB_MMI_4nm",
            ),
            FilterItem(
                field="status",
                operator="=",
                value=1,
            ),
        ],
        logicOperator="or",
    )
    stmt = filter_(select(Result), Result.__table__, model)
    res = db_conn.execute(stmt).mappings().one_or_none()

    assert res is not None
    assert res["name"] == "20230202_090508_20221222_093332_MB_MMI_4nm"


def test_filter_by_empty_items(db_conn: Connection):
    model = FilterModel(items=[], logicOperator=None)
    stmt = filter_(select(Result), Result.__table__, model)
    res = db_conn.execute(stmt).all()

    assert len(res) == 9


def test_filter_by_missing_field(db_conn: Connection):
    model = FilterModel(
        items=[
            FilterItem(
                field="state",
                operator="=",
                value="20230202_090508_20221222_093332_MB_MMI_4nm",
            ),
        ],
        logicOperator=None,
    )
    stmt = filter_(select(Result), Result.__table__, model)
    res = db_conn.execute(stmt).all()

    assert len(res) == 9


def test_paginate(db_conn: Connection):
    filtering = FilterModel(
        items=[
            FilterItem(
                field="slotNo",
                operator="=",
                value=19,
            ),
        ],
        logicOperator=None,
    )
    stmt = filter_(select(Result), Result.__table__, filtering)
    stmt = sort_(stmt, Result.__table__, [SortItem(field="name", direction="asc")])
    stmt = paginate(stmt, PaginationModel(start=1, limit=1))
    res = db_conn.execute(stmt).mappings().all()[0]

    assert res["total"] == 3
    assert res["name"] == "20230222_155652_20230220_184552_MB_inspection_MMI_4nm_demo"


def test_search(db_conn: Connection):
    stmt = search(
        Result.__table__,
        SearchModel(
            filter=FilterModel(
                items=[
                    FilterItem(
                        field="slotNo",
                        operator="=",
                        value=19,
                    ),
                ],
                logicOperator=None,
            ),
            sort=[SortItem(field="name", direction="asc")],
            start=1,
            limit=1,
        ),
    )
    res = db_conn.execute(stmt).mappings().all()[0]

    assert res["total"] == 3
    assert res["name"] == "20230222_155652_20230220_184552_MB_inspection_MMI_4nm_demo"


def test_searchAndCount(db_conn: Connection):
    search_stmt, count_stmt = searchAndCount(
        Result.__table__,
        SearchModel(
            filter=FilterModel(
                items=[
                    FilterItem(
                        field="slotNo",
                        operator="=",
                        value=19,
                    ),
                ],
                logicOperator=None,
            ),
            sort=[SortItem(field="name", direction="asc")],
            start=1,
            limit=1,
        ),
    )
    res = db_conn.execute(search_stmt).mappings().all()[0]
    total = db_conn.execute(count_stmt).scalar_one()

    assert total == 3
    assert res["name"] == "20230222_155652_20230220_184552_MB_inspection_MMI_4nm_demo"


def test_init_data_db_existing_db_with_results_and_tooldata_tables(tmp_path: Path):
    """既存DBにResultsとToolDataテーブルがある場合の初期化をテストする."""
    db_path = tmp_path / "master" / "data.db"
    db_path.parent.mkdir(parents=True, exist_ok=True)

    engine = create_engine_readwrite(db_path)
    Result.metadata.create_all(
        bind=engine, tables=[Result.__table__, TOOLData.__table__]
    )

    init_data_db(db_path)

    engine = create_engine_readonly(db_path)
    inspector = inspect(engine)
    table_names = inspector.get_table_names()
    assert "Results" in table_names
    assert "ToolData" in table_names
    assert db_path.exists()


def test_init_data_db_existing_db_without_results_and_tooldata_tables(tmp_path: Path):
    """既存DBにResultsとToolDataテーブルがない場合の初期化をテストする."""
    db_path = tmp_path / "master" / "data.db"
    db_path.parent.mkdir(parents=True, exist_ok=True)

    engine = create_engine_readwrite(db_path)
    with engine.begin() as conn:
        conn.execute(text("CREATE TABLE dummy (id INTEGER)"))

    init_data_db(db_path)

    engine = create_engine_readonly(db_path)
    inspector = inspect(engine)
    table_names = inspector.get_table_names()
    assert "Results" in table_names
    assert "ToolData" in table_names
    assert "dummy" in table_names
    assert db_path.exists()


def test_init_data_db_no_db_file(tmp_path: Path):
    """既存DBがない場合の初期化をテストする."""
    db_path = tmp_path / "master" / "data.db"
    assert not db_path.exists()

    init_data_db(db_path)

    engine = create_engine_readonly(db_path)
    inspector = inspect(engine)
    table_names = inspector.get_table_names()
    assert "Results" in table_names
    assert "ToolData" in table_names
    assert db_path.exists()


def test_init_data_db_preserves_existing_data(tmp_path: Path):
    """既存DBのデータが保持されることをテストする."""
    db_path = tmp_path / "master" / "data.db"
    db_path.parent.mkdir(parents=True, exist_ok=True)

    engine = create_engine_readwrite(db_path)
    Result.metadata.create_all(
        bind=engine, tables=[Result.__table__, TOOLData.__table__]
    )

    with Session(engine) as session:
        session.add(
            TOOLData(
                name="tool_a",
                execution_date=1,
                class_="class_a",
                idw="idw_a",
                idp="idp_a",
                recipe="recipe_a",
                port="1",
                slot_no=1,
                lot_id="lot_a",
                process_id="proc_a",
                operator="op_a",
                num_images=1,
                disk_size=1,
                is_locked=0,
                comment="",
            )
        )
        session.add(
            Result(
                name="result_a",
                tool_data="tool_a",
                status=0,
                execution_date=1,
                re_executed=0,
                class_="class_a",
                idw="idw_a",
                idp="idp_a",
                recipe="recipe_a",
                port="1",
                slot_no=1,
                lot_id="lot_a",
                process_id="proc_a",
                job_type=JobType.D2D,
                operator="op_a",
                num_images=1,
                has_design=0,
                disk_size=1,
                is_locked=0,
                comment="",
                process_time=None,
                error=None,
            )
        )
        session.commit()

    init_data_db(db_path)

    engine = create_engine_readonly(db_path)
    with Session(engine) as session:
        result = session.execute(
            select(Result).where(Result.name == "result_a")
        ).scalar_one()
        tool_data = session.execute(
            select(TOOLData).where(TOOLData.name == "tool_a")
        ).scalar_one()
        assert result.tool_data == "tool_a"
        assert tool_data.name == "tool_a"
