"""get_deletable_modelsメソッドのテスト"""

from io import StringIO

import pytest
from sqlalchemy.exc import SQLAlchemyError

from aiapp.model.path import TrainingDataPath
from aiapp.model.table import (
    GenerationItem,
    add_model,
    get_deletable_models,
    lock_model,
)

from .table_helper import generate_dummy_model_json_iter


@pytest.mark.anyio
async def test_get_deletable_models(
    tmp_path, use_settings, use_model_db_conn, monkeypatch
):
    """γet_deletable_models 成功"""
    json_iter = generate_dummy_model_json_iter(5)

    monkeypatch.setattr(
        "builtins.open",
        lambda *args, **kawargs: StringIO(next(json_iter)),
    )

    model_dir = TrainingDataPath(use_settings.training_data_dir).model_dir()
    model1_path = str(model_dir / "D2D" / "Model_00001" / "20200102030405")
    await add_model(use_model_db_conn, model1_path)
    model2_path = str(model_dir / "D2D" / "Model_00002" / "20200102030405")
    await add_model(use_model_db_conn, model2_path)
    model3_path = str(model_dir / "D2DB" / "Model_00003" / "20200102030406")
    await add_model(use_model_db_conn, model3_path)
    model41_path = str(model_dir / "D2DB" / "Model_00004" / "20200102030406")
    await add_model(use_model_db_conn, model41_path)
    model42_path = str(model_dir / "D2DB" / "Model_00004" / "20200102030407")
    await add_model(use_model_db_conn, model42_path)
    lock_model(use_model_db_conn, "Model_00001")
    lock_model(use_model_db_conn, "Model_00002")

    (
        deletable_model_result,
        deletable_generation_result,
        locked_model_result,
        locked_generation_result,
    ) = get_deletable_models(
        use_model_db_conn,
        [
            GenerationItem(modelName="Model_00001", generationName=""),
            GenerationItem(modelName="Model_00002", generationName="20200102030405"),
            GenerationItem(modelName="Model_00003", generationName=""),
            GenerationItem(modelName="Model_00004", generationName="20200102030406"),
            GenerationItem(modelName="Model_00005", generationName=""),
            GenerationItem(modelName="Model_00006", generationName="20200102030406"),
        ],
    )

    assert len(deletable_model_result) == 1
    assert deletable_model_result[0] == {
        "type": "D2DB",
        "modelName": "Model_00003",
        "generationName": "",
    }
    assert len(deletable_generation_result) == 1
    assert deletable_generation_result[0] == {
        "type": "D2DB",
        "modelName": "Model_00004",
        "generationName": "20200102030406",
    }
    assert len(locked_model_result) == 1
    assert locked_model_result[0] == {
        "type": "D2D",
        "modelName": "Model_00001",
        "generationName": "",
    }
    assert len(locked_generation_result) == 1
    assert locked_generation_result[0] == {
        "type": "D2D",
        "modelName": "Model_00002",
        "generationName": "20200102030405",
    }


@pytest.mark.anyio
async def test_get_models_no_model(
    tmp_path, use_settings, use_model_db_conn, monkeypatch
):
    """get_models 成功(引数が空)"""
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
    model3_path = str(model_dir / "D2D" / "Model_00003" / "20200102030406")
    await add_model(use_model_db_conn, model3_path)
    lock_model(use_model_db_conn, "Model_00001")

    (
        deletable_model_result,
        deletable_generation_result,
        locked_model_result,
        locked_generation_result,
    ) = get_deletable_models(use_model_db_conn, [])

    assert len(deletable_model_result) == 0
    assert len(deletable_generation_result) == 0
    assert len(locked_model_result) == 0
    assert len(locked_generation_result) == 0


def test_get_models_error(tmp_path, use_settings, use_model_error_db_conn):
    """get_get_deletable_models 失敗"""
    with pytest.raises(SQLAlchemyError):
        get_deletable_models(
            use_model_error_db_conn,
            [GenerationItem(modelName="Model_00001", generationName="")],
        )
