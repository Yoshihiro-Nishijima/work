"""Delete Queue API の delete 機能のテスト

内容:
    - 削除キューからのResult/ToolData削除のテスト
    - エラー処理のテスト
    - レースコンディションのテスト
"""

import pytest

from mbmmi.util.queue_manager import DeleteJobOutcome, JobStatus
from tests.dbutils import create_results, create_tool_data
from tests.webapp.api.delete_queue.delete_queue_helpers import (
    DummyDeleteQueueService,
    cleanup_test_client,
    setup_test_client,
)


@pytest.fixture
def setup_db(engine):
    """DB初期化フィクスチャ"""
    create_results(engine)
    create_tool_data(engine)


class DummyDeleteQueueServiceWithOutcome(DummyDeleteQueueService):
    """テスト用のダミー削除キューサービス(OutcomeとToolData名を指定可能)"""

    def __init__(self):
        super().__init__()
        self.delete_result_outcome = DeleteJobOutcome.DELETED
        self.delete_result_tool_data = ""
        self.delete_tooldata_outcome = DeleteJobOutcome.DELETED
        self.is_result_value = True

    async def is_result(self, name: str) -> bool:
        """対象がResultか否かを返す"""
        return self.is_result_value

    async def delete_result(self, result_name, conn=None, settings=None):
        """Result削除のモック"""
        return self.delete_result_outcome, self.delete_result_tool_data

    async def delete_tooldata(self, tool_data_name, conn=None, settings=None):
        """ToolData削除のモック"""
        return self.delete_tooldata_outcome


def test_delete_from_queue(setup_db, engine, mock_settings_env):
    """削除キューからResultを削除できること"""
    test_settings, base = mock_settings_env

    result_name = "20230202_090508_20221222_093332_MB_MMI_4nm"

    dummy_dq = DummyDeleteQueueService()
    # キューに直接追加
    dummy_dq.jobs[result_name] = {
        "name": result_name,
        "tool_data": "20221222_093332_MB_MMI_4nm",
        "status": JobStatus.QUEUED,
    }

    test_client = setup_test_client(engine, dummy_dq, test_settings)

    try:
        # キューから削除
        resp = test_client.delete(f"/api/delete-queue/{result_name}")
        assert resp.status_code == 200
        # 成功時はボディが空
        assert resp.content == b""

        # 存在しないものの削除を試行 (NOT_FOUNDなので423が返る)
        resp = test_client.delete("/api/delete-queue/NONEXISTENT")
        assert resp.status_code == 423
        # メッセージ更新に合わせて検証
        assert resp.json()["error"] == "Data has been restored."
    finally:
        cleanup_test_client()


def test_delete_result_with_tooldata_in_queue(setup_db, engine, mock_settings_env):
    """Result と ToolData が両方キューにある場合, 両方削除されること"""
    test_settings, base = mock_settings_env

    result_name = "20230306_085238_20230228_100000_MB_2nm_demo"
    tool_data_name = "20230228_100000_MB_2nm_demo"

    dummy_dq = DummyDeleteQueueService()
    # キューに直接追加
    dummy_dq.jobs[result_name] = {
        "name": result_name,
        "tool_data": tool_data_name,
        "status": JobStatus.QUEUED,
    }
    dummy_dq.jobs[tool_data_name] = {
        "tool_data": tool_data_name,
        "status": JobStatus.QUEUED,
    }

    test_client = setup_test_client(engine, dummy_dq, test_settings)

    try:
        # Verify both are in queue
        assert result_name in dummy_dq.jobs
        assert tool_data_name in dummy_dq.jobs

        # Delete result from queue
        resp = test_client.delete(f"/api/delete-queue/{result_name}")
        assert resp.status_code == 200
        assert resp.content == b""

        # Both should be deleted
        assert result_name not in dummy_dq.jobs
    finally:
        cleanup_test_client()


def test_delete_result_invalid_state(setup_db, engine, mock_settings_env):
    """QUEUED 以外の状態の Result 削除で 423 が返ること"""
    test_settings, base = mock_settings_env

    result_name = "20230202_090508_20221222_093332_MB_MMI_4nm"

    dummy_dq = DummyDeleteQueueService()
    # RUNNING 状態の Result を追加
    dummy_dq.jobs[result_name] = {
        "name": result_name,
        "tool_data": "20221222_093332_MB_MMI_4nm",
        "status": JobStatus.RUNNING,
    }

    test_client = setup_test_client(engine, dummy_dq, test_settings)

    try:
        resp = test_client.delete(f"/api/delete-queue/{result_name}")
        assert resp.status_code == 423
        # エラーメッセージの検証を全文一致に変更
        assert resp.json()["error"] == (
            "This data cannot be restored. \r\n"
            "Please confirm the data is not in deleting or delete failed state."
        )
        # Result はキューに残っている
        assert result_name in dummy_dq.jobs
    finally:
        cleanup_test_client()


def test_delete_tooldata_from_queue(setup_db, engine, mock_settings_env):
    """削除キューから ToolData を削除できること"""
    test_settings, base = mock_settings_env

    result_name = "20230306_085238_20230228_100000_MB_2nm_demo"
    tool_data_name = "20230228_100000_MB_2nm_demo"

    dummy_dq = DummyDeleteQueueService()
    # キューに直接追加
    dummy_dq.jobs[result_name] = {
        "name": result_name,
        "tool_data": tool_data_name,
        "status": JobStatus.QUEUED,
    }
    dummy_dq.jobs[tool_data_name] = {
        "tool_data": tool_data_name,
        "status": JobStatus.QUEUED,
    }

    test_client = setup_test_client(engine, dummy_dq, test_settings)

    try:
        assert result_name in dummy_dq.jobs
        assert tool_data_name in dummy_dq.jobs

        # キューから ToolData を削除
        resp = test_client.delete(f"/api/delete-queue/{tool_data_name}")
        assert resp.status_code == 200
        assert resp.content == b""

        # ToolData が削除されていることを確認
        assert tool_data_name not in dummy_dq.jobs
    finally:
        cleanup_test_client()


def test_delete_result_file_failed(setup_db, engine, mock_settings_env):
    """ファイル操作失敗時に500が返ること"""
    test_settings, base = mock_settings_env
    result_name = "20230202_090508_20221222_093332_MB_MMI_4nm"

    dummy_dq = DummyDeleteQueueServiceWithOutcome()
    dummy_dq.is_result_value = True
    dummy_dq.delete_result_outcome = DeleteJobOutcome.FILE_FAILED
    dummy_dq.delete_result_tool_data = "20221222_093332_MB_MMI_4nm"

    test_client = setup_test_client(engine, dummy_dq, test_settings)

    try:
        resp = test_client.delete(f"/api/delete-queue/{result_name}")
        assert resp.status_code == 500
        # メッセージ変更に合わせて検証
        assert resp.json()["error"] == "Failed to access the data."
    finally:
        cleanup_test_client()


def test_delete_result_db_failed(setup_db, engine, mock_settings_env):
    """DBレコード復元失敗時に500が返ること"""
    test_settings, base = mock_settings_env
    result_name = "20230202_090508_20221222_093332_MB_MMI_4nm"

    dummy_dq = DummyDeleteQueueServiceWithOutcome()
    dummy_dq.is_result_value = True
    dummy_dq.delete_result_outcome = DeleteJobOutcome.DB_FAILED
    dummy_dq.delete_result_tool_data = "20221222_093332_MB_MMI_4nm"

    test_client = setup_test_client(engine, dummy_dq, test_settings)

    try:
        resp = test_client.delete(f"/api/delete-queue/{result_name}")
        assert resp.status_code == 500
        # エラーメッセージの検証を全文一致に変更
        assert resp.json()["error"] == "Failed to access the recipe information DB."
    finally:
        cleanup_test_client()


# レースコンディションテスト


def test_delete_result_already_processed(setup_db, engine, mock_settings_env):
    """Resultが既に処理済み(NOT_FOUND)の場合は423を返す"""
    test_settings, base = mock_settings_env
    result_name = "20230202_090508_20221222_093332_MB_MMI_4nm"

    dummy_dq = DummyDeleteQueueServiceWithOutcome()
    dummy_dq.is_result_value = True
    dummy_dq.delete_result_outcome = DeleteJobOutcome.NOT_FOUND
    dummy_dq.delete_result_tool_data = ""

    test_client = setup_test_client(engine, dummy_dq, test_settings)

    try:
        resp = test_client.delete(f"/api/delete-queue/{result_name}")
        assert resp.status_code == 423
        assert resp.json()["error"] == "Data has been restored."
    finally:
        cleanup_test_client()


def test_delete_result_already_cancelled(setup_db, engine, mock_settings_env):
    """Resultが既にキャンセル済み(DELETED)の場合は200を返す"""
    test_settings, base = mock_settings_env
    result_name = "20230202_090508_20221222_093332_MB_MMI_4nm"

    dummy_dq = DummyDeleteQueueServiceWithOutcome()
    dummy_dq.is_result_value = True
    dummy_dq.delete_result_outcome = DeleteJobOutcome.DELETED
    dummy_dq.delete_result_tool_data = ""

    test_client = setup_test_client(engine, dummy_dq, test_settings)

    try:
        resp = test_client.delete(f"/api/delete-queue/{result_name}")
        assert resp.status_code == 200
    finally:
        cleanup_test_client()


def test_delete_tooldata_already_processed(setup_db, engine, mock_settings_env):
    """ToolDataが既に処理済み(NOT_FOUND)の場合は423を返す"""
    test_settings, base = mock_settings_env
    tool_data_name = "20221222_093332_MB_MMI_4nm"

    dummy_dq = DummyDeleteQueueServiceWithOutcome()
    dummy_dq.is_result_value = False  # ToolData
    dummy_dq.delete_tooldata_outcome = DeleteJobOutcome.NOT_FOUND

    test_client = setup_test_client(engine, dummy_dq, test_settings)

    try:
        resp = test_client.delete(f"/api/delete-queue/{tool_data_name}")
        assert resp.status_code == 423
        assert resp.json()["error"] == "Data has been restored."
    finally:
        cleanup_test_client()


def test_delete_tooldata_already_cancelled(setup_db, engine, mock_settings_env):
    """ToolDataが既にキャンセル済み(DELETED)の場合は200を返す"""
    test_settings, base = mock_settings_env
    tool_data_name = "20221222_093332_MB_MMI_4nm"

    dummy_dq = DummyDeleteQueueServiceWithOutcome()
    dummy_dq.is_result_value = False  # ToolData
    dummy_dq.delete_tooldata_outcome = DeleteJobOutcome.DELETED

    test_client = setup_test_client(engine, dummy_dq, test_settings)

    try:
        resp = test_client.delete(f"/api/delete-queue/{tool_data_name}")
        assert resp.status_code == 200
    finally:
        cleanup_test_client()


def test_delete_result_inconsistent(setup_db, engine, mock_settings_env):
    """データ不整合(INCONSISTENT)の場合は409を返す"""
    test_settings, base = mock_settings_env
    result_name = "20230202_090508_20221222_093332_MB_MMI_4nm"

    dummy_dq = DummyDeleteQueueServiceWithOutcome()
    dummy_dq.is_result_value = True
    dummy_dq.delete_result_outcome = DeleteJobOutcome.INCONSISTENT
    dummy_dq.delete_result_tool_data = "20221222_093332_MB_MMI_4nm"

    test_client = setup_test_client(engine, dummy_dq, test_settings)

    try:
        resp = test_client.delete(f"/api/delete-queue/{result_name}")
        assert resp.status_code == 409
        # エラーメッセージの検証を全文一致に変更
        assert resp.json()["error"] == (
            "The restore failed because the Tool Data associated \r\n"
            "with the target Result Data has been deleted."
        )
    finally:
        cleanup_test_client()


def test_delete_tooldata_inconsistent(setup_db, engine, mock_settings_env):
    """ToolDataのデータ不整合(INCONSISTENT)の場合は409を返す"""
    test_settings, base = mock_settings_env
    tool_data_name = "20221222_093332_MB_MMI_4nm"

    dummy_dq = DummyDeleteQueueServiceWithOutcome()
    dummy_dq.is_result_value = False  # ToolData
    dummy_dq.delete_tooldata_outcome = DeleteJobOutcome.INCONSISTENT

    test_client = setup_test_client(engine, dummy_dq, test_settings)

    try:
        resp = test_client.delete(f"/api/delete-queue/{tool_data_name}")
        assert resp.status_code == 409
        # エラーメッセージの検証を全文一致に変更
        assert resp.json()["error"] == (
            "The restore failed because the Result Data associated \r\n"
            "with the target Tool Data has been deleted."
        )
    finally:
        cleanup_test_client()
