"""test_table, test_file_managerテストの共通fixture"""

import logging
import os

import pytest
from aiapp.model.path import TrainingDataPath
from aiapp.model.table import init_model_db
from aiapp.model.file_manager import ModelFileManager
from aiapp.webapp.logging import logger
from mbmmi.db import create_engine_readwrite
from mbmmi.env import get_settings, init_settings


@pytest.fixture
def use_settings(tmp_path):
    """テスト用のsettingsを初期化するfixture"""
    init_settings()
    settings = get_settings()
    settings.training_data_dir = tmp_path / "Data"
    os.makedirs(settings.training_data_dir, exist_ok=True)
    return settings


@pytest.fixture
def use_model_db_conn(tmp_path, use_settings):
    """モデルDBへの接続を提供するfixture"""
    settings = get_settings()
    init_model_db(settings)
    model_db = create_engine_readwrite(
        TrainingDataPath(settings.training_data_dir).model_db_path()
    )
    with model_db.connect() as conn:
        yield conn


@pytest.fixture
def use_model_error_db_conn(tmp_path, use_settings):
    """エラーテスト用のモデルDB接続を提供するfixture"""
    settings = get_settings()
    model_db = create_engine_readwrite(
        TrainingDataPath(settings.training_data_dir).model_db_path()
    )
    with model_db.connect() as conn:
        yield conn


class LockMock:
    def __init__(self):
        self.clear_count()

    def clear_count(self):
        self.acquire_called_count = 0
        self.release_called_count = 0

    def acquire(self):
        self.acquire_called_count += 1

    def release(self):
        self.release_called_count += 1

    async def __aenter__(self):
        self.acquire()
        return self

    async def __aexit__(self, exc_type, exc_val, exc_tb):
        self.release()
        return False


@pytest.fixture
def set_logger():
    logger.setLevel(logging.INFO)


@pytest.fixture
def set_up_training_data_path(tmp_path, monkeypatch) -> TrainingDataPath:
    init_settings()
    settings = get_settings()
    settings.training_data_dir = tmp_path / "Data"
    os.makedirs(settings.training_data_dir, exist_ok=True)
    init_model_db(settings)
    return TrainingDataPath(settings.training_data_dir)


@pytest.fixture
def set_up_model_file_manager(tmp_path, set_up_training_data_path) -> ModelFileManager:
    training_data_path = set_up_training_data_path
    model_file_manager = ModelFileManager(training_data_path)
    model_file_manager.lock = LockMock()
    return model_file_manager
