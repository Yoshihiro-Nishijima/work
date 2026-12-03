import json
import os
from http import HTTPStatus
from io import StringIO

from aiapp.model.table import ModelState
from aiapp.webapp.main import app
from aiapp.webapp.routers.api import models
from mbmmi.training.parameter.image_id_list import ImageIdList
from mbmmi.training.parameter.request_training import TrainingType

from .models_helper import (
    client,
    model_param_json,
    record_json_str,
    user_param,
)

# openをそのままモックにすると、APIサーバ,client側で使用しているところで失敗するので
# いったん退避しておいて必要なところだけモックを使用する
original_open = open


def test_get_params(tmp_path, monkeypatch):
    """get_params成功"""
    try:
        training_type = user_param.training_type
        model_name = user_param.model_name

        monkeypatch.setattr(os.path, "exists", lambda path: True)

        async def read_user_parameter_json_mock(path):
            return user_param

        monkeypatch.setattr(
            models,
            "read_user_parameter_json",
            read_user_parameter_json_mock,
        )

        async def read_image_id_list_json_mock(path):
            return ImageIdList("result_name", [1, 2, 5, 25])

        monkeypatch.setattr(
            models,
            "read_image_id_list_json",
            read_image_id_list_json_mock,
        )

        async def read_cli_log_mock(path):
            return (
                1734660166,
                100000,
                "",
                ModelState.FINISHED,
            )

        monkeypatch.setattr(
            "aiapp.model.cli_log.read_cli_log",
            read_cli_log_mock,
        )

        def mock_open(*args, **kwargs):
            # jsonファイル以外はモックを使わない
            if not str(args[0]).endswith("json"):
                return original_open(*args)
            return StringIO(record_json_str)

        monkeypatch.setattr(
            "builtins.open",
            mock_open,
        )

        response = client.get(f"/api/models/params/{training_type}/{model_name}")
        assert response.status_code == HTTPStatus.OK
        assert response.json() == json.loads(model_param_json)

    finally:
        app.dependency_overrides = {}


def test_get_params_notfound(tmp_path, monkeypatch):
    """get_params失敗"""
    try:
        training_type = TrainingType.D2D
        model_name = "test_model"

        monkeypatch.setattr(os.path, "exists", lambda path: False)

        response = client.get(f"/api/models/params/{training_type}/{model_name}")
        assert response.status_code == HTTPStatus.NOT_FOUND

    finally:
        app.dependency_overrides = {}


def test_get_params_ecxeption(monkeypatch):
    """FileNotFoundError以外の例外"""
    try:
        training_type = TrainingType.D2D
        model_name = "test_model"

        monkeypatch.setattr(os.path, "exists", lambda path: True)

        async def read_user_parameter_json_mock(path):
            return user_param

        monkeypatch.setattr(
            models,
            "read_user_parameter_json",
            read_user_parameter_json_mock,
        )

        async def read_json_error(path):
            raise Exception("record json error")

        monkeypatch.setattr(models, "read_json", read_json_error)

        response = client.get(f"/api/models/params/{training_type}/{model_name}")

        assert response.status_code == HTTPStatus.INTERNAL_SERVER_ERROR
        assert response.text == "Get model details failed."

    finally:
        app.dependency_overrides = {}
