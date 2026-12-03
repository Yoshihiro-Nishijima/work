import os
from datetime import datetime
from pathlib import PurePath

from aiapp.model.path import (
    TrainingDataPath,
    get_generation_info_from_path,
    get_model_info_from_path,
)


class TestModelPath:
    def test_fsass(self):
        path = TrainingDataPath("/tmp/Data")
        assert os.fspath(path) == "/tmp/Data"

    def test_model_db_path(self):
        assert TrainingDataPath("/tmp/Data").model_db_path() == PurePath(
            "/tmp/Data/model.db"
        )

    def test_deleting_target_file_path(self):
        assert TrainingDataPath("/tmp/Data").deleting_target_file_path() == PurePath(
            "/tmp/Data/deleting_models.csv"
        )

    def test_model_dir(self):
        assert TrainingDataPath("/tmp/Data").model_dir() == PurePath("/tmp/Data/Model")


def test_get_model_info_from_path():
    """get_model_info_from_path"""
    (training_type, model_name) = get_model_info_from_path(
        "/tmp/test/model/D2D/model_name"
    )

    assert training_type == "D2D"
    assert model_name == "model_name"


def test_get_generation_info_from_path():
    """get_generation_info_from_path"""
    (training_type, model_name, generation, model_path, generation_timestamp) = (
        get_generation_info_from_path("/tmp/test/model/D2D/model_name/20200102030405")
    )

    assert training_type == "D2D"
    assert model_name == "model_name"
    assert generation == "20200102030405"
    assert model_path == "/tmp/test/model/D2D/model_name"
    assert generation_timestamp == datetime(2020, 1, 2, 3, 4, 5).timestamp()
