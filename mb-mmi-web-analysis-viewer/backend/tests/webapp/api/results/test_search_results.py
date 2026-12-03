"""search_results APIのテスト

Result検索APIのテストケース。
"""

from unittest.mock import Mock

import orjson
import pytest
from sqlalchemy import text

from mbmmi.db.query import SearchModel, SortItem
from tests.dbutils import create_results
from tests.webapp.api.results.results_helper import DummyDeleteQueueService
from webapp.routers.api.results import search_results

pytestmark = pytest.mark.anyio


async def test_search_results_all(engine):
    """全件取得 (削除キューなし)"""
    create_results(engine)

    with engine.connect() as conn:
        search_model = SearchModel(start=0, limit=10)
        dq = DummyDeleteQueueService()
        response = await search_results(search_model, conn, dq)

        res = orjson.loads(response.body)
        assert res["total"] == 9
        assert len(res["results"]) == 9
        numeric_result = next(
            result
            for result in res["results"]
            if result["name"] == "20230202_090508_20221222_093332_MB_MMI_4nm"
        )
        assert numeric_result["processTime"] == 187


async def test_search_results_process_time_null_is_present(engine):
    """processTimeがnullの場合も必須フィールドとして返す"""
    create_results(engine)
    result_name = "20230202_090508_20221222_093332_MB_MMI_4nm"
    with engine.begin() as conn:
        conn.execute(
            text("UPDATE Results SET processTime = NULL WHERE name = :name"),
            {"name": result_name},
        )

    with engine.connect() as conn:
        response = await search_results(
            SearchModel(start=0, limit=10),
            conn,
            DummyDeleteQueueService(),
        )

    res = orjson.loads(response.body)
    result = next(item for item in res["results"] if item["name"] == result_name)
    assert "processTime" in result
    assert result["processTime"] is None


def test_process_time_openapi_is_required_and_nullable():
    """Result response schemas require processTime while permitting null."""
    from webapp.main import app

    schemas = app.openapi()["components"]["schemas"]
    for schema_name in ("ResultRecord", "DeleteProgressRecord"):
        schema = schemas[schema_name]
        assert "processTime" in schema["required"]
        assert schema["properties"]["processTime"]["anyOf"] == [
            {"type": "integer"},
            {"type": "null"},
        ]


async def test_search_results_with_delete_queue(engine):
    """削除キューに含まれるResultを除外"""
    create_results(engine)

    # 削除キューに2件追加 (results.sqlの1件目と2件目)
    queued_names = {
        "20230202_090508_20221222_093332_MB_MMI_4nm",
        "20230213_115044_20221222_093332_MB_MMI_4nm",
    }

    with engine.connect() as conn:
        search_model = SearchModel(start=0, limit=10)
        dq = DummyDeleteQueueService(queued_names=queued_names)
        response = await search_results(search_model, conn, dq)

        res = orjson.loads(response.body)
        # 全9件から2件除外されて7件
        assert res["total"] == 7
        assert len(res["results"]) == 7

        # 除外された2件が含まれていないことを確認
        result_names = {r["name"] for r in res["results"]}
        assert "20230202_090508_20221222_093332_MB_MMI_4nm" not in result_names
        assert "20230213_115044_20221222_093332_MB_MMI_4nm" not in result_names


async def test_search_results_limit_with_delete_queue(engine):
    """削除キュー除外後にlimit件数調整"""
    create_results(engine)

    # 削除キューに3件追加
    queued_names = {
        "20230202_090508_20221222_093332_MB_MMI_4nm",
        "20230213_115044_20221222_093332_MB_MMI_4nm",
        "20221121_165326_20221013_153326_MB_inspection_MMI_4nm",
    }

    with engine.connect() as conn:
        # limit=5で取得
        search_model = SearchModel(start=0, limit=5)
        dq = DummyDeleteQueueService(queued_names=queued_names)
        response = await search_results(search_model, conn, dq)

        res = orjson.loads(response.body)
        # 除外後にlimit=5に調整される
        assert len(res["results"]) == 5

        # 除外された3件が含まれていないことを確認
        result_names = {r["name"] for r in res["results"]}
        for name in queued_names:
            assert name not in result_names


async def test_search_results_total_with_limit(engine):
    """ページング時にtotalが全件数を返す"""
    # 準備
    create_results(engine)
    # 全9件のResultsのうち削除キューに含まれているのは2件 ref:results.sql
    queued_names = {
        "20230202_090508_20221222_093332_MB_MMI_4nm",
        "20230213_115044_20221222_093332_MB_MMI_4nm",
        "20221121_165326_20221013_153326_MB_inspection_MMI_4nm",
    }

    with engine.connect() as conn:
        search_model = SearchModel(start=0, limit=2)
        dq = DummyDeleteQueueService(queued_names=queued_names)

        # 実行
        response = await search_results(search_model, conn, dq)

        # 検証
        res = orjson.loads(response.body)
        assert res["total"] == 7
        assert len(res["results"]) == 2


async def test_search_results_filter(monkeypatch, engine):
    """フィルタ条件での検索"""
    # Mock replace_field_values
    mock_replace = Mock(side_effect=lambda x, y: x)
    monkeypatch.setattr("mbmmi.db.query.replace_field_values", mock_replace)

    create_results(engine)

    with engine.connect() as conn:
        # toolData でフィルタ
        search_model = SearchModel(
            start=0,
            limit=10,
            filter={
                "items": [
                    {
                        "field": "toolData",
                        "operator": "=",
                        "value": "20221222_093332_MB_MMI_4nm",
                    }
                ],
                "logicOperator": "and",
            },
        )
        dq = DummyDeleteQueueService()
        response = await search_results(search_model, conn, dq)

        res = orjson.loads(response.body)
        # results.sqlで該当するのは2件
        assert res["total"] == 2
        assert len(res["results"]) == 2

        # 全て同じtoolData
        for result in res["results"]:
            assert result["toolData"] == "20221222_093332_MB_MMI_4nm"


async def test_search_results_empty(tmp_path, engine):
    """結果が0件の場合"""
    create_results(engine)

    with engine.connect() as conn:
        # 存在しないtoolDataでフィルタ
        search_model = SearchModel(
            start=0,
            limit=10,
            filter={
                "items": [
                    {
                        "field": "toolData",
                        "operator": "=",
                        "value": "NONEXISTENT",
                    }
                ],
                "logicOperator": "and",
            },
        )
        dq = DummyDeleteQueueService()
        response = await search_results(search_model, conn, dq)

        res = orjson.loads(response.body)
        assert res["total"] == 0
        assert len(res["results"]) == 0


async def test_search_results_sort_reexecuted(engine):
    """reExecuted昇順"""
    create_results(engine)

    with engine.connect() as conn:
        search_model = SearchModel(
            start=0,
            limit=10,
            sort=[
                SortItem(field="reExecuted", direction="asc"),
                SortItem(field="executionDate", direction="asc"),
            ],
        )

        response = await search_results(search_model, conn, DummyDeleteQueueService())

        # reExecuted 1以上は同列
        res = orjson.loads(response.body)
        assert res["total"] == 9
        assert res["results"][0]["reExecuted"] == 0
        assert res["results"][1]["reExecuted"] == 0
        assert res["results"][2]["reExecuted"] == 0
        assert res["results"][3]["reExecuted"] == 0
        assert res["results"][4]["reExecuted"] == 0
        assert res["results"][5]["reExecuted"] == 2
        assert res["results"][5]["executionDate"] == 1704034800
        assert res["results"][6]["reExecuted"] == 1
        assert res["results"][6]["executionDate"] == 1704121199
        assert res["results"][7]["reExecuted"] == 1
        assert res["results"][7]["executionDate"] == 1704121200
        assert res["results"][8]["reExecuted"] == 1
        assert res["results"][8]["executionDate"] == 1704207599
