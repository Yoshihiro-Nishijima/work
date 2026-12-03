from http import HTTPStatus

from aiapp.webapp.main import app

from .models_helper import (
    client,
)


def test_get_lock_count(tmp_path, setup_db):
    """get_lock_count 成功"""
    try:
        response0 = client.get("/api/models/model_00001/lock")
        assert response0.status_code == HTTPStatus.OK
        assert response0.json() == {"count": 0}

        client.post("/api/models/model_00001/lock")

        response1 = client.get("/api/models/model_00001/lock")
        assert response1.status_code == HTTPStatus.OK
        assert response1.json() == {"count": 1}

        response2 = client.get("/api/models/model_00002/lock")
        assert response2.status_code == HTTPStatus.OK
        assert response2.json() == {"count": 0}

    finally:
        app.dependency_overrides = {}


def test_get_lock_count_no_model(tmp_path, setup_db):
    """get_lock_count 該当モデルなし"""
    try:
        response = client.get("/api/models/model_00009/lock")

        assert response.status_code == HTTPStatus.NOT_FOUND

    finally:
        app.dependency_overrides = {}


def test_get_lock_count_error(tmp_path, setup_error_db):
    """get_lock_count 失敗"""
    try:
        response = client.get("/api/models/model_00001/lock")

        assert response.status_code == HTTPStatus.INTERNAL_SERVER_ERROR

    finally:
        app.dependency_overrides = {}
