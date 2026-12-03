"""common_recipe APIのテスト

common recipe取得APIのテストケース。
"""

from http import HTTPStatus

import pytest

from tests.webapp.api.results.results_helper import (
    cleanup_results_test_client,
    setup_results_test_client,
)

pytestmark = pytest.mark.anyio


def test_read_common_recipe(mock_settings_env):
    """common recipe 取得成功"""
    name = "test"

    # テスト用 RecipeCommonファイルを作成
    test_settings, _ = mock_settings_env
    result_dir = test_settings.result_path(name).as_path()
    recipe_common_path = result_dir / "recipe/mmi_common_param.json"
    recipe_common_path.parent.mkdir(parents=True, exist_ok=True)
    expect_json_str = """{
        "fileID": "MB-MMI-Common",
        "version": 1,
        "revision": 1,
        "comment": "",
        "upload": [
            {
            "enabled": false,
            "server": "",
            "defectImages": false,
            "umMarker": false
            },
            {
            "enabled": false,
            "server": "",
            "defectImages": false,
            "umMarker": false
            }
        ],
        "jobType": "Trainable D2DB",
        "design": {
            "enabled": true,
            "designType": "Imported",
            "designData": "20240604_mmi_test",
            "cellName": "",
            "offsetX": 0.0,
            "offsetY": 0.0,
            "designLayer": [
            {
                "layerID": 0,
                "type": "Target",
                "tone": "Clear",
                "process": "Normal",
                "layers": [
                {
                    "layerNo": 0,
                    "dataType": 1,
                    "filterDilationX": 10,
                    "filterDilationY": -10
                }
                ]
            }
            ],
            "manualLayout": {
            "tone": "Clear",
            "category": "Hole",
            "sizeX": 10.0,
            "sizeY": 10.0,
            "pitchX": 25.0,
            "pitchY": 25.0,
            "shiftX": 12.5,
            "shiftY": 12.5
            }
        }
    }"""
    recipe_common_path.write_text(expect_json_str)

    client = setup_results_test_client(settings=test_settings)

    try:
        response = client.get(f"/api/results/{name}/recipe/common")
        assert response.text == expect_json_str
    finally:
        cleanup_results_test_client()


def test_read_common_recipe_not_found(mock_settings_env):
    """common recipe ファイル未存在"""
    name = "test"

    test_settings, _ = mock_settings_env
    result_dir = test_settings.result_path(name).as_path()
    result_dir.mkdir(parents=True, exist_ok=True)

    client = setup_results_test_client(settings=test_settings)

    try:
        response = client.get(f"/api/results/{name}/recipe/common")
        assert response.status_code == HTTPStatus.NOT_FOUND
    finally:
        cleanup_results_test_client()
