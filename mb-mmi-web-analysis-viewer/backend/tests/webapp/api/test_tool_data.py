from pathlib import Path

import anyio
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import StaticPool, create_engine, select, update
from sqlalchemy.exc import SQLAlchemyError

from mbmmi.env import Settings
from mbmmi.tool_data.table import TOOLData
from tests.dbutils import create_tool_data
from webapp.dependencies import (
    aget_settings,
    get_data_db,
)
from webapp.main import app

client = TestClient(app)


class CommitFailingConnection:
    """commit失敗を再現するConnectionラッパー"""

    def __init__(self, conn):
        self._conn = conn

    def execute(self, *args, **kwargs):
        return self._conn.execute(*args, **kwargs)

    def commit(self):
        raise SQLAlchemyError("commit failed for test")

    def rollback(self):
        return self._conn.rollback()

    def __getattr__(self, name):
        return getattr(self._conn, name)


@pytest.fixture
def data_db_engine():
    """テスト用のインメモリData DBエンジン"""
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    def _get_data_db():
        with engine.connect() as conn:
            yield conn

    app.dependency_overrides[get_data_db] = _get_data_db
    try:
        yield engine
    finally:
        app.dependency_overrides = {}


@pytest.fixture(autouse=True)
def clear_host_recipe_cache():
    """各テスト後に HOSTRecipe lru_cache をクリアして nanobind の leak 警告を防止。

    _load_host_recipe は @lru_cache により C++ バインディング (nanobind) の HOSTRecipe
    インスタンス参照を保持し続けるため、テスト終了時に解放されず leak 検知が発生する。
    cache_clear() で参照を破棄しデストラクタ発火を促す。
    """
    yield
    try:
        from webapp import dependencies

        dependencies._load_host_recipe.cache_clear()  # noqa: SLF001 type: ignore[attr-defined]
    except Exception:
        # 失敗してもテストを妨げない (他テストで未インポート等)
        pass


def test_read_idw(tmp_path):
    settings = Settings(data_dir=Path(tmp_path))
    tool_data = settings.tool_data_path("A")
    idp = Path(tool_data.recipe("class", "idw", "idp"))

    idp.mkdir(parents=True)
    Path(tool_data.record()).write_text('{"class":"class","idw":"idw","idp":"idp"}')
    Path(tool_data, "relative_sfov_coordinates.txt").open("w").close()
    Path(tool_data, "recexec", "mfov_location.txt").open("w").close()
    idp.parent.with_suffix(".idw").open("w").close()
    idp.with_suffix(".idp").open("w").close()

    app.dependency_overrides[aget_settings] = lambda: Settings(
        data_dir=Path(tmp_path),
    )

    try:
        response = client.get("/api/tool-data/A/idw")
    finally:
        app.dependency_overrides = {}

    assert response.json() == {
        "waferSize": 300000000,
        "chipArray": {"x": 0, "y": 0},
        "chipPitch": {"x": 0, "y": 0},
        "mapOffset": {"x": 0, "y": 0},
        "mapOrigin": {"x": 0, "y": 0},
        "chipExist": [],
        "inspectionArea": [],
    }


def test_lock_tool_data_success(data_db_engine, tmp_path):
    """ロック成功時にロックファイルが作成されることを検証"""
    create_tool_data(data_db_engine)

    # tests/dbutils/tool_data.sql の1レコード目
    tool_data_name = "20221215_103429_MB_MMI_2nm_45deg"

    # テスト用データディレクトリの設定
    data_dir = tmp_path / "data"
    tool_dir = data_dir / "Tool" / tool_data_name
    tool_dir.mkdir(parents=True)
    lock_file_path = tool_dir / "delete.lock"

    app.dependency_overrides[aget_settings] = lambda: Settings(data_dir=Path(data_dir))

    try:
        with data_db_engine.connect() as conn:
            # Arrange: ロックファイルが存在しないことを確認
            assert not lock_file_path.exists()

            # Act: ロック
            resp = client.post(f"/api/tool-data/{tool_data_name}/lock")

            # Assert: ステータスコードとDB更新を検証
            assert resp.status_code == 200
            tool_data = (
                conn.execute(select(TOOLData).where(TOOLData.name == tool_data_name))
                .mappings()
                .one_or_none()
            )
            assert tool_data
            assert tool_data.get("isLocked") == 1
            # ロックファイルが作成されていることを検証
            assert lock_file_path.exists()

            # Act: 再度ロック(冪等)
            resp = client.post(f"/api/tool-data/{tool_data_name}/lock")

            # Assert
            assert resp.status_code == 200
            tool_data = (
                conn.execute(select(TOOLData).where(TOOLData.name == tool_data_name))
                .mappings()
                .one_or_none()
            )
            assert tool_data
            assert tool_data.get("isLocked") == 1
            # ロックファイルが引き続き存在することを検証
            assert lock_file_path.exists()
    finally:
        app.dependency_overrides.clear()


def test_lock_tool_data_missing_dir_rolls_back(data_db_engine, tmp_path):
    """ディレクトリ未作成時にロックが失敗"""
    create_tool_data(data_db_engine)

    tool_data_name = "20221215_103429_MB_MMI_2nm_45deg"
    data_dir = tmp_path / "data"
    lock_file_path = data_dir / "Tool" / tool_data_name / "delete.lock"

    app.dependency_overrides[aget_settings] = lambda: Settings(
        data_dir=Path(data_dir),
    )

    try:
        with data_db_engine.connect() as conn:
            resp = client.post(f"/api/tool-data/{tool_data_name}/lock")

            assert resp.status_code == 500
            tool_data = (
                conn.execute(select(TOOLData).where(TOOLData.name == tool_data_name))
                .mappings()
                .one_or_none()
            )
            assert tool_data
            assert tool_data.get("isLocked") == 0
            assert not lock_file_path.exists()
    finally:
        app.dependency_overrides.clear()


def test_lock_tool_data_commit_failure_reverts_lock_file(data_db_engine, tmp_path):
    """commit失敗時にロックが失敗"""
    create_tool_data(data_db_engine)

    tool_data_name = "20221215_103429_MB_MMI_2nm_45deg"
    data_dir = tmp_path / "data"
    tool_dir = data_dir / "Tool" / tool_data_name
    tool_dir.mkdir(parents=True)
    lock_file_path = tool_dir / "delete.lock"

    app.dependency_overrides[aget_settings] = lambda: Settings(
        data_dir=Path(data_dir),
    )

    def _get_data_db():
        with data_db_engine.connect() as conn:
            yield CommitFailingConnection(conn)

    app.dependency_overrides[get_data_db] = _get_data_db

    try:
        resp = client.post(f"/api/tool-data/{tool_data_name}/lock")

        assert resp.status_code == 500
        assert not lock_file_path.exists()

        with data_db_engine.connect() as conn:
            tool_data = (
                conn.execute(select(TOOLData).where(TOOLData.name == tool_data_name))
                .mappings()
                .one_or_none()
            )
            assert tool_data
            assert tool_data.get("isLocked") == 0
    finally:
        app.dependency_overrides.clear()


def test_lock_tool_data_not_found(data_db_engine):
    """存在しない TOOLData ロックで 404"""
    create_tool_data(data_db_engine)

    try:
        resp = client.post("/api/tool-data/NO_RESULT/lock")
        assert resp.status_code == 404
    finally:
        app.dependency_overrides.clear()


def test_unlock_tool_data_success(data_db_engine, tmp_path):
    """アンロック成功時にロックファイルが削除されることを検証"""
    create_tool_data(data_db_engine)

    # tests/dbutils/tool_data.sql の1レコード目
    tool_data_name = "20221215_103429_MB_MMI_2nm_45deg"

    # テスト用データディレクトリの設定
    data_dir = tmp_path / "data"
    tool_dir = data_dir / "Tool" / tool_data_name
    tool_dir.mkdir(parents=True)
    lock_file_path = tool_dir / "delete.lock"

    app.dependency_overrides[aget_settings] = lambda: Settings(data_dir=Path(data_dir))

    try:
        with data_db_engine.connect() as conn:
            # Arrange: まずロック
            resp = client.post(f"/api/tool-data/{tool_data_name}/lock")
            assert resp.status_code == 200
            tool_data = (
                conn.execute(select(TOOLData).where(TOOLData.name == tool_data_name))
                .mappings()
                .one_or_none()
            )
            assert tool_data.get("isLocked") == 1
            # ロックファイルが作成されていることを確認
            assert lock_file_path.exists()

            # Act: アンロック
            resp = client.delete(f"/api/tool-data/{tool_data_name}/lock")

            # Assert: ステータスコードとDB更新を検証
            assert resp.status_code == 200
            tool_data = (
                conn.execute(select(TOOLData).where(TOOLData.name == tool_data_name))
                .mappings()
                .one_or_none()
            )
            assert tool_data.get("isLocked") == 0
            # ロックファイルが削除されていることを検証
            assert not lock_file_path.exists()

            # Act: 再度アンロック(冪等)
            resp = client.delete(f"/api/tool-data/{tool_data_name}/lock")

            # Assert
            assert resp.status_code == 200
            tool_data = (
                conn.execute(select(TOOLData).where(TOOLData.name == tool_data_name))
                .mappings()
                .one_or_none()
            )
            assert tool_data.get("isLocked") == 0
            # ロックファイルが存在しないことを検証
            assert not lock_file_path.exists()

    finally:
        app.dependency_overrides.clear()


def test_unlock_tool_data_commit_failure_restores_lock_file(data_db_engine, tmp_path):
    """commit失敗時にアンロックが失敗"""
    create_tool_data(data_db_engine)

    tool_data_name = "20221215_103429_MB_MMI_2nm_45deg"
    data_dir = tmp_path / "data"
    tool_dir = data_dir / "Tool" / tool_data_name
    tool_dir.mkdir(parents=True)
    lock_file_path = tool_dir / "delete.lock"
    lock_file_path.touch()

    app.dependency_overrides[aget_settings] = lambda: Settings(
        data_dir=Path(data_dir),
    )

    with data_db_engine.connect() as conn:
        conn.execute(
            update(TOOLData).where(TOOLData.name == tool_data_name).values(is_locked=1)
        )
        conn.commit()

    def _get_data_db():
        with data_db_engine.connect() as conn:
            yield CommitFailingConnection(conn)

    app.dependency_overrides[get_data_db] = _get_data_db

    try:
        resp = client.delete(f"/api/tool-data/{tool_data_name}/lock")

        assert resp.status_code == 500
        assert lock_file_path.exists()

        with data_db_engine.connect() as conn:
            tool_data = (
                conn.execute(select(TOOLData).where(TOOLData.name == tool_data_name))
                .mappings()
                .one_or_none()
            )
            assert tool_data
            assert tool_data.get("isLocked") == 1
    finally:
        app.dependency_overrides.clear()


def test_unlock_tool_data_missing_dir_rolls_back(data_db_engine, tmp_path, monkeypatch):
    """ディレクトリ未作成時にアンロックが失敗"""
    create_tool_data(data_db_engine)

    tool_data_name = "20221215_103429_MB_MMI_2nm_45deg"
    data_dir = tmp_path / "data"
    lock_file_path = data_dir / "Tool" / tool_data_name / "delete.lock"

    app.dependency_overrides[aget_settings] = lambda: Settings(
        data_dir=Path(data_dir),
    )

    with data_db_engine.connect() as conn:
        conn.execute(
            update(TOOLData).where(TOOLData.name == tool_data_name).values(is_locked=1)
        )
        conn.commit()

    async def _fail_unlink(self, *args, **kwargs):
        raise FileNotFoundError("missing dir for test")

    monkeypatch.setattr(anyio.Path, "unlink", _fail_unlink)

    try:
        resp = client.delete(f"/api/tool-data/{tool_data_name}/lock")

        assert resp.status_code == 500
        assert not lock_file_path.exists()

        with data_db_engine.connect() as conn:
            tool_data = (
                conn.execute(select(TOOLData).where(TOOLData.name == tool_data_name))
                .mappings()
                .one_or_none()
            )
            assert tool_data
            assert tool_data.get("isLocked") == 1
    finally:
        app.dependency_overrides.clear()


def test_unlock_tool_data_not_found(data_db_engine):
    """存在しない TOOLData アンロックで 404"""
    create_tool_data(data_db_engine)

    try:
        resp = client.delete("/api/tool-data/NO_RESULT/lock")
        assert resp.status_code == 404
    finally:
        app.dependency_overrides.clear()


class TestSearchToolData:
    """search_tool_data APIのテスト"""

    def test_search_tool_data_returns_total(self, data_db_engine):
        """検索結果のtotalが全件数で返る"""
        # Arrange: 検索用データを作成
        create_tool_data(data_db_engine)

        # Act: 検索APIを呼び出す
        response = client.post("/api/tool-data/search", json={"start": 0, "limit": 10})

        # Assert: totalと結果件数を検証
        assert response.status_code == 200
        body = response.json()
        assert body["total"] == 7
        assert len(body["toolData"]) == 7

    def test_search_tool_data_pagination_and_filter(self, data_db_engine):
        """フィルタ適用時にtotalが全件数で返る"""
        # Arrange: slotNo=19のデータを含むDBを作成
        create_tool_data(data_db_engine)
        search_model = {
            "start": 0,
            "limit": 2,
            "filter": {
                "items": [
                    {
                        "field": "slotNo",
                        "operator": "=",
                        "value": 19,
                    }
                ],
                "logicOperator": "and",
            },
            "sort": [{"field": "name", "direction": "asc"}],
        }

        # Act: 検索APIを呼び出す
        response = client.post("/api/tool-data/search", json=search_model)

        # Assert: totalとページング結果を検証
        assert response.status_code == 200
        body = response.json()
        assert body["total"] == 4
        assert len(body["toolData"]) == 2
