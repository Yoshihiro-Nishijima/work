"""lock_modelメソッドのテスト"""

from io import StringIO

import pytest
from sqlalchemy.exc import SQLAlchemyError

from aiapp.model.path import TrainingDataPath
from aiapp.model.table import add_model, get_generations, lock_model
from mbmmi.db.query import SearchModel

from .table_helper import generate_dummy_model_json_iter


@pytest.mark.anyio
async def test_lock_model(tmp_path, use_settings, use_model_db_conn, monkeypatch):
    """lock_model 成功"""
    json_iter = generate_dummy_model_json_iter(1)

    monkeypatch.setattr(
        "builtins.open",
        lambda *args, **kawargs: StringIO(next(json_iter)),
    )

    await add_model(
        use_model_db_conn,
        str(
            TrainingDataPath(use_settings.training_data_dir).model_dir()
            / "D2D"
            / "Model_00001"
            / "20200102030405"
        ),
    )

    lock_model(use_model_db_conn, "Model_00001")

    results = get_generations(use_model_db_conn, SearchModel(start=0, limit=10))

    assert results.total == 1
    assert len(results.trainings) == 1

    model1 = results.trainings[0]
    assert model1.model_name == "Model_00001"
    assert model1.lock == 1


def test_lock_model_error(tmp_path, use_settings, use_model_error_db_conn):
    """lock_model 失敗"""
    with pytest.raises(SQLAlchemyError):
        lock_model(use_model_error_db_conn, "Model_00001")
