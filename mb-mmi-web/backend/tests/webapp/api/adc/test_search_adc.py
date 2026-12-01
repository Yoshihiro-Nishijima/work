import anyio
import orjson

from mbmmi.db.query import SearchModel, SortItem
from webapp.routers.api.adc import (
    search_adc,
)

from .adc_helpers import create_models_table, insert_model_row


def test_search_adc_returns_models(engine):
    # insert two models
    with engine.begin() as conn:
        create_models_table(conn)
        insert_model_row(conn, "m1", "ds1", lm=10)
        insert_model_row(conn, "m2", "ds2", lm=20)

        search_model = SearchModel(start=0, limit=10)
        res = anyio.run(search_adc, search_model, conn)

    # response is an ORJSONResponse; content is bytes -> decode
    body = res.body
    assert body is not None

    # ORJSONResponse stores bytes in .body; decode to dict

    data = orjson.loads(body)

    # total should be present and equal to number of models inserted
    assert "total" in data
    assert data["total"] == 2

    # models should be a list with two entries
    assert "models" in data
    assert isinstance(data["models"], list)
    assert len(data["models"]) == 2

    # check structure of first model
    m0 = data["models"][0]
    assert "modelName" in m0
    assert "datasetName" in m0
    # values should match inserted rows (modelName m1 or m2)
    assert m0["modelName"] in ("m1", "m2")


def test_search_adc_pagination_and_sort(engine):
    with engine.begin() as conn:
        create_models_table(conn)

        for i in range(1, 6):
            insert_model_row(conn, f"m{i}", f"ds{i % 2}", lm=i, created=i)

        search_model = SearchModel(
            start=1, limit=2, sort=[SortItem(field="modelName", direction="asc")]
        )

        res = anyio.run(search_adc, search_model, conn)

    data = __import__("orjson").loads(res.body)
    assert data["total"] == 5
    assert len(data["models"]) == 2
    names = [m["modelName"] for m in data["models"]]
    assert names == ["m2", "m3"]


def test_search_adc_filtering(engine):
    with engine.begin() as conn:
        create_models_table(conn)
        insert_model_row(conn, "ma", "dsX", lm=1, created=1)
        insert_model_row(conn, "mb", "dsY", lm=2, created=2)
        insert_model_row(conn, "mc", "dsX", lm=3, created=3)

        search_model = SearchModel(
            filter={
                "items": [{"field": "datasetName", "operator": "=", "value": "dsX"}],
                "logic_operator": None,
            },
            start=0,
            limit=10,
        )

        res = anyio.run(search_adc, search_model, conn)

        search_model_with_limit = SearchModel(
            filter={
                "items": [{"field": "datasetName", "operator": "=", "value": "dsX"}],
                "logicOperator": "and",
            },
            start=0,
            limit=1,
        )

        res_with_limit = anyio.run(search_adc, search_model_with_limit, conn)

    data = __import__("orjson").loads(res.body)
    assert data["total"] == 2
    assert len(data["models"]) == 2
    for m in data["models"]:
        assert m["datasetName"] == "dsX"

    data_with_limit = __import__("orjson").loads(res_with_limit.body)
    assert data_with_limit["total"] == 2
    assert len(data_with_limit["models"]) == 1
