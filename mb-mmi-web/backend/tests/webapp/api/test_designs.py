from typing import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, create_engine
from sqlalchemy.pool import StaticPool

from tests.dbutils import create_design_infos
from webapp.dependencies import get_design_db
from webapp.main import app

client = TestClient(app)


@pytest.fixture
def design_db_engine() -> Generator[Engine, None, None]:
    """テスト用のインメモリDesign DBエンジン"""
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    create_design_infos(engine)

    def _get_design_db():
        with engine.connect() as conn:
            yield conn

    app.dependency_overrides[get_design_db] = _get_design_db

    try:
        yield engine
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


class TestDesignSearch:
    """designs search APIのテスト"""

    def test_search_designs_returns_total(self, design_db_engine: Engine) -> None:
        """検索結果のtotalが全件数で返る"""
        # Arrange: search条件を用意
        search_model = {"start": 0, "limit": 10}

        # Act: 検索APIを呼び出す
        response = client.post("/api/designs/search", json=search_model)

        # Assert: totalと結果件数を検証
        assert response.status_code == 200
        body = response.json()
        assert body["total"] == 3
        assert len(body["designs"]) == 3

    def test_search_designs_pagination(self, design_db_engine: Engine) -> None:
        """ページング時にtotalが全件数で返る"""
        # Arrange: ソート付きのsearch条件を用意
        search_model = {
            "start": 1,
            "limit": 1,
            "sort": [{"field": "name", "direction": "asc"}],
        }

        # Act: 検索APIを呼び出す
        response = client.post("/api/designs/search", json=search_model)

        # Assert: totalとページング結果を検証
        assert response.status_code == 200
        body = response.json()
        assert body["total"] == 3
        assert len(body["designs"]) == 1
        assert body["designs"][0]["name"] == "114500_no_defects"
