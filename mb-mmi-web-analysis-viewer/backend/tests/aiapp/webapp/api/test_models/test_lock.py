from http import HTTPStatus

from aiapp.webapp.main import app

from .models_helper import (
    client,
)


def test_lock(tmp_path, setup_db):
    """lock 成功"""
    try:
        response = client.post("/api/models/model_00001/lock")

        assert response.status_code == HTTPStatus.OK

        search_model = {
            "start": 0,
            "limit": 1,
            "filter": {
                "items": [
                    {"field": "modelName", "operator": "=", "value": "model_00001"}
                ],
            },
        }
        response_search = client.post("/api/models/D2D/search", json=search_model)
        response_json = response_search.json()
        assert response_json["trainings"][0]["lock"] == 1

    finally:
        app.dependency_overrides = {}


def test_lock_no_model(tmp_path, setup_db):
    """lock 該当モデルなし"""
    try:
        response = client.post("/api/models/model_00009/lock")

        assert response.status_code == HTTPStatus.NOT_FOUND

    finally:
        app.dependency_overrides = {}


def test_lock_error(tmp_path, setup_error_db):
    """lock 失敗"""
    try:
        response = client.post("/api/models/model_00001/lock")

        assert response.status_code == HTTPStatus.INTERNAL_SERVER_ERROR

    finally:
        app.dependency_overrides = {}
