from http import HTTPStatus

from aiapp.webapp.main import app

from .models_helper import (
    client,
    model_list,
)


def test_search_d2d(tmp_path, setup_db):
    """search 成功(D2D)"""
    try:
        expected_models = model_list
        search_model = {"start": 0, "limit": 10000}

        response = client.post("/api/models/D2D/search", json=search_model)

        assert response.status_code == HTTPStatus.OK
        actual_response_json = response.json()
        assert actual_response_json["total"] == 2
        assert sorted(
            actual_response_json["trainings"], key=lambda e: e["dirPath"]
        ) == sorted(expected_models[3:5], key=lambda e: e["dirPath"])

    finally:
        app.dependency_overrides = {}


def test_search_d2db(tmp_path, setup_db):
    """search 成功(D2DB)"""
    try:
        expected_models = model_list
        search_model = {"start": 0, "limit": 10000}

        response = client.post("/api/models/D2DB/search", json=search_model)

        assert response.status_code == HTTPStatus.OK
        actual_response_json = response.json()
        assert actual_response_json["total"] == 2
        assert sorted(
            actual_response_json["trainings"], key=lambda e: e["dirPath"]
        ) == sorted(expected_models[8:10], key=lambda e: e["dirPath"])

    finally:
        app.dependency_overrides = {}


def test_search_filter(tmp_path, setup_db):
    """search 成功(フィルタあり)"""
    try:
        expected_models = [model_list[3]]

        search_model = {
            "start": 0,
            "limit": 10000,
            "filter": {
                "items": [
                    {"field": "modelName", "operator": "=", "value": "model_00001"}
                ],
            },
        }
        response = client.post("/api/models/D2D/search", json=search_model)

        assert response.status_code == HTTPStatus.OK
        actual_response_json = response.json()
        assert actual_response_json["total"] == 1
        assert actual_response_json["trainings"] == expected_models

    finally:
        app.dependency_overrides = {}


def test_search_sort(tmp_path, setup_db):
    """search 成功(ソート)"""
    try:
        expected_models = [model_list[4], model_list[3]]

        search_model = {
            "start": 0,
            "limit": 10000,
            "sort": [{"field": "executionDate", "direction": "asc"}],
        }
        response = client.post("/api/models/D2D/search", json=search_model)

        assert response.status_code == HTTPStatus.OK
        actual_response_json = response.json()
        assert actual_response_json["total"] == 2
        assert actual_response_json["trainings"] == expected_models

    finally:
        app.dependency_overrides = {}


def test_search_start(tmp_path, setup_db):
    """search 成功(開始位置)"""
    try:
        expected_models = [model_list[3]]

        search_model = {
            "start": 1,
            "limit": 10000,
            "sort": [{"field": "executionDate", "direction": "asc"}],
        }
        response = client.post("/api/models/D2D/search", json=search_model)

        assert response.status_code == HTTPStatus.OK
        actual_response_json = response.json()
        assert actual_response_json["total"] == 2
        assert actual_response_json["trainings"] == expected_models

    finally:
        app.dependency_overrides = {}


def test_search_limit(tmp_path, setup_db):
    """search 成功(リミット)"""
    try:
        expected_models = [model_list[4]]

        search_model = {
            "start": 0,
            "limit": 1,
            "sort": [{"field": "executionDate", "direction": "asc"}],
        }
        response = client.post("/api/models/D2D/search", json=search_model)

        assert response.status_code == HTTPStatus.OK
        actual_response_json = response.json()
        assert actual_response_json["total"] == 2
        assert actual_response_json["trainings"] == expected_models

    finally:
        app.dependency_overrides = {}


def test_search_error(tmp_path, setup_error_db):
    """search 失敗"""
    try:
        search_model = {"start": 0, "limit": 10000}

        response = client.post("/api/models/D2D/search", json=search_model)

        assert response.status_code == HTTPStatus.INTERNAL_SERVER_ERROR

    finally:
        app.dependency_overrides = {}
