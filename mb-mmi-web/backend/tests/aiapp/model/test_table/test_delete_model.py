"""delete_modelメソッドのテスト"""

from io import StringIO

import pytest
from sqlalchemy.exc import SQLAlchemyError

from aiapp.model.path import TrainingDataPath
from aiapp.model.table import add_model, delete_model, get_generations, lock_model
from mbmmi.db.query import SearchModel

from .table_helper import generate_dummy_model_json_iter


@pytest.mark.anyio
async def test_delete_model(tmp_path, use_settings, use_model_db_conn, monkeypatch):
    """delete_model 成功"""
    json_iter = generate_dummy_model_json_iter(3)

    monkeypatch.setattr(
        "builtins.open",
        lambda *args, **kawargs: StringIO(next(json_iter)),
    )

    model_dir = TrainingDataPath(use_settings.training_data_dir).model_dir()
    await add_model(
        use_model_db_conn,
        str(model_dir / "D2D" / "Model_00001" / "20200102030405"),
    )
    await add_model(
        use_model_db_conn,
        str(model_dir / "D2D" / "Model_00002" / "20200102030405"),
    )
    await add_model(
        use_model_db_conn,
        str(model_dir / "D2D" / "Model_00001" / "20200102030406"),
    )

    delete_result = delete_model(use_model_db_conn, "Model_00001")
    assert delete_result is True

    results = get_generations(use_model_db_conn, SearchModel(start=0, limit=10))
    assert results.total == 1
    assert len(results.trainings) == 1
    model2 = results.trainings[0]
    assert model2.model_name == "Model_00002"


@pytest.mark.anyio
async def test_delete_model_lock(
    tmp_path, use_settings, use_model_db_conn, monkeypatch
):
    """delete_model ロックされているときは削除しない"""
    json_iter = generate_dummy_model_json_iter(3)

    monkeypatch.setattr(
        "builtins.open",
        lambda *args, **kawargs: StringIO(next(json_iter)),
    )

    model_dir = TrainingDataPath(use_settings.training_data_dir).model_dir()
    await add_model(
        use_model_db_conn,
        str(model_dir / "D2D" / "Model_00001" / "20200102030405"),
    )
    await add_model(
        use_model_db_conn,
        str(model_dir / "D2D" / "Model_00002" / "20200102030405"),
    )
    await add_model(
        use_model_db_conn,
        str(model_dir / "D2D" / "Model_00001" / "20200102030406"),
    )
    lock_model(use_model_db_conn, "Model_00001")

    delete_result = delete_model(use_model_db_conn, "Model_00001")

    assert delete_result is False

    results = get_generations(use_model_db_conn, SearchModel(start=0, limit=10))
    assert results.total == 3
    assert len(results.trainings) == 3


@pytest.mark.anyio
async def test_delete_model_not_exitsts(
    tmp_path, use_settings, use_model_db_conn, monkeypatch
):
    """delete_model 存在しないモデルを削除"""
    json_iter = generate_dummy_model_json_iter(3)

    monkeypatch.setattr(
        "builtins.open",
        lambda *args, **kawargs: StringIO(next(json_iter)),
    )

    model_dir = TrainingDataPath(use_settings.training_data_dir).model_dir()
    await add_model(
        use_model_db_conn,
        str(model_dir / "D2D" / "Model_00001" / "20200102030405"),
    )
    await add_model(
        use_model_db_conn,
        str(model_dir / "D2D" / "Model_00002" / "20200102030405"),
    )
    await add_model(
        use_model_db_conn,
        str(model_dir / "D2D" / "Model_00001" / "20200102030406"),
    )

    delete_result = delete_model(use_model_db_conn, "Model_00003")

    assert delete_result is True

    results = get_generations(use_model_db_conn, SearchModel(start=0, limit=10))
    assert results.total == 3
    assert len(results.trainings) == 3


def test_delete_model_error(tmp_path, use_settings, use_model_error_db_conn):
    """delete_model 失敗"""
    with pytest.raises(SQLAlchemyError):
        delete_model(use_model_error_db_conn, "Model_00001")
