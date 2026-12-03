"""get_fovs APIのテスト

FOVs情報取得APIのテストケース。
"""

import json
from unittest.mock import Mock

import orjson
import pytest

from mbmmi.tool_data.path import TOOLDataPath
from tests.dbutils import create_images_get_fovs
from tests.webapp.api.results.results_helper import (
    cleanup_results_test_client,
    create_tmp_data_dir,
    setup_results_test_client,
)
from webapp.dependencies import get_tool_data_path_from_result_name

pytestmark = pytest.mark.anyio


def test_get_fovs(mock_settings_env, engine):
    """全件取得"""
    test_settings, base = mock_settings_env
    target = "20221116_153000_yamasaki_Unique001_matching"
    data_dir, _, tool_name_dir = create_tmp_data_dir(base, target)

    create_images_get_fovs(engine)

    client = setup_results_test_client(
        images_engine=engine,
        settings=test_settings,
    )

    from webapp.main import app

    app.dependency_overrides[get_tool_data_path_from_result_name] = (
        lambda: TOOLDataPath(tool_name_dir)
    )

    try:
        sort = [{"field": "imageid", "direction": "desc"}]
        response = client.get(
            f"/api/results/{target}/fovs?sort={orjson.dumps(sort).decode()}"
        )

        assert response.status_code == 200
        assert response.json()["total"] == 10

        res = response.json()
        assert res["fovs"][0]["imageid"] == 10
        assert res["fovs"][0]["mfovno"] == 1
        assert res["fovs"][0]["sfovno"] == 10
        assert res["fovs"][0]["areano"] == 1
        assert res["fovs"][0]["seqno"] == 1
        assert res["fovs"][0]["indexX"] == 0
        assert res["fovs"][0]["indexY"] == 1
        assert res["fovs"][0]["coordX"] == 3128259
        assert res["fovs"][0]["coordY"] == 7677452
        assert res["fovs"][0]["defectNum"] == 10
    finally:
        cleanup_results_test_client()


def test_get_fovs_filter(mock_settings_env, monkeypatch, engine):
    """1件取得"""
    # Mock replace_field_values
    mock_replace = Mock(side_effect=lambda x, y: x)
    monkeypatch.setattr("mbmmi.db.query.replace_field_values", mock_replace)

    test_settings, base = mock_settings_env
    target = "20221116_153000_yamasaki_Unique001_matching"
    data_dir, _, tool_name_dir = create_tmp_data_dir(base, target)

    create_images_get_fovs(engine)

    client = setup_results_test_client(
        images_engine=engine,
        settings=test_settings,
    )

    from webapp.main import app

    app.dependency_overrides[get_tool_data_path_from_result_name] = (
        lambda: TOOLDataPath(tool_name_dir)
    )

    try:
        filter_model = json.dumps(
            {
                "items": [
                    {"field": "indexX", "operator": "=", "value": 0},
                    {"field": "indexY", "operator": "=", "value": 1},
                    {"field": "coordX", "operator": ">=", "value": 3128220},
                    {"field": "coordX", "operator": "<=", "value": 3128235},
                    {"field": "coordY", "operator": ">=", "value": 7698040},
                    {"field": "coordY", "operator": "<=", "value": 7698050},
                ],
                "logicOperator": "and",
            }
        )
        sort = [{"field": "imageid", "direction": "asc"}]
        limit = 1
        response = client.get(
            f"/api/results/{target}/fovs?limit={limit}&filter={filter_model}&sort={orjson.dumps(sort).decode()}"
        )

        assert response.status_code == 200
        assert response.json()["total"] == 1

        res = response.json()
        assert res["fovs"][0]["imageid"] == 2
        assert res["fovs"][0]["mfovno"] == 1
        assert res["fovs"][0]["sfovno"] == 2
        assert res["fovs"][0]["areano"] == 1
        assert res["fovs"][0]["seqno"] == 1
        assert res["fovs"][0]["indexX"] == 0
        assert res["fovs"][0]["indexY"] == 1
        assert res["fovs"][0]["coordX"] == 3128231
        assert res["fovs"][0]["coordY"] == 7698048
        assert res["fovs"][0]["defectNum"] == 1
    finally:
        cleanup_results_test_client()


def test_get_fovs_total_with_limit(mock_settings_env, engine):
    """ページング時にtotalが全件数を返す"""
    # 準備
    test_settings, base = mock_settings_env
    target = "20221116_153000_yamasaki_Unique001_matching"
    _, _, tool_name_dir = create_tmp_data_dir(base, target)

    create_images_get_fovs(engine)

    client = setup_results_test_client(
        images_engine=engine,
        settings=test_settings,
    )

    from webapp.main import app

    app.dependency_overrides[get_tool_data_path_from_result_name] = (
        lambda: TOOLDataPath(tool_name_dir)
    )

    try:
        # 実行
        response = client.get(f"/api/results/{target}/fovs?limit=3")

        # 検証
        assert response.status_code == 200
        res = response.json()
        assert res["total"] == 10
        assert len(res["fovs"]) == 3
    finally:
        cleanup_results_test_client()
