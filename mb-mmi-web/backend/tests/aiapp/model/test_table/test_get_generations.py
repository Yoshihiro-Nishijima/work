"""get_generationsメソッドのテスト"""

from datetime import datetime
from io import StringIO

import pytest
from sqlalchemy.exc import SQLAlchemyError

from aiapp.model.path import TrainingDataPath
from aiapp.model.table import add_model, get_generations, lock_model
from mbmmi.db.query import FilterItem, FilterModel, SearchModel, SortItem

from .table_helper import generate_dummy_model_json_iter


@pytest.mark.anyio
async def test_get_generations(tmp_path, use_settings, use_model_db_conn, monkeypatch):
    """get_generations 検索条件なし"""
    json_iter = generate_dummy_model_json_iter(3)

    monkeypatch.setattr(
        "builtins.open",
        lambda *args, **kawargs: StringIO(next(json_iter)),
    )

    model_dir = TrainingDataPath(use_settings.training_data_dir).model_dir()
    model1_path = str(model_dir / "D2D" / "Model_00001" / "20200102030405")
    await add_model(use_model_db_conn, model1_path)
    model2_path = str(model_dir / "D2D" / "Model_00002" / "20200102030405")
    await add_model(use_model_db_conn, model2_path)
    model3_path = str(model_dir / "D2D" / "Model_00001" / "20200102030406")
    await add_model(use_model_db_conn, model3_path)
    lock_model(use_model_db_conn, "Model_00001")

    results = get_generations(use_model_db_conn, SearchModel(start=0, limit=10))

    assert results.total == 3
    assert len(results.trainings) == 3

    model1 = results.trainings[0]
    assert model1.model_name == "Model_00001"
    assert model1.generation_name == "20200102030405"
    assert model1.type == "D2D"
    assert model1.execution_date == datetime(2020, 1, 2, 3, 4, 5).timestamp()
    assert model1.dir_path == model1_path
    assert model1.lock == 1

    model2 = results.trainings[1]
    assert model2.model_name == "Model_00002"
    assert model2.generation_name == "20200102030405"
    assert model2.type == "D2D"
    assert model2.execution_date == datetime(2020, 1, 2, 3, 4, 5).timestamp()
    assert model2.dir_path == model2_path
    assert model2.lock == 0

    model3 = results.trainings[2]
    assert model3.model_name == "Model_00001"
    assert model3.generation_name == "20200102030406"
    assert model3.type == "D2D"
    assert model3.execution_date == datetime(2020, 1, 2, 3, 4, 6).timestamp()
    assert model3.dir_path == model3_path
    assert model3.lock == 1


@pytest.mark.anyio
async def test_get_generations_with_search_model(
    tmp_path, use_settings, use_model_db_conn, monkeypatch
):
    """get_generations 検索条件あり"""
    json_iter = generate_dummy_model_json_iter(3)

    monkeypatch.setattr(
        "builtins.open",
        lambda *args, **kawargs: StringIO(next(json_iter)),
    )

    model_dir = TrainingDataPath(use_settings.training_data_dir).model_dir()
    model1_path = str(model_dir / "D2D" / "Model_00001" / "20200102030405")
    await add_model(use_model_db_conn, model1_path)
    model2_path = str(model_dir / "D2D" / "Model_00002" / "20200102030405")
    await add_model(use_model_db_conn, model2_path)
    model3_path = str(model_dir / "D2D" / "Model_00001" / "20200102030406")
    await add_model(use_model_db_conn, model3_path)

    results = get_generations(
        use_model_db_conn,
        SearchModel(
            start=0,
            limit=10,
            filter=FilterModel(
                items=[FilterItem(field="modelName", operator="=", value="Model_00001")]
            ),
            sort=[SortItem(field="executionDate", direction="desc")],
        ),
    )

    assert results.total == 2
    assert len(results.trainings) == 2

    model3 = results.trainings[0]
    assert model3.model_name == "Model_00001"
    assert model3.generation_name == "20200102030406"
    assert model3.type == "D2D"
    assert model3.execution_date == datetime(2020, 1, 2, 3, 4, 6).timestamp()
    assert model3.dir_path == model3_path
    assert model3.lock == 0

    model1 = results.trainings[1]
    assert model1.model_name == "Model_00001"
    assert model1.generation_name == "20200102030405"
    assert model1.type == "D2D"
    assert model1.execution_date == datetime(2020, 1, 2, 3, 4, 5).timestamp()
    assert model1.dir_path == model1_path
    assert model1.lock == 0


@pytest.mark.anyio
async def test_get_generations_with_search_model_and(
    tmp_path, use_settings, use_model_db_conn, monkeypatch
):
    """get_generations 検索条件あり(and)"""
    json_iter = generate_dummy_model_json_iter(3)

    monkeypatch.setattr(
        "builtins.open",
        lambda *args, **kawargs: StringIO(next(json_iter)),
    )

    model_dir = TrainingDataPath(use_settings.training_data_dir).model_dir()
    model1_path = str(model_dir / "D2D" / "Model_00001" / "20200102030405")
    await add_model(use_model_db_conn, model1_path)
    model2_path = str(model_dir / "D2D" / "Model_00002" / "20200102030405")
    await add_model(use_model_db_conn, model2_path)
    model3_path = str(model_dir / "D2D" / "Model_00001" / "20200102030406")
    await add_model(use_model_db_conn, model3_path)

    results = get_generations(
        use_model_db_conn,
        SearchModel(
            start=0,
            limit=10,
            filter=FilterModel(
                items=[
                    FilterItem(field="modelName", operator="=", value="Model_00001"),
                    FilterItem(
                        field="generationName", operator="=", value="20200102030405"
                    ),
                ],
                logicOperator="and",
            ),
            sort=[SortItem(field="executionDate", direction="desc")],
        ),
    )

    assert results.total == 1
    assert len(results.trainings) == 1

    model1 = results.trainings[0]
    assert model1.model_name == "Model_00001"
    assert model1.generation_name == "20200102030405"
    assert model1.type == "D2D"
    assert model1.execution_date == datetime(2020, 1, 2, 3, 4, 5).timestamp()
    assert model1.dir_path == model1_path
    assert model1.lock == 0


@pytest.mark.anyio
async def test_get_generations_with_search_model_or(
    tmp_path, use_settings, use_model_db_conn, monkeypatch
):
    """get_generations 検索条件あり(or)"""
    json_iter = generate_dummy_model_json_iter(4)

    monkeypatch.setattr(
        "builtins.open",
        lambda *args, **kawargs: StringIO(next(json_iter)),
    )

    model_dir = TrainingDataPath(use_settings.training_data_dir).model_dir()
    model1_path = str(model_dir / "D2D" / "Model_00001" / "20200102030405")
    await add_model(use_model_db_conn, model1_path)
    model2_path = str(model_dir / "D2D" / "Model_00002" / "20200102030405")
    await add_model(use_model_db_conn, model2_path)
    model3_path = str(model_dir / "D2D" / "Model_00001" / "20200102030406")
    await add_model(use_model_db_conn, model3_path)
    model4_path = str(model_dir / "D2D" / "Model_00002" / "20200102030406")
    await add_model(use_model_db_conn, model4_path)

    results = get_generations(
        use_model_db_conn,
        SearchModel(
            start=0,
            limit=10,
            filter=FilterModel(
                items=[
                    FilterItem(field="modelName", operator="=", value="Model_00001"),
                    FilterItem(
                        field="generationName", operator="=", value="20200102030405"
                    ),
                ],
                logicOperator="or",
            ),
            sort=[
                SortItem(field="executionDate", direction="desc"),
                SortItem(field="modelName", direction="asc"),
            ],
        ),
    )

    assert results.total == 3
    assert len(results.trainings) == 3

    model3 = results.trainings[0]
    assert model3.model_name == "Model_00001"
    assert model3.generation_name == "20200102030406"
    assert model3.type == "D2D"
    assert model3.execution_date == datetime(2020, 1, 2, 3, 4, 6).timestamp()
    assert model3.dir_path == model3_path
    assert model3.lock == 0

    model1 = results.trainings[1]
    assert model1.model_name == "Model_00001"
    assert model1.generation_name == "20200102030405"
    assert model1.type == "D2D"
    assert model1.execution_date == datetime(2020, 1, 2, 3, 4, 5).timestamp()
    assert model1.dir_path == model1_path
    assert model1.lock == 0

    model2 = results.trainings[2]
    assert model2.model_name == "Model_00002"
    assert model2.generation_name == "20200102030405"
    assert model2.type == "D2D"
    assert model2.execution_date == datetime(2020, 1, 2, 3, 4, 5).timestamp()
    assert model2.dir_path == model2_path
    assert model2.lock == 0


def test_get_generations_error(tmp_path, use_settings, use_model_error_db_conn):
    """get_generations 失敗"""
    with pytest.raises(SQLAlchemyError):
        get_generations(use_model_error_db_conn, SearchModel(start=0, limit=10))
