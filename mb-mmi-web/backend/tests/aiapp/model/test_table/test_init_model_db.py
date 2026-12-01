"""init_model_dbメソッドのテスト"""

import os
import pathlib

import pytest
from aiapp.model.path import TrainingDataPath
from aiapp.model.table import get_generations, init_model_db
from mbmmi.db import create_engine_readwrite
from mbmmi.db.query import SearchModel


def test_init_model_db(tmp_path, use_settings):
    """init_model_db 成功"""
    settings = use_settings
    model_db_path = TrainingDataPath(settings.training_data_dir).model_db_path()
    pathlib.Path.touch(model_db_path, exist_ok=True)

    init_model_db(settings)

    # ファイルが作成されること
    assert pathlib.Path(model_db_path).exists()
    # viewからデータ取得できること、データが0件であること
    model_db = create_engine_readwrite(model_db_path)
    with model_db.connect() as conn:
        results = get_generations(conn, SearchModel(start=0, limit=10))
    assert results.total == 0
    assert len(results.trainings) == 0


def test_init_model_db_no_file(tmp_path, use_settings):
    """init_model_db 成功(既存DBファイルなし)"""
    settings = use_settings
    model_db_path = TrainingDataPath(settings.training_data_dir).model_db_path()

    init_model_db(settings)

    # ファイルが作成されること
    assert pathlib.Path(model_db_path).exists()
    # viewからデータ取得できること、データが0件であること
    model_db = create_engine_readwrite(model_db_path)
    with model_db.connect() as conn:
        results = get_generations(conn, SearchModel(start=0, limit=10))
    assert results.total == 0
    assert len(results.trainings) == 0


def test_init_model_db_error(tmp_path, use_settings):
    """init_model_db 失敗"""
    settings = use_settings
    model_db_path = TrainingDataPath(settings.training_data_dir).model_db_path()
    os.makedirs(model_db_path, exist_ok=True)

    with pytest.raises(IsADirectoryError):
        init_model_db(settings)
