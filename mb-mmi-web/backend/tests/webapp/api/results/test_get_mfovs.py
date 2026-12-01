"""get_mfovs/get_fov APIのテスト

MFov/FOV取得APIのテストケース。
"""

import orjson
import pytest
from webapp.routers.api.results import get_fov, get_mfovs

from tests.dbutils import create_fovs, create_fovs_no_image_shift, create_mfovs
from tests.webapp.api.results.results_helper import MockHostRecipe, create_tool_data

pytestmark = pytest.mark.anyio


def test_get_mfovs(engine):
    """MFov情報を取得"""
    create_mfovs(engine)

    with engine.connect() as conn:
        response = get_mfovs(2, 3, conn)

    assert orjson.loads(response.body) == [
        {"areaNo": 10, "defectNum": 11, "mfovNo": 1, "mfovX": 6, "mfovY": 7}
    ]


def test_get_fov(tmp_path, monkeypatch, engine):
    """FOV情報を取得(画像シフトあり)"""
    create_fovs(engine)

    # get_host_recipeをモック化してC++オブジェクトのリークを防ぐ
    monkeypatch.setattr(
        "webapp.routers.api.results.get_host_recipe",
        lambda _: MockHostRecipe(),
    )

    with engine.connect() as conn:
        response = get_fov(2, 3, conn, create_tool_data(tmp_path))

    assert orjson.loads(response.body) == {
        "imageNo": 1,
        "mfovNo": 2,
        "sfovNo": 3,
        "seqNo": 4,
        "areaNo": 5,
        "chipX": 6,
        "chipY": 7,
        "sfovX": -8,
        "sfovY": -8,
        "pixelSize": 10.0,
        "scanMode": "TVx16",
        "frame": 1,
    }


def test_get_fov_no_image_shift(tmp_path, monkeypatch, engine):
    """FOV情報を取得(画像シフトなし)"""
    create_fovs_no_image_shift(engine)

    # get_host_recipeをモック化してC++オブジェクトのリークを防ぐ
    monkeypatch.setattr(
        "webapp.routers.api.results.get_host_recipe",
        lambda _: MockHostRecipe(),
    )

    with engine.connect() as conn:
        response = get_fov(2, 3, conn, create_tool_data(tmp_path))

    assert orjson.loads(response.body) == {
        "imageNo": 1,
        "mfovNo": 2,
        "sfovNo": 3,
        "seqNo": 4,
        "areaNo": 5,
        "chipX": 6,
        "chipY": 7,
        "sfovX": 8,
        "sfovY": 9,
        "pixelSize": 10.0,
        "scanMode": "TVx16",
        "frame": 1,
    }
