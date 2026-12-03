import json
import os
from http import HTTPStatus

import pytest

from aiapp.model.file_manager import ModelFileManager
from aiapp.model.path import TrainingDataPath
from aiapp.webapp.main import app
from aiapp.webapp.model import set_model_file_manager
from mbmmi.env import get_settings

from .models_helper import (
    client,
)

deleting_model = []


@pytest.fixture
def use_register_deleting_model_mock(tmp_path, monkeypatch):
    global deleting_model
    deleting_model = []

    data_path = tmp_path / "data"
    os.makedirs(data_path, exist_ok=True)
    set_model_file_manager(ModelFileManager(TrainingDataPath(data_path)))

    async def register_deleting_model_mock(self, model_path):
        global deleting_model
        deleting_model.append(model_path)

    monkeypatch.setattr(
        "aiapp.model.file_manager.ModelFileManager.register_deleting_model",
        register_deleting_model_mock,
    )


deleting_generation = []


@pytest.fixture
def use_register_deleting_generation_mock(tmp_path, monkeypatch):
    global deleting_generation
    deleting_generation = []

    data_path = tmp_path / "data"
    os.makedirs(data_path, exist_ok=True)
    set_model_file_manager(ModelFileManager(TrainingDataPath(data_path)))

    async def register_deleting_generation_mock(self, generation_path):
        global deleting_generation
        deleting_generation.append(generation_path)

    monkeypatch.setattr(
        "aiapp.model.file_manager.ModelFileManager.register_deleting_generation",
        register_deleting_generation_mock,
    )


def test_delete_generation(
    tmp_path, setup_db, monkeypatch, use_register_deleting_generation_mock
):
    """delete 成功(世代指定)"""

    try:
        target = {
            "items": [
                {"modelName": "model_00001", "generationName": "20200102030405"},
                {"modelName": "model_00001", "generationName": "20200102030407"},
            ]
        }
        settings = get_settings()
        training_model_path = settings.training_model_path()

        # client.delete は json を受け付けないため、requestを使用している。
        response = client.request("DELETE", "/api/models", json=target)

        assert response.status_code == HTTPStatus.OK
        assert json.loads(response.content.decode()) == {
            "deleted": {
                "items": [
                    {
                        "modelName": "model_00001",
                        "generationName": "20200102030405",
                    },
                    {
                        "modelName": "model_00001",
                        "generationName": "20200102030407",
                    },
                ]
            },
            "locked": {"items": []},
        }

        global deleting_generation
        assert sorted(deleting_generation) == [
            str(
                training_model_path.generation_dir(
                    "D2D", "model_00001", "20200102030405"
                )
            ),
            str(
                training_model_path.generation_dir(
                    "D2D", "model_00001", "20200102030407"
                )
            ),
        ]

    finally:
        app.dependency_overrides = {}


def test_delete_model(
    tmp_path, setup_db, monkeypatch, use_register_deleting_model_mock
):
    """delete 成功(モデル指定)"""
    try:
        target = {
            "items": [
                {"modelName": "model_00002", "generationName": ""},
                {"modelName": "model_00001", "generationName": ""},
            ]
        }
        settings = get_settings()
        training_model_path = settings.training_model_path()

        # client.delete は json を受け付けないため、requestを使用している。
        response = client.request("DELETE", "/api/models", json=target)

        assert response.status_code == HTTPStatus.OK
        assert json.loads(response.content.decode()) == {
            "deleted": {
                "items": [
                    {
                        "modelName": "model_00001",
                        "generationName": "",
                    },
                    {
                        "modelName": "model_00002",
                        "generationName": "",
                    },
                ]
            },
            "locked": {"items": []},
        }

        global deleting_model
        assert sorted(deleting_model) == [
            str(training_model_path.model_dir("D2D", "model_00001")),
            str(training_model_path.model_dir("D2D", "model_00002")),
        ]

    finally:
        app.dependency_overrides = {}


def test_delete_model_locked(
    tmp_path, setup_db, monkeypatch, use_register_deleting_model_mock
):
    """delete 成功(一部モデルがロックしている)"""
    try:
        target = {
            "items": [
                {"modelName": "model_00002", "generationName": ""},
                {"modelName": "model_00001", "generationName": ""},
            ]
        }
        settings = get_settings()
        training_model_path = settings.training_model_path()

        response = client.post("/api/models/model_00001/lock")
        # client.delete は json を受け付けないため、requestを使用している。
        response = client.request("DELETE", "/api/models", json=target)

        assert response.status_code == HTTPStatus.OK
        assert json.loads(response.content.decode()) == {
            "deleted": {
                "items": [
                    {
                        "modelName": "model_00002",
                        "generationName": "",
                    },
                ]
            },
            "locked": {
                "items": [
                    {
                        "modelName": "model_00001",
                        "generationName": "",
                    },
                ]
            },
        }

        global deleting_model
        assert sorted(deleting_model) == [
            str(training_model_path.model_dir("D2D", "model_00002")),
        ]

    finally:
        app.dependency_overrides = {}


def test_delete_model_all_locked(
    tmp_path, setup_db, monkeypatch, use_register_deleting_model_mock
):
    """delete 成功(全モデルがロックしている)"""
    try:
        target = {
            "items": [
                {"modelName": "model_00002", "generationName": ""},
                {"modelName": "model_00001", "generationName": ""},
            ]
        }

        response = client.post("/api/models/model_00001/lock")
        response = client.post("/api/models/model_00002/lock")
        # client.delete は json を受け付けないため、requestを使用している。
        response = client.request("DELETE", "/api/models", json=target)

        assert response.status_code == HTTPStatus.FORBIDDEN
        assert json.loads(response.content.decode()) == {
            "deleted": {"items": []},
            "locked": {
                "items": [
                    {
                        "modelName": "model_00001",
                        "generationName": "",
                    },
                    {
                        "modelName": "model_00002",
                        "generationName": "",
                    },
                ]
            },
        }

        global deleting_model
        assert len(deleting_model) == 0

    finally:
        app.dependency_overrides = {}


def test_delete_model_no_model(
    tmp_path, setup_db, monkeypatch, use_register_deleting_model_mock
):
    """delete 成功(指定のモデルが存在しない)"""
    try:
        target = {
            "items": [
                {"modelName": "model_00005", "generationName": "20000102030405"},
                {"modelName": "model_00006", "generationName": ""},
            ]
        }

        # client.delete は json を受け付けないため、requestを使用している。
        response = client.request("DELETE", "/api/models", json=target)

        assert response.status_code == HTTPStatus.NOT_FOUND
        assert json.loads(response.content.decode()) == {
            "deleted": {"items": []},
            "locked": {"items": []},
        }

        global deleting_model
        assert len(deleting_model) == 0

    finally:
        app.dependency_overrides = {}


def test_delete_error(
    tmp_path, setup_error_db, monkeypatch, use_register_deleting_generation_mock
):
    """delete 失敗"""
    try:
        target = {
            "items": [
                {"modelName": "model_00002", "generationName": ""},
                {"modelName": "model_00001", "generationName": ""},
            ]
        }

        # client.delete は json を受け付けないため、requestを使用している。
        response = client.request("DELETE", "/api/models", json=target)

        assert response.status_code == HTTPStatus.INTERNAL_SERVER_ERROR

    finally:
        app.dependency_overrides = {}
