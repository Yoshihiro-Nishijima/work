"""get_d2db_latest_generationsメソッドのテスト"""

from datetime import datetime
from io import StringIO

import pytest
from sqlalchemy.exc import SQLAlchemyError

from aiapp.model.path import TrainingDataPath
from aiapp.model.table import (
    add_model,
    get_d2db_latest_generations,
    set_model_to_cancel,
    set_model_to_error,
    set_model_to_finished,
    set_model_to_processing,
)
from mbmmi.db.query import FilterItem, FilterModel, SearchModel, SortItem

from .table_helper import generate_dummy_model_json_iter


@pytest.mark.anyio
async def test_get_d2db_latest_generations(
    tmp_path, use_settings, use_model_db_conn, monkeypatch
):
    """get_d2db_latest_generations 成功"""
    json_iter = generate_dummy_model_json_iter(15)

    monkeypatch.setattr(
        "builtins.open",
        lambda *args, **kawargs: StringIO(next(json_iter)),
    )

    model_dir = TrainingDataPath(use_settings.training_data_dir).model_dir()

    model_1_1_path = str(model_dir / "D2DB" / "Model_00001" / "20200102030405")
    await add_model(use_model_db_conn, model_1_1_path)
    set_model_to_finished(use_model_db_conn, "Model_00001", "20200102030405", 0)
    # 実行待ちのモデルは取得対象外
    model_1_2_path = str(model_dir / "D2DB" / "Model_00001" / "20200102030406")
    await add_model(use_model_db_conn, model_1_2_path)

    model_2_1_path = str(model_dir / "D2DB" / "Model_00002" / "20200102030405")
    await add_model(use_model_db_conn, model_2_1_path)
    set_model_to_finished(use_model_db_conn, "Model_00002", "20200102030405", 0)
    # 実行中のモデルは取得対象外
    model_2_2_path = str(model_dir / "D2DB" / "Model_00002" / "20200102030406")
    await add_model(use_model_db_conn, model_2_2_path)
    set_model_to_processing(
        use_model_db_conn, "Model_00002", "20200102030406", datetime.now().timestamp()
    )

    # 条件から外れるため取得対象外
    model_3_1_path = str(model_dir / "D2DB" / "Model_00003" / "20200102030405")
    await add_model(use_model_db_conn, model_3_1_path)
    set_model_to_finished(use_model_db_conn, "Model_00003", "20200102030405", 0)
    model_3_2_path = str(model_dir / "D2DB" / "Model_00003" / "20200102030406")
    await add_model(use_model_db_conn, model_3_2_path)
    set_model_to_finished(use_model_db_conn, "Model_00003", "20200102030406", 0)

    model_4_1_path = str(model_dir / "D2DB" / "Model_00004" / "20200102030405")
    await add_model(use_model_db_conn, model_4_1_path)
    set_model_to_finished(use_model_db_conn, "Model_00004", "20200102030405", 0)
    model_4_2_path = str(model_dir / "D2DB" / "Model_00004" / "20200102030406")
    await add_model(use_model_db_conn, model_4_2_path)
    set_model_to_finished(use_model_db_conn, "Model_00004", "20200102030406", 0)

    # 取得対象データ
    model_5_1_path = str(model_dir / "D2DB" / "Model_00005" / "20200102030405")
    await add_model(use_model_db_conn, model_5_1_path)
    set_model_to_finished(use_model_db_conn, "Model_00005", "20200102030405", 0)
    model_5_2_path = str(model_dir / "D2DB" / "Model_00005" / "20200102030406")
    await add_model(use_model_db_conn, model_5_2_path)
    set_model_to_finished(use_model_db_conn, "Model_00005", "20200102030406", 0)

    model_6_1_path = str(model_dir / "D2DB" / "Model_00006" / "20200102030405")
    await add_model(use_model_db_conn, model_6_1_path)
    set_model_to_finished(use_model_db_conn, "Model_00006", "20200102030405", 0)
    model_6_2_path = str(model_dir / "D2DB" / "Model_00006" / "20200102030406")
    await add_model(use_model_db_conn, model_6_2_path)
    set_model_to_error(
        use_model_db_conn,
        "Model_00006",
        "20200102030406",
        0,
        "error",
    )

    model_7_1_path = str(model_dir / "D2DB" / "Model_00007" / "20200102030405")
    await add_model(use_model_db_conn, model_7_1_path)
    set_model_to_finished(use_model_db_conn, "Model_00007", "20200102030405", 0)
    model_7_2_path = str(model_dir / "D2DB" / "Model_00007" / "20200102030406")
    await add_model(use_model_db_conn, model_7_2_path)
    set_model_to_cancel(use_model_db_conn, "Model_00007", "20200102030406", 0, "error")

    # D2Dは取得対象外
    model8_path = str(model_dir / "D2D" / "Model_00008" / "20200102030405")
    await add_model(use_model_db_conn, model8_path)
    set_model_to_error(use_model_db_conn, "Model_00008", "20200102030405", 0, "", 0)

    results = get_d2db_latest_generations(
        use_model_db_conn,
        SearchModel(
            start=0,
            limit=10,
            filter=FilterModel(
                items=[
                    FilterItem(field="modelName", operator="!=", value="Model_00004"),
                    FilterItem(field="modelName", operator="!=", value="Model_00003"),
                ],
                logicOperator="and",
            ),
            sort=[
                SortItem(field="generationName", direction="desc"),
                SortItem(field="modelName", direction="asc"),
            ],
        ),
    )

    assert results.total == 5
    assert len(results.trainings) == 5

    model5 = results.trainings[0]
    assert model5.model_name == "Model_00005"
    assert model5.generation_name == "20200102030406"
    model6 = results.trainings[1]
    assert model6.model_name == "Model_00006"
    assert model6.generation_name == "20200102030406"
    model7 = results.trainings[2]
    assert model7.model_name == "Model_00007"
    assert model7.generation_name == "20200102030406"
    model6 = results.trainings[3]
    assert model6.model_name == "Model_00001"
    assert model6.generation_name == "20200102030405"
    model7 = results.trainings[4]
    assert model7.model_name == "Model_00002"
    assert model7.generation_name == "20200102030405"

    results_limit = get_d2db_latest_generations(
        use_model_db_conn,
        SearchModel(
            start=2,
            limit=1,
            filter=FilterModel(
                items=[
                    FilterItem(field="modelName", operator="!=", value="Model_00004"),
                    FilterItem(field="modelName", operator="!=", value="Model_00003"),
                ],
                logicOperator="and",
            ),
            sort=[
                SortItem(field="generationName", direction="desc"),
                SortItem(field="modelName", direction="asc"),
            ],
        ),
    )

    assert results_limit.total == 5
    assert len(results_limit.trainings) == 1
    model7_limit = results_limit.trainings[0]
    assert model7_limit.model_name == "Model_00007"
    assert model7_limit.generation_name == "20200102030406"


def test_get_d2db_finished_generations_error(
    tmp_path, use_settings, use_model_error_db_conn
):
    """get_d2db_finished_generations 失敗"""
    with pytest.raises(SQLAlchemyError):
        get_d2db_latest_generations(
            use_model_error_db_conn, SearchModel(start=0, limit=10)
        )
