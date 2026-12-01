import os
from http import HTTPStatus

from aiapp.webapp.main import app
from aiapp.webapp.routers.api import models
from mbmmi.training.parameter.image_id_list import ImageIdList

from .models_helper import (
    client,
)


def test_get_image_id_list(tmp_path, monkeypatch):
    """get_image_id_list成功"""
    try:
        monkeypatch.setattr(os.path, "exists", lambda path: True)

        async def read_image_id_list_json_mock(path):
            return ImageIdList("result_name", [1, 2, 5, 25])

        monkeypatch.setattr(
            models,
            "read_image_id_list_json",
            read_image_id_list_json_mock,
        )
        response = client.get("/api/models/D2D/model_name/selected-sfovs")
        assert response.status_code == HTTPStatus.OK
        assert response.json() == [1, 2, 5, 25]

    finally:
        app.dependency_overrides = {}


def test_get_image_id_list_notfound(tmp_path, monkeypatch):
    """get_image_id_list 該当なし"""
    try:

        async def read_image_id_list_json_mock(path):
            raise FileNotFoundError("Image ID list file not found")

        monkeypatch.setattr(
            models,
            "read_image_id_list_json",
            read_image_id_list_json_mock,
        )
        response = client.get("/api/models/D2D/model_name/selected-sfovs")
        assert response.status_code == HTTPStatus.NOT_FOUND

    finally:
        app.dependency_overrides = {}


def test_get_image_id_list_fail(tmp_path, monkeypatch):
    """get_image_id_list 失敗"""
    try:
        monkeypatch.setattr(os.path, "exists", lambda path: True)

        async def read_image_id_list_json_mock(path):
            return None

        monkeypatch.setattr(
            models,
            "read_image_id_list_json",
            read_image_id_list_json_mock,
        )
        response = client.get("/api/models/D2D/model_name/selected-sfovs")
        assert response.status_code == HTTPStatus.INTERNAL_SERVER_ERROR
    finally:
        app.dependency_overrides = {}
