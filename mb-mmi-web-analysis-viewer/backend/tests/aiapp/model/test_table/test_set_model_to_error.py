"""set_model_to_errorメソッドのテスト"""

from io import StringIO

import pytest
from sqlalchemy.exc import SQLAlchemyError

from aiapp.model.model_state import ModelState
from aiapp.model.path import TrainingDataPath
from aiapp.model.table import add_model, get_generations, set_model_to_error
from mbmmi.db.query import SearchModel

from .table_helper import generate_dummy_model_json_iter


@pytest.mark.anyio
async def test_model_to_error(tmp_path, use_settings, use_model_db_conn, monkeypatch):
    """set_model_to_error 成功"""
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
    expected_execution_date = (
        get_generations(use_model_db_conn, SearchModel(start=0, limit=10))
        .trainings[0]
        .execution_date
    )

    set_model_to_error(
        use_model_db_conn, "Model_00001", "20200102030405", 70, "error message"
    )

    results = get_generations(use_model_db_conn, SearchModel(start=0, limit=10))

    assert results.total == 1
    assert len(results.trainings) == 1

    model1 = results.trainings[0]
    assert model1.model_name == "Model_00001"
    assert model1.generation_name == "20200102030405"
    assert model1.status == ModelState.ERROR
    assert model1.error == "error message"
    assert model1.execution_date == expected_execution_date


@pytest.mark.anyio
async def test_model_to_error_execution_date(
    tmp_path, use_settings, use_model_db_conn, monkeypatch
):
    """set_model_to_error 成功"""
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

    set_model_to_error(
        use_model_db_conn, "Model_00001", "20200102030405", 70, "error message", 123456
    )

    results = get_generations(use_model_db_conn, SearchModel(start=0, limit=10))

    assert results.total == 1
    assert len(results.trainings) == 1

    model1 = results.trainings[0]
    assert model1.model_name == "Model_00001"
    assert model1.generation_name == "20200102030405"
    assert model1.status == ModelState.ERROR
    assert model1.error == "error message"
    assert model1.execution_date == 123456


def test_model_to_error_error(tmp_path, use_settings, use_model_error_db_conn):
    """set_model_to_error 失敗"""
    with pytest.raises(SQLAlchemyError):
        set_model_to_error(
            use_model_error_db_conn,
            "Model_00001",
            "20200102030405",
            70,
            "error message",
        )
