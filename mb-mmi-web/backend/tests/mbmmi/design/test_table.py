from pathlib import Path

import pytest
from sqlalchemy import Connection, create_engine, inspect, select, text
from sqlalchemy.orm import Session

from mbmmi.db import create_engine_readonly, create_engine_readwrite
from mbmmi.db.query import (
    FilterItem,
    FilterModel,
    SearchModel,
    SortItem,
    search,
    searchAndCount,
)
from mbmmi.design import DesignInfo, list_imported_design_names
from mbmmi.design.table import Base, init_design_db, upsert_designs
from tests.dbutils import create_design_infos


def test_design_info_schema():
    schema = [(str(c.name), c.type.python_type) for c in DesignInfo.__mapper__.c]

    assert schema == [
        ("name", str),
        ("fileType", str),
        ("importDate", int),
        ("status", str),
        ("cellNum", int),
        ("layerNum", int),
        ("layerDatatypeCsv", str),
    ]


@pytest.fixture
def db_conn():
    engine = create_engine("sqlite://")
    create_design_infos(engine)

    with engine.connect() as conn:
        yield conn


def test_list_imported_design_names(db_conn: Connection):
    names = list_imported_design_names(db_conn, "114500_NO")

    assert names == ["114500_no_defects"]


def test_upsert_designs(db_conn: Connection):
    with Session(db_conn) as session:
        upsert_designs(
            db_conn,
            {
                "name": "a",
                "file_type": "GDS",
                "import_date": 0,
                "status": "Importing",
                "cell_num": 0,
            },
        )
        info = session.execute(
            select(DesignInfo).where(DesignInfo.name == "a")
        ).scalar_one()
        assert info.file_type == "GDS"
        assert info.import_date == 0
        assert info.status == "Importing"
        assert info.cell_num == 0

    with Session(db_conn) as session:
        upsert_designs(
            db_conn,
            {
                "name": "a",
                "file_type": "GDS",
                "import_date": 0,
                "status": "Importing",
                "cell_num": 1,
            },
        )
        info = session.execute(
            select(DesignInfo).where(DesignInfo.name == "a")
        ).scalar_one()
        assert info.file_type == "GDS"
        assert info.import_date == 0
        assert info.status == "Importing"
        assert info.cell_num == 0

    with Session(db_conn) as session:
        upsert_designs(
            db_conn,
            {
                "name": "a",
                "file_type": "OASIS",
                "import_date": 0,
                "status": "Importing",
                "cell_num": 1,
            },
        )
        info = session.execute(
            select(DesignInfo).where(DesignInfo.name == "a")
        ).scalar_one()
        assert info.file_type == "OASIS"
        assert info.import_date == 0
        assert info.status == "Importing"
        assert info.cell_num == 1

    with Session(db_conn) as session:
        upsert_designs(
            db_conn,
            {
                "name": "a",
                "file_type": "OASIS",
                "import_date": 1,
                "status": "Importing",
                "cell_num": 2,
            },
        )
        info = session.execute(
            select(DesignInfo).where(DesignInfo.name == "a")
        ).scalar_one()
        assert info.file_type == "OASIS"
        assert info.import_date == 1
        assert info.status == "Importing"
        assert info.cell_num == 2

    with Session(db_conn) as session:
        upsert_designs(
            db_conn,
            {
                "name": "a",
                "file_type": "OASIS",
                "import_date": 1,
                "status": "Imported",
                "cell_num": 3,
            },
        )
        info = session.execute(
            select(DesignInfo).where(DesignInfo.name == "a")
        ).scalar_one()
        assert info.file_type == "OASIS"
        assert info.import_date == 1
        assert info.status == "Imported"
        assert info.cell_num == 3


def test_search(db_conn: Connection):
    stmt = search(
        DesignInfo.__table__,
        SearchModel(
            filter=FilterModel(
                items=[
                    FilterItem(
                        field="status",
                        operator="=",
                        value="Imported",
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
    assert res["name"] == "114500_no_defects"


def test_searchAndCount(db_conn: Connection):
    search_stmt, count_stmt = searchAndCount(
        DesignInfo.__table__,
        SearchModel(
            filter=FilterModel(
                items=[
                    FilterItem(
                        field="status",
                        operator="=",
                        value="Imported",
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
    assert res["name"] == "114500_no_defects"


def test_init_design_db_existing_db_with_designinfo_table(tmp_path: Path):
    """既存DBにDesignInfoテーブルがある場合の初期化をテストする."""
    db_path = tmp_path / "master" / "design.db"
    db_path.parent.mkdir(parents=True, exist_ok=True)

    engine = create_engine_readwrite(db_path)
    Base.metadata.create_all(bind=engine, tables=[DesignInfo.__table__])

    init_design_db(db_path)

    engine = create_engine_readonly(db_path)
    inspector = inspect(engine)
    assert "DesignInfo" in inspector.get_table_names()
    assert db_path.exists()


def test_init_design_db_existing_db_without_designinfo_table(tmp_path: Path):
    """既存DBにDesignInfoテーブルがない場合の初期化をテストする."""
    db_path = tmp_path / "master" / "design.db"
    db_path.parent.mkdir(parents=True, exist_ok=True)

    engine = create_engine_readwrite(db_path)
    with engine.begin() as conn:
        conn.execute(text("CREATE TABLE dummy (id INTEGER)"))

    init_design_db(db_path)

    engine = create_engine_readonly(db_path)
    inspector = inspect(engine)
    table_names = inspector.get_table_names()
    assert "DesignInfo" in table_names
    assert "dummy" in table_names
    assert db_path.exists()


def test_init_design_db_no_db_file(tmp_path: Path):
    """既存DBがない場合の初期化をテストする."""
    db_path = tmp_path / "master" / "design.db"
    assert not db_path.exists()

    init_design_db(db_path)

    engine = create_engine_readonly(db_path)
    inspector = inspect(engine)
    assert "DesignInfo" in inspector.get_table_names()
    assert db_path.exists()


def test_init_design_db_preserves_existing_data(tmp_path: Path):
    """既存DBのデータが保持されることをテストする."""
    db_path = tmp_path / "master" / "design.db"
    db_path.parent.mkdir(parents=True, exist_ok=True)

    engine = create_engine_readwrite(db_path)
    Base.metadata.create_all(bind=engine, tables=[DesignInfo.__table__])

    with Session(engine) as session:
        session.add(DesignInfo(name="design_a", status="Imported"))
        session.commit()

    init_design_db(db_path)

    engine = create_engine_readonly(db_path)
    with Session(engine) as session:
        result = session.execute(
            select(DesignInfo).where(DesignInfo.name == "design_a")
        ).scalar_one()
        assert result.status == "Imported"
