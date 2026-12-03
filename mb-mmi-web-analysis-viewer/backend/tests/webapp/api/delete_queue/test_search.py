"""Delete Queue API の search 機能のテスト

内容:
    - 削除キューの検索機能のテスト
"""

from unittest.mock import patch

from mbmmi.util.queue_manager import JobStatus

from tests.dbutils import create_results, create_tool_data
from tests.webapp.api.delete_queue.delete_queue_helpers import (
    DummyDeleteQueueService,
    cleanup_test_client,
    setup_test_client,
)


@patch("webapp.routers.api.delete_queue._check_restorable")
def test_search_delete_queue(mock_check_restorable, engine, mock_settings_env):
    """削除キューの検索が成功すること(restorable=True)"""
    create_results(engine)
    create_tool_data(engine)

    test_settings, base = mock_settings_env

    result_name1 = "20230202_090508_20221222_093332_MB_MMI_4nm"
    result_name2 = "20230213_115044_20221222_093332_MB_MMI_4nm"
    tool_data_name = "20221222_093332_MB_MMI_4nm"

    dummy_dq = DummyDeleteQueueService()
    # キューに直接追加
    dummy_dq.jobs[result_name1] = {
        "name": result_name1,
        "tool_data": tool_data_name,
        "status": JobStatus.QUEUED,
    }
    dummy_dq.jobs[result_name2] = {
        "name": result_name2,
        "tool_data": tool_data_name,
        "status": JobStatus.QUEUED,
    }
    dummy_dq.jobs[tool_data_name] = {
        "tool_data": tool_data_name,
        "status": JobStatus.QUEUED,
    }

    # _check_restorable をモックして常にTrueを返す
    mock_check_restorable.return_value = True

    test_client = setup_test_client(engine, dummy_dq, test_settings)

    try:
        # 検索
        resp = test_client.post(
            "/api/delete-queue/search",
            json={"filter": None, "start": 0, "limit": 10},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["total"] >= 2
        for item in data["results"]:
            assert item["restorable"] is True
    finally:
        cleanup_test_client()


@patch("webapp.routers.api.delete_queue._check_restorable")
def test_search_delete_queue_restorable_false(
    mock_check_restorable, engine, mock_settings_env
):
    """削除キューの検索が成功すること(restorable=False)"""
    create_results(engine)
    create_tool_data(engine)

    test_settings, base = mock_settings_env

    result_name1 = "20230202_090508_20221222_093332_MB_MMI_4nm"
    tool_data_name = "20221222_093332_MB_MMI_4nm"

    dummy_dq = DummyDeleteQueueService()
    dummy_dq.jobs[result_name1] = {
        "name": result_name1,
        "tool_data": tool_data_name,
        "status": JobStatus.QUEUED,
    }

    # _check_restorable をモックして常にFalseを返す
    mock_check_restorable.return_value = False

    test_client = setup_test_client(engine, dummy_dq, test_settings)

    try:
        resp = test_client.post(
            "/api/delete-queue/search",
            json={"filter": None, "start": 0, "limit": 10},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert len(data["results"]) > 0
        for item in data["results"]:
            assert item["restorable"] is False
    finally:
        cleanup_test_client()
