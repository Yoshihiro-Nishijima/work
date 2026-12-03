from http import HTTPStatus

from aiapp.webapp.main import app

from .models_helper import (
    client,
)


def test_unlock(tmp_path, setup_db):
    """unlock 成功"""
    try:
        client.post("/api/models/model_00001/lock")
        search_model = {
            "start": 0,
            "limit": 1,
            "filter": {
                "items": [
                    {"field": "modelName", "operator": "=", "value": "model_00001"}
                ],
            },
        }
        response_search1 = client.post("/api/models/D2D/search", json=search_model)
        response_json1 = response_search1.json()
        assert response_json1["trainings"][0]["lock"] == 1

        response = client.delete("/api/models/model_00001/lock")

        assert response.status_code == HTTPStatus.OK

        response_search2 = client.post("/api/models/D2D/search", json=search_model)
        response_json2 = response_search2.json()
        assert response_json2["trainings"][0]["lock"] == 0

        # ロック数が0未満にならないこと。エラーにならないこと。
        response = client.delete("/api/models/model_00001/lock")

        assert response.status_code == HTTPStatus.OK

        response_search3 = client.post("/api/models/D2D/search", json=search_model)
        response_json3 = response_search3.json()
        assert response_json3["trainings"][0]["lock"] == 0

    finally:
        app.dependency_overrides = {}


def test_unlock_no_model(tmp_path, setup_db):
    """unlock 該当モデルなし"""
    try:
        response = client.delete("/api/models/model_00009/lock")

        assert response.status_code == HTTPStatus.NOT_FOUND

    finally:
        app.dependency_overrides = {}


def test_unlock_error(tmp_path, setup_error_db):
    """unlock 失敗"""
    try:
        response = client.delete("/api/models/model_00001/lock")

        assert response.status_code == HTTPStatus.INTERNAL_SERVER_ERROR

    finally:
        app.dependency_overrides = {}
