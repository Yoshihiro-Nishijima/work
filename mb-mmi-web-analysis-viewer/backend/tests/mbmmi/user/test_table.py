"""User DB 初期化のテスト"""

from pathlib import Path

from sqlalchemy import inspect, text

from mbmmi.db import create_engine_readonly, create_engine_readwrite
from mbmmi.user.table import Base, User, init_user_db


def test_init_user_db_existing_db_with_users_table(tmp_path: Path):
    """既存DBにusersテーブルがある場合の初期化をテストする."""
    db_path = tmp_path / "master" / "user.db"
    db_path.parent.mkdir(parents=True, exist_ok=True)

    engine = create_engine_readwrite(db_path)
    Base.metadata.create_all(bind=engine, tables=[User.__table__])

    init_user_db(db_path)

    engine = create_engine_readonly(db_path)
    inspector = inspect(engine)
    assert "users" in inspector.get_table_names()
    assert db_path.exists()


def test_init_user_db_existing_db_without_users_table(tmp_path: Path):
    """既存DBにusersテーブルがない場合の初期化をテストする."""
    db_path = tmp_path / "master" / "user.db"
    db_path.parent.mkdir(parents=True, exist_ok=True)

    engine = create_engine_readwrite(db_path)
    with engine.begin() as conn:
        conn.execute(text("CREATE TABLE dummy (id INTEGER)"))

    init_user_db(db_path)

    engine = create_engine_readonly(db_path)
    inspector = inspect(engine)
    table_names = inspector.get_table_names()
    assert "users" in table_names
    assert "dummy" in table_names
    assert db_path.exists()


def test_init_user_db_no_db_file(tmp_path: Path):
    """既存DBがない場合の初期化をテストする."""
    db_path = tmp_path / "master" / "user.db"
    assert not db_path.exists()

    init_user_db(db_path)

    engine = create_engine_readonly(db_path)
    inspector = inspect(engine)
    assert "users" in inspector.get_table_names()
    assert db_path.exists()
