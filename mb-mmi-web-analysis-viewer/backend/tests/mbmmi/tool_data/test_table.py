import pytest
from mbmmi.db.query import SortItem, sort_
from mbmmi.tool_data.table import TOOLData
from sqlalchemy import Connection, create_engine, select

from tests.dbutils import create_tool_data


def test_tool_data_schema():
    schema = [(str(c.name), c.type.python_type) for c in TOOLData.__mapper__.c]

    assert schema == [
        ("name", str),
        ("executionDate", int),
        ("class", str),
        ("idw", str),
        ("idp", str),
        ("recipe", str),
        ("port", str),
        ("slotNo", int),
        ("lotID", str),
        ("processID", str),
        ("operator", str),
        ("imageNum", int),
        ("diskSize", int),
        ("isLocked", int),
        ("comment", str),
    ]


@pytest.fixture(scope="module")
def db_conn():
    engine = create_engine("sqlite://")
    create_tool_data(engine)

    with engine.connect() as conn:
        yield conn


def test_sort_by_name(db_conn: Connection):
    items = [SortItem(field="name", direction="desc")]
    stmt = sort_(select(TOOLData.name), TOOLData.__table__, items)
    res = db_conn.scalars(stmt).all()

    assert res == [
        "20230228_100000_MB_2nm_demo",
        "20230224_154748_MB_inspection_MMI_4nm_demo",
        "20230220_184552_MB_inspection_MMI_4nm_demo",
        "20221227_120611_MB_MMI_2nm",
        "20221222_093332_MB_MMI_4nm",
        "20221215_103429_MB_MMI_2nm_45deg",
        "20221102_123942_MB_inspection_MMI_unique",
    ]


def test_sort_by_slot_no_and_name(db_conn: Connection):
    items = [
        SortItem(field="slotNo", direction="desc"),
        SortItem(field="name", direction=None),
    ]
    stmt = sort_(select(TOOLData.name), TOOLData.__table__, items)
    res = db_conn.scalars(stmt).all()

    assert res == [
        "20221222_093332_MB_MMI_4nm",
        "20230220_184552_MB_inspection_MMI_4nm_demo",
        "20230224_154748_MB_inspection_MMI_4nm_demo",
        "20230228_100000_MB_2nm_demo",
        "20221102_123942_MB_inspection_MMI_unique",
        "20221215_103429_MB_MMI_2nm_45deg",
        "20221227_120611_MB_MMI_2nm",
    ]


def test_sort_by_empty_items(db_conn: Connection):
    stmt = sort_(select(TOOLData.name), TOOLData.__table__, [])
    res = db_conn.scalars(stmt).all()

    assert res == [
        "20221102_123942_MB_inspection_MMI_unique",
        "20221215_103429_MB_MMI_2nm_45deg",
        "20221222_093332_MB_MMI_4nm",
        "20221227_120611_MB_MMI_2nm",
        "20230220_184552_MB_inspection_MMI_4nm_demo",
        "20230224_154748_MB_inspection_MMI_4nm_demo",
        "20230228_100000_MB_2nm_demo",
    ]


def test_sort_by_missing_field(db_conn: Connection):
    items = [SortItem(field="state", direction=None)]
    stmt = sort_(select(TOOLData.name), TOOLData.__table__, items)
    res = db_conn.scalars(stmt).all()

    assert res == [
        "20221102_123942_MB_inspection_MMI_unique",
        "20221215_103429_MB_MMI_2nm_45deg",
        "20221222_093332_MB_MMI_4nm",
        "20221227_120611_MB_MMI_2nm",
        "20230220_184552_MB_inspection_MMI_4nm_demo",
        "20230224_154748_MB_inspection_MMI_4nm_demo",
        "20230228_100000_MB_2nm_demo",
    ]
