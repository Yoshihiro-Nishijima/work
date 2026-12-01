"""delete_generationメソッドのテスト"""

from io import StringIO

import pytest
from sqlalchemy.exc import SQLAlchemyError

from aiapp.model.path import TrainingDataPath
from aiapp.model.table import add_model, delete_generation, get_generations, lock_model
from mbmmi.db.query import SearchModel

from .table_helper import generate_dummy_model_json_iter


@pytest.mark.anyio
async def test_delete_generation(
    tmp_path, use_settings, use_model_db_conn, monkeypatch
):
    """delete_generation 成功"""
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

    delete_result = delete_generation(
        use_model_db_conn, "Model_00001", "20200102030405"
    )

    assert delete_result is True

    results = get_generations(use_model_db_conn, SearchModel(start=0, limit=10))
    assert results.total == 2
    assert len(results.trainings) == 2
    model2 = results.trainings[0]
    assert model2.model_name == "Model_00002"
    assert model2.generation_name == "20200102030405"
    model1 = results.trainings[1]
    assert model1.model_name == "Model_00001"
    assert model1.generation_name == "20200102030406"


@pytest.mark.anyio
async def test_delete_generation_lock(
    tmp_path, use_settings, use_model_db_conn, monkeypatch
):
    """delete_generation ロックされているときは削除しない"""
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

    delete_result = delete_generation(
        use_model_db_conn, "Model_00001", "20200102030405"
    )

    assert delete_result is False

    results = get_generations(use_model_db_conn, SearchModel(start=0, limit=10))
    assert results.total == 3
    assert len(results.trainings) == 3


@pytest.mark.anyio
async def test_delete_generation_model(
    tmp_path, use_settings, use_model_db_conn, monkeypatch
):
    """delete_generation generationを持たないモデルは削除する"""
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

    delete_result = delete_generation(
        use_model_db_conn, "Model_00002", "20200102030405"
    )

    assert delete_result is True

    results = get_generations(use_model_db_conn, SearchModel(start=0, limit=10))
    assert results.total == 2
    assert len(results.trainings) == 2
    model2 = results.trainings[0]
    assert model2.model_name == "Model_00001"
    assert model2.generation_name == "20200102030405"
    model1 = results.trainings[1]
    assert model1.model_name == "Model_00001"
    assert model1.generation_name == "20200102030406"


@pytest.mark.anyio
async def test_delete_generation_not_exists(
    tmp_path, use_settings, use_model_db_conn, monkeypatch
):
    """delete_generation 存在しない世代を削除"""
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

    delete_result = delete_generation(
        use_model_db_conn, "Model_00002", "20200102030407"
    )

    assert delete_result is True

    results = get_generations(use_model_db_conn, SearchModel(start=0, limit=10))
    assert results.total == 3
    assert len(results.trainings) == 3


@pytest.mark.anyio
async def test_delete_generation_model_not_exists(
    tmp_path, use_settings, use_model_db_conn, monkeypatch
):
    """delete_generation 存在しないモデルを削除"""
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

    delete_result = delete_generation(
        use_model_db_conn, "Model_00003", "20200102030407"
    )

    assert delete_result is True

    results = get_generations(use_model_db_conn, SearchModel(start=0, limit=10))
    assert results.total == 3
    assert len(results.trainings) == 3


def test_delete_generation_error(tmp_path, use_settings, use_model_error_db_conn):
    """delete_generation 失敗"""
    with pytest.raises(SQLAlchemyError):
        delete_generation(use_model_error_db_conn, "Model_00001", "20200102030405")
