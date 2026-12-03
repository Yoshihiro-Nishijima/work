"""add_modelメソッドのテスト"""

import pathlib
from datetime import datetime
from io import StringIO

import pytest

from aiapp.model.path import TrainingDataPath
from aiapp.model.table import add_model, get_generations
from mbmmi.db.query import SearchModel

from .table_helper import generate_dummy_model_json_iter


@pytest.mark.anyio
async def test_add_model(tmp_path, use_settings, use_model_db_conn, monkeypatch):
    json_iter = generate_dummy_model_json_iter(3)

    monkeypatch.setattr(
        "builtins.open",
        lambda *args, **kawargs: StringIO(next(json_iter)),
    )

    model_dir = TrainingDataPath(use_settings.training_data_dir).model_dir()

    # 新規モデル追加
    model1_path = str(model_dir / "D2D" / "Model_00001" / "20200102030405")
    await add_model(use_model_db_conn, model1_path)
    results = get_generations(use_model_db_conn, SearchModel(start=0, limit=10))
    assert results.total == 1
    assert len(results.trainings) == 1
    model1 = results.trainings[0]
    assert model1.model_name == "Model_00001"
    assert model1.generation_name == "20200102030405"
    assert model1.type == "D2D"
    assert model1.execution_date == datetime(2020, 1, 2, 3, 4, 5).timestamp()
    assert model1.dir_path == model1_path
    assert model1.lock == 0
    assert model1.status == 0
    assert model1.job_type == "Trainable D2D"
    assert model1.process_time == 0
    assert model1.image_num == 4
    assert model1.recipe == "ev-5-T-D2D"
    assert model1.result_name == "yyyymmdd_hhmmss_test_tool"

    # 別モデル追加
    model2_path = str(model_dir / "D2D" / "Model_00002" / "20200102030405")
    await add_model(use_model_db_conn, model2_path)
    results = get_generations(use_model_db_conn, SearchModel(start=0, limit=10))
    assert results.total == 2
    assert len(results.trainings) == 2
    model2 = results.trainings[1]
    assert model2.model_name == "Model_00002"
    assert model2.generation_name == "20200102030405"
    assert model2.type == "D2D"
    assert model2.execution_date == datetime(2020, 1, 2, 3, 4, 5).timestamp()
    assert model2.dir_path == model2_path
    assert model2.lock == 0
    assert model1.status == 0
    assert model1.job_type == "Trainable D2D"
    assert model1.process_time == 0
    assert model1.image_num == 4
    assert model1.recipe == "ev-5-T-D2D"
    assert model1.result_name == "yyyymmdd_hhmmss_test_tool"

    # 既存モデルに別世代追加
    model3_path = str(model_dir / "D2D" / "Model_00001" / "20200102030406")
    await add_model(use_model_db_conn, model3_path)
    results = get_generations(use_model_db_conn, SearchModel(start=0, limit=10))
    assert results.total == 3
    assert len(results.trainings) == 3
    model3 = results.trainings[2]
    assert model3.model_name == "Model_00001"
    assert model3.generation_name == "20200102030406"
    assert model3.type == "D2D"
    assert model3.execution_date == datetime(2020, 1, 2, 3, 4, 6).timestamp()
    assert model3.dir_path == model3_path
    assert model3.lock == 0
    assert model1.status == 0
    assert model1.job_type == "Trainable D2D"
    assert model1.process_time == 0
    assert model1.image_num == 4
    assert model1.recipe == "ev-5-T-D2D"
    assert model1.result_name == "yyyymmdd_hhmmss_test_tool"


@pytest.mark.anyio
async def test_add_model_exists(tmp_path, use_settings, use_model_db_conn, monkeypatch):
    """add_model 既存のモデルを追加"""
    json_iter = generate_dummy_model_json_iter(3)

    monkeypatch.setattr(
        "builtins.open",
        lambda *args, **kawargs: StringIO(next(json_iter)),
    )

    async def read_cli_log_mock(path):
        assert path == pathlib.Path(f"{model1_path}/log/training_cli.log")
        return (None, 80, "File read error", 3)

    monkeypatch.setattr("aiapp.model.cli_log.read_cli_log", read_cli_log_mock)

    model_dir = TrainingDataPath(use_settings.training_data_dir).model_dir()

    # 新規モデル追加
    model1_path = str(model_dir / "D2D" / "Model_00001" / "20200102030405")
    await add_model(use_model_db_conn, model1_path, True)
    results = get_generations(use_model_db_conn, SearchModel(start=0, limit=10))
    assert results.total == 1
    assert len(results.trainings) == 1
    model1 = results.trainings[0]
    assert model1.model_name == "Model_00001"
    assert model1.generation_name == "20200102030405"
    assert model1.type == "D2D"
    assert model1.execution_date == datetime(2020, 1, 2, 3, 4, 5).timestamp()
    assert model1.dir_path == model1_path
    assert model1.lock == 0
    assert model1.status == 3
    assert model1.job_type == "Trainable D2D"
    assert model1.process_time == 80
    assert model1.error == "File read error"
    assert model1.image_num == 4
    assert model1.recipe == "ev-5-T-D2D"
    assert model1.result_name == "yyyymmdd_hhmmss_test_tool"


@pytest.mark.anyio
async def test_add_model_db_error(
    tmp_path, use_settings, use_model_db_conn, monkeypatch
):
    """add_model_db 失敗"""
    json_iter = generate_dummy_model_json_iter(1)

    monkeypatch.setattr(
        "builtins.open",
        lambda *args, **kawargs: StringIO(next(json_iter)),
    )

    with pytest.raises(IndexError):
        await add_model(use_model_db_conn, "")
    results = get_generations(use_model_db_conn, SearchModel(start=0, limit=10))
    assert results.total == 0
    assert len(results.trainings) == 0
