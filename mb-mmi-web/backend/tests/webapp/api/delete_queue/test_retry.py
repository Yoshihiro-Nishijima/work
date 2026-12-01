"""Delete Queue API の retry 機能のテスト

内容:
    - 失敗したジョブのリトライのテスト
"""

from mbmmi.util.queue_manager import JobStatus

from tests.dbutils import create_results
from tests.webapp.api.delete_queue.delete_queue_helpers import (
    DummyDeleteQueueService,
    cleanup_test_client,
    setup_test_client,
)


def test_retry_success(engine):
    """失敗状態のジョブのリトライが成功すること"""
    create_results(engine)

    dummy_dq = DummyDeleteQueueService()

    # 失敗ジョブを追加
    dummy_dq.jobs["R1"] = {
        "name": "R1",
        "tool_data": "TD1",
        "status": JobStatus.FAILED,
    }

    test_client = setup_test_client(engine, dummy_dq)

    try:
        resp = test_client.post("/api/delete-queue/R1/retry")
        assert resp.status_code == 200
        # ステータスが QUEUED に変更されたことを確認
        assert dummy_dq.jobs["R1"]["status"] == JobStatus.QUEUED
    finally:
        cleanup_test_client()


def test_retry_not_found(engine):
    """存在しないジョブのリトライで404が返ること"""
    create_results(engine)

    dummy_dq = DummyDeleteQueueService()
    test_client = setup_test_client(engine, dummy_dq)

    try:
        resp = test_client.post("/api/delete-queue/NONEXISTENT/retry")
        assert resp.status_code == 404
    finally:
        cleanup_test_client()


def test_retry_invalid_state(engine):
    """失敗状態以外のジョブのリトライで423が返ること"""
    create_results(engine)

    dummy_dq = DummyDeleteQueueService()

    # 失敗ではない(QUEUED)ジョブを追加
    dummy_dq.jobs["R1"] = {
        "name": "R1",
        "tool_data": "TD1",
        "status": JobStatus.QUEUED,
    }

    test_client = setup_test_client(engine, dummy_dq)

    try:
        resp = test_client.post("/api/delete-queue/R1/retry")
        assert resp.status_code == 423
        # ステータスが変化しないことを確認
        assert dummy_dq.jobs["R1"]["status"] == JobStatus.QUEUED
    finally:
        cleanup_test_client()
