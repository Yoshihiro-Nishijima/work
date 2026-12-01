"""re_upload APIのテスト

re-uploadエンドポイントのテストケース。
"""

import pytest
from anyio import run_process
from webapp.routers.api.results import re_upload

from tests.webapp.api.results.results_helper import (
    cleanup_results_test_client,
    setup_results_test_client,
)

pytestmark = pytest.mark.anyio


def test_re_upload():
    """re_upload 成功"""

    async def run_true():
        return await run_process("true", check=False)

    client = setup_results_test_client()

    # re_uploadをモック化
    from webapp.main import app

    app.dependency_overrides[re_upload] = run_true

    try:
        response = client.post(
            "/api/results/20221116_153000_yama_Unique001_matching/re-upload/1"
        )

        assert response.status_code == 200
        assert response.text == ""
    finally:
        cleanup_results_test_client()


def test_re_upload_fail():
    """re_upload 失敗"""

    async def run_fail(name: str, idx: int):
        return await run_process(["echo", f"{name}&{idx + 10}"], check=False)

    client = setup_results_test_client()

    # re_uploadをモック化
    from webapp.main import app

    app.dependency_overrides[re_upload] = run_fail

    try:
        response = client.post(
            "/api/results/20221116_153000_yama_Unique001_matching/re-upload/1"
        )

        assert response.status_code == 200
        assert response.text == "20221116_153000_yama_Unique001_matching&11"
    finally:
        cleanup_results_test_client()
