"""unlock_modelメソッドのテスト"""

from io import StringIO

import pytest
from sqlalchemy.exc import SQLAlchemyError

from aiapp.model.path import TrainingDataPath
from aiapp.model.table import add_model, get_generations, lock_model, unlock_model
from mbmmi.db.query import SearchModel

from .table_helper import generate_dummy_model_json_iter


@pytest.mark.anyio
async def test_unlock_model(tmp_path, use_settings, use_model_db_conn, monkeypatch):
    """unlock_model 成功"""
    json_iter = generate_dummy_model_json_iter(3)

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

    # ロックが減ること
    unlock_model(use_model_db_conn, "Model_00001")

    results = get_generations(use_model_db_conn, SearchModel(start=0, limit=10))
    assert results.total == 1
    assert len(results.trainings) == 1
    model1 = results.trainings[0]
    assert model1.model_name == "Model_00001"
    assert model1.lock == 0

    # 0未満にならないこと
    unlock_model(use_model_db_conn, "Model_00001")

    results = get_generations(use_model_db_conn, SearchModel(start=0, limit=10))
    assert results.total == 1
    assert len(results.trainings) == 1
    model1 = results.trainings[0]
    assert model1.model_name == "Model_00001"
    assert model1.lock == 0


def test_unlock_model_error(tmp_path, use_settings, use_model_error_db_conn):
    """unlock_model 失敗"""
    with pytest.raises(SQLAlchemyError):
        unlock_model(use_model_error_db_conn, "Model_00001")
