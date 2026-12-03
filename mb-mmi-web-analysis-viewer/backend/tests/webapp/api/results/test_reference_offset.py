"""reference_offset APIのテスト

reference offsetの取得APIのテストケース。
"""

import pytest
from webapp.routers.api.results import RefType

from tests.webapp.api.results.results_helper import (
    cleanup_results_test_client,
    setup_results_test_client,
)

pytestmark = pytest.mark.anyio


def test_get_reference_offset(mock_settings_env):
    """reference offset 取得成功"""
    name = "test"
    mfov_no = 1
    sfov_no = 2
    ref_type = RefType.ref1

    test_settings, _ = mock_settings_env
    result_dir = test_settings.result_path(name).as_path()
    json_path = result_dir / "0000001/002.json"
    json_path.parent.mkdir(parents=True, exist_ok=True)
    json_path.write_bytes(b'{ "adr": { "shift": [100, 200] } }')

    client = setup_results_test_client(settings=test_settings)

    try:
        response = client.get(
            f"/api/results/{name}/{mfov_no}/{sfov_no}/{ref_type}/offset"
        )

        # 正常応答
        assert response.status_code == 200
        # オフセットが取得できること
        res = response.json()
        assert res["x"] == 100
        assert res["y"] == 200
    finally:
        cleanup_results_test_client()


def test_get_reference_offset_invalid_ref_type():
    """reference offset 失敗(ImageType不正)"""
    name = "test"
    mfov_no = 1
    sfov_no = 2
    ref_type = "Result"

    client = setup_results_test_client()

    try:
        response = client.get(
            f"/api/results/{name}/{mfov_no}/{sfov_no}/{ref_type}/offset"
        )

        # 不正リクエスト応答
        assert response.status_code == 422
    finally:
        cleanup_results_test_client()
