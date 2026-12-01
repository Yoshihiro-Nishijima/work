"""Delete Queue API の get_last_result_tooldata 機能のテスト

内容:
    - 最終Result判定によるToolData追加のテスト
"""

from mbmmi.util.queue_manager import JobStatus

from tests.dbutils import create_results
from tests.webapp.api.delete_queue.delete_queue_helpers import (
    DummyDeleteQueueService,
    cleanup_test_client,
    setup_test_client,
)


def test_get_last_result_tooldata_all_results_selected(engine):
    """指定された Result が ToolData の全 Result の場合, その ToolData を返す"""
    create_results(engine)

    # tests/dbutils/result.sql で '20221222_093332_MB_MMI_4nm' を持つのは2件
    all_result_names = [
        "20230202_090508_20221222_093332_MB_MMI_4nm",
        "20230213_115044_20221222_093332_MB_MMI_4nm",
    ]

    dummy_dq = DummyDeleteQueueService()
    test_client = setup_test_client(engine, dummy_dq)

    try:
        resp = test_client.post(
            "/api/delete-queue/last-result-tooldata",
            json={"names": all_result_names},
        )
        assert resp.status_code == 200
        data = resp.json()
        # 全 Result が指定されているので, ToolData が返される
        assert "20221222_093332_MB_MMI_4nm" in data
    finally:
        cleanup_test_client()


def test_get_last_result_tooldata_partial_results_not_in_queue(engine):
    """一部の Result のみ指定し, 残りが削除キューにない場合, 空リストを返す"""
    create_results(engine)

    # 一部の Result のみ指定 ('20221222_093332_MB_MMI_4nm' は2件のうち1件のみ)
    partial_result_names = [
        "20230202_090508_20221222_093332_MB_MMI_4nm",
    ]

    dummy_dq = DummyDeleteQueueService()
    test_client = setup_test_client(engine, dummy_dq)

    try:
        resp = test_client.post(
            "/api/delete-queue/last-result-tooldata",
            json={"names": partial_result_names},
        )
        assert resp.status_code == 200
        data = resp.json()
        # 残りの Result が削除キューにないので, 空リスト
        assert data == []
    finally:
        cleanup_test_client()


def test_get_last_result_tooldata_partial_results_all_in_queue(engine):
    """一部の Result のみ指定し, 残りが全て削除キューにある場合, ToolData を返す"""
    create_results(engine)

    # 一部の Result のみ指定
    selected_names = [
        "20230202_090508_20221222_093332_MB_MMI_4nm",
    ]

    # 残りの Result を削除キューに追加('20221222_093332_MB_MMI_4nm' のもう1件)
    remaining_names = [
        "20230213_115044_20221222_093332_MB_MMI_4nm",
    ]

    dummy_dq = DummyDeleteQueueService()
    # 削除キューに残りの Result を追加
    for name in remaining_names:
        dummy_dq.jobs[name] = {
            "name": name,
            "tool_data": "20221222_093332_MB_MMI_4nm",
            "status": JobStatus.QUEUED,
        }

    test_client = setup_test_client(engine, dummy_dq)

    try:
        resp = test_client.post(
            "/api/delete-queue/last-result-tooldata",
            json={"names": selected_names},
        )
        assert resp.status_code == 200
        data = resp.json()
        # 残りの Result が全て削除キューにあるので, ToolData が返される
        assert "20221222_093332_MB_MMI_4nm" in data
    finally:
        cleanup_test_client()


def test_get_last_result_tooldata_empty_names(engine):
    """空の名前リストの場合, 空リストを返す"""
    create_results(engine)

    dummy_dq = DummyDeleteQueueService()
    test_client = setup_test_client(engine, dummy_dq)

    try:
        resp = test_client.post(
            "/api/delete-queue/last-result-tooldata", json={"names": []}
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data == []
    finally:
        cleanup_test_client()


def test_get_last_result_tooldata_nonexistent_names(engine):
    """存在しない Result 名の場合, 空リストを返す"""
    create_results(engine)

    dummy_dq = DummyDeleteQueueService()
    test_client = setup_test_client(engine, dummy_dq)

    try:
        resp = test_client.post(
            "/api/delete-queue/last-result-tooldata",
            json={"names": ["NONEXISTENT_RESULT"]},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data == []
    finally:
        cleanup_test_client()
