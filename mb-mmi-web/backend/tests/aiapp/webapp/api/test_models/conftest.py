"""test_modelsテストの共通fixture"""

import os
from pathlib import Path

import pytest
from sqlalchemy import Connection
from sqlalchemy.dialects.sqlite import insert
from sqlalchemy.exc import SQLAlchemyError

from aiapp.model.path import TrainingDataPath, get_generation_info_from_path
from aiapp.model.table import Model, ModelLock, init_model_db
from aiapp.webapp.dependencies import aget_settings
from aiapp.webapp.main import app
from mbmmi.db import create_engine_readwrite
from mbmmi.env import Settings, get_settings

path_list = [
    "/tmp/data/Model/D2D/model_00001/20200102030405",
    "/tmp/data/Model/D2D/model_00001/20200102030406",
    "/tmp/data/Model/D2D/model_00001/20200102030407",
    "/tmp/data/Model/D2D/model_00001/20200102030408",
    "/tmp/data/Model/D2D/model_00002/20200102030405",
    "/tmp/data/Model/D2DB/model_00003/20200102030405",
    "/tmp/data/Model/D2DB/model_00003/20200102030406",
    "/tmp/data/Model/D2DB/model_00003/20200102030407",
    "/tmp/data/Model/D2DB/model_00003/20200102030408",
    "/tmp/data/Model/D2DB/model_00004/20200102030405",
]


def mock_add_model(conn: Connection, generation_path: str):
    # add_model内でファイル参照諸々をしておりmock化しようとしたが、
    # fixture内から呼び出すとうまくmock化できないので丸ごとモック化する
    global mock_add_model_status
    try:
        (training_type, model_name, generation, _, execution_date) = (
            get_generation_info_from_path(generation_path)
        )
        conn.execute(
            insert(Model).values(
                modelName=model_name,
                generationName=generation,
                type=training_type,
                dirPath=generation_path,
                executionDate=execution_date,
                status=mock_add_model_status,
                jobType="Trainable D2D",
                processTime=0,
                imageNum=10,
                recipe="ev-5-T-D2D",
                resultName="yyyymmdd_hhmmss_test_tool",
            )
        )
        conn.execute(
            insert(ModelLock)
            .values(modelName=model_name)
            .on_conflict_do_nothing(
                index_elements=[ModelLock.model_name],
            )
        )
        mock_add_model_status = (mock_add_model_status + 1) % 5
        conn.commit()
    except SQLAlchemyError:
        conn.rollback()
        raise


@pytest.fixture
def setup_db(tmp_path):
    data_dir = tmp_path / "data"
    app.dependency_overrides[aget_settings] = lambda: Settings(
        training_data_dir=data_dir
    )
    app.dependency_overrides[get_settings] = lambda: Settings(
        training_data_dir=data_dir
    )
    settings = get_settings()
    settings.training_data_dir = data_dir
    os.makedirs(settings.training_data_dir, exist_ok=True)
    init_model_db(settings)
    model_db = create_engine_readwrite(
        TrainingDataPath(settings.training_data_dir).model_db_path()
    )

    # add_model内でファイル読込を行っているので直接データを格納する
    global mock_add_model_status
    mock_add_model_status = 0
    with model_db.connect() as conn:
        [mock_add_model(conn, path) for path in path_list]


@pytest.fixture
def setup_error_db(tmp_path):
    global _model_db
    _model_db = None

    data_dir = tmp_path / "data"
    app.dependency_overrides[aget_settings] = lambda: Settings(
        training_data_dir=data_dir
    )
    app.dependency_overrides[get_settings] = lambda: Settings(
        training_data_dir=data_dir
    )
    settings = get_settings()
    settings.training_data_dir = data_dir
    os.makedirs(settings.training_data_dir, exist_ok=True)
    Path.touch(TrainingDataPath(settings.training_data_dir).model_db_path())
