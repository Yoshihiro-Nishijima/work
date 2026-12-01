import time

import pytest
from mbmmi.util.queue_manager import Job, JobStatus
from webapp.tasks.delete_job import (
    _run_delete_result,
    _run_delete_tooldata,
    watch_delete_job,
)


class DummyDeleteQueueService:
    """DeleteQueueServiceのモック"""

    def __init__(self):
        self.completed = []
        self.failed = []

    async def complete(self, name: str) -> bool:
        self.completed.append(name)
        return True

    async def fail(self, name: str, error_message: str) -> bool:
        self.failed.append((name, error_message))
        return True


@pytest.mark.anyio
async def test_run_delete_result_success(tmp_path, monkeypatch):
    """Result削除が正常に完了することをテスト"""
    from unittest.mock import AsyncMock, MagicMock

    result_dir = tmp_path / "result"
    result_dir.mkdir()
    result_name = "result1"
    trash_dir = result_dir / "trash"
    trash_dir.mkdir()
    (trash_dir / result_name).mkdir()

    # Monkeypatch settings
    class DummySettings:
        def __init__(self):
            self.data_db = "unused-db-path"
            self.result_dir = result_dir
            self.mmi_data_command = "mb-mmi-data"

        def result_trash_path(self, name):
            return self.result_dir / "trash" / name

    def fake_get_settings():
        return DummySettings()

    monkeypatch.setattr("webapp.tasks.delete_job.get_settings", fake_get_settings)

    # delete_trash関数をモック
    mock_delete_trash = AsyncMock(return_value=MagicMock(returncode=0))
    monkeypatch.setattr("webapp.tasks.delete_job.delete_trash", mock_delete_trash)

    dq = DummyDeleteQueueService()

    # 削除実行
    await _run_delete_result(dq, result_name)

    # delete_trashが呼ばれたことを確認
    mock_delete_trash.assert_called_once()
    # completeが呼ばれたことを確認
    assert result_name in dq.completed


@pytest.mark.anyio
async def test_run_delete_result_directory_not_exist(tmp_path, monkeypatch):
    """Resultディレクトリが存在しない場合でもfailが呼ばれることをテスト"""
    from unittest.mock import AsyncMock, MagicMock

    result_dir = tmp_path / "result"
    result_dir.mkdir()
    trash_dir = result_dir / "trash"
    trash_dir.mkdir()
    result_name = "result_missing"

    class DummySettings:
        def __init__(self):
            self.data_db = "unused-db-path"
            self.result_dir = result_dir
            self.mmi_data_command = "mb-mmi-data"

        def result_trash_path(self, name):
            return self.result_dir / "trash" / name

    def fake_get_settings():
        return DummySettings()

    monkeypatch.setattr("webapp.tasks.delete_job.get_settings", fake_get_settings)

    # delete_trashが失敗を返す
    mock_delete_trash = AsyncMock(
        return_value=MagicMock(returncode=1, stderr=b"Directory not found")
    )
    monkeypatch.setattr("webapp.tasks.delete_job.delete_trash", mock_delete_trash)

    dq = DummyDeleteQueueService()

    # 削除実行
    await _run_delete_result(dq, result_name)

    # failが呼ばれたことを確認
    assert len(dq.failed) == 1
    assert dq.failed[0][0] == result_name


@pytest.mark.anyio
async def test_run_delete_tooldata_success(tmp_path, monkeypatch):
    """ToolData削除が正常に完了することをテスト"""
    from unittest.mock import AsyncMock, MagicMock

    tool_data_dir = tmp_path / "tool_data"
    tool_data_dir.mkdir()
    tool_data_name = "td1"
    (tool_data_dir / tool_data_name).mkdir()

    class DummySettings:
        def __init__(self):
            self.data_db = "unused-db-path"
            self.tool_dir = tool_data_dir
            self.mmi_data_command = "mb-mmi-data"

        def tool_data_trash_path(self, name):
            return self.tool_dir / name

    def fake_get_settings():
        return DummySettings()

    monkeypatch.setattr("webapp.tasks.delete_job.get_settings", fake_get_settings)

    # delete_trash関数をモック
    mock_delete_trash = AsyncMock(return_value=MagicMock(returncode=0))
    monkeypatch.setattr("webapp.tasks.delete_job.delete_trash", mock_delete_trash)

    dq = DummyDeleteQueueService()

    # 削除実行
    await _run_delete_tooldata(dq, tool_data_name)

    # delete_trashが呼ばれたことを確認
    mock_delete_trash.assert_called_once()
    # completeが呼ばれたことを確認
    assert tool_data_name in dq.completed


@pytest.mark.anyio
async def test_run_delete_tooldata_directory_not_exist(tmp_path, monkeypatch):
    """ToolDataディレクトリが存在しない場合でもfailが呼ばれることをテスト"""
    from unittest.mock import AsyncMock, MagicMock

    tool_data_dir = tmp_path / "tool_data"
    tool_data_dir.mkdir()
    tool_data_name = "td_missing"

    class DummySettings:
        def __init__(self):
            self.data_db = "unused-db-path"
            self.tool_dir = tool_data_dir
            self.mmi_data_command = "mb-mmi-data"

        def tool_data_trash_path(self, name):
            return self.tool_dir / name

    def fake_get_settings():
        return DummySettings()

    monkeypatch.setattr("webapp.tasks.delete_job.get_settings", fake_get_settings)

    # delete_trashが失敗を返す
    mock_delete_trash = AsyncMock(
        return_value=MagicMock(returncode=1, stderr=b"Directory not found")
    )
    monkeypatch.setattr("webapp.tasks.delete_job.delete_trash", mock_delete_trash)

    dq = DummyDeleteQueueService()

    # 削除実行
    await _run_delete_tooldata(dq, tool_data_name)

    # failが呼ばれたことを確認
    assert len(dq.failed) == 1
    assert dq.failed[0][0] == tool_data_name


@pytest.mark.anyio
async def test_run_delete_result_fail_on_error(tmp_path, monkeypatch):
    """Result削除中にエラーが発生した場合にfailが呼ばれることをテスト"""
    from unittest.mock import AsyncMock, MagicMock

    result_dir = tmp_path / "result"
    result_dir.mkdir()
    result_name = "result1"
    trash_dir = result_dir / "trash"
    trash_dir.mkdir()
    (trash_dir / result_name).mkdir()

    class DummySettings:
        def __init__(self):
            self.data_db = "unused-db-path"
            self.result_dir = result_dir
            self.mmi_data_command = "mb-mmi-data"

        def result_trash_path(self, name):
            return self.result_dir / "trash" / name

    def fake_get_settings():
        return DummySettings()

    monkeypatch.setattr("webapp.tasks.delete_job.get_settings", fake_get_settings)

    # delete_trashでエラーを返す
    mock_delete_trash = AsyncMock(
        return_value=MagicMock(returncode=1, stderr=b"Failed to remove directory")
    )
    monkeypatch.setattr("webapp.tasks.delete_job.delete_trash", mock_delete_trash)

    dq = DummyDeleteQueueService()

    # 削除実行
    await _run_delete_result(dq, result_name)

    # failが呼ばれたことを確認
    assert len(dq.failed) == 1
    assert dq.failed[0][0] == result_name
    # completeは呼ばれていないことを確認
    assert result_name not in dq.completed


@pytest.mark.anyio
async def test_run_delete_tooldata_fail_on_error(tmp_path, monkeypatch):
    """ToolData削除中にエラーが発生した場合にfailが呼ばれることをテスト"""
    from unittest.mock import AsyncMock, MagicMock

    tool_data_dir = tmp_path / "tool_data"
    tool_data_dir.mkdir()
    tool_data_name = "td1"
    (tool_data_dir / tool_data_name).mkdir()

    class DummySettings:
        def __init__(self):
            self.data_db = "unused-db-path"
            self.tool_dir = tool_data_dir
            self.mmi_data_command = "mb-mmi-data"

        def tool_data_trash_path(self, name):
            return self.tool_dir / name

    def fake_get_settings():
        return DummySettings()

    monkeypatch.setattr("webapp.tasks.delete_job.get_settings", fake_get_settings)

    # delete_trashでエラーを返す
    mock_delete_trash = AsyncMock(
        return_value=MagicMock(returncode=1, stderr=b"Failed to remove directory")
    )
    monkeypatch.setattr("webapp.tasks.delete_job.delete_trash", mock_delete_trash)

    dq = DummyDeleteQueueService()

    # 削除実行
    await _run_delete_tooldata(dq, tool_data_name)

    # failが呼ばれたことを確認
    assert len(dq.failed) == 1
    assert dq.failed[0][0] == tool_data_name
    # completeは呼ばれていないことを確認
    assert tool_data_name not in dq.completed


@pytest.mark.anyio
async def test_watch_delete_job_running_jobs(tmp_path, monkeypatch):
    """watch_delete_job が実行中ジョブを処理することをテスト"""
    result_dir = tmp_path / "result"
    tool_data_dir = tmp_path / "tool_data"
    result_dir.mkdir()
    tool_data_dir.mkdir()

    result_name = "result1"
    tool_data_name = "td1"
    result_trash_dir = result_dir / "trash"
    result_trash_dir.mkdir()
    (result_trash_dir / result_name).mkdir()
    (tool_data_dir / tool_data_name).mkdir()

    # Settings mock
    class DummySettings:
        def __init__(self):
            self.data_db = "unused-db-path"
            self.result_dir = result_dir
            self.tool_dir = tool_data_dir
            self.mmi_data_command = "mb-mmi-data"

        def result_trash_path(self, name):
            return self.result_dir / "trash" / name

        def tool_data_trash_path(self, name):
            return self.tool_dir / name

    def fake_get_settings():
        return DummySettings()

    monkeypatch.setattr("webapp.tasks.delete_job.get_settings", fake_get_settings)

    # DeleteQueueService mock
    call_count = {"count": 0}

    async def mock_get_running_jobs():
        # 実行中ジョブを返す
        return [
            Job(
                name=result_name,
                status=JobStatus.RUNNING,
                progress=0,
                registered_at=int(time.time()),
                resource_snapshot={"name": result_name, "toolData": "td_parent"},
            ),
            Job(
                name=tool_data_name,
                status=JobStatus.RUNNING,
                progress=0,
                registered_at=int(time.time()),
                resource_snapshot={"toolData": tool_data_name},
            ),
        ]

    async def mock_start(should_stop):
        # 2回目の呼び出しで終了
        call_count["count"] += 1
        if call_count["count"] >= 2:
            # 無限ループを終了させるため例外を投げる
            raise KeyboardInterrupt
        return None

    class MockDeleteQueueService:
        def __init__(self):
            from unittest.mock import AsyncMock

            self._qm = AsyncMock()
            self._qm.isAvailable.return_value = True

        async def get_running_jobs(self):
            return await mock_get_running_jobs()

        async def start(self, should_stop):
            return await mock_start(should_stop)

        async def complete(self, name):
            return True

        async def fail(self, name, error_message):
            return True

    def mock_dqs_init(*args, **kwargs):
        return MockDeleteQueueService()

    monkeypatch.setattr("webapp.tasks.delete_job.DeleteQueueService", mock_dqs_init)

    # delete_trash関数をモック
    from unittest.mock import AsyncMock, MagicMock

    mock_delete_trash = AsyncMock(return_value=MagicMock(returncode=0))
    monkeypatch.setattr("webapp.tasks.delete_job.delete_trash", mock_delete_trash)

    # テスト実行
    try:
        await watch_delete_job()
    except KeyboardInterrupt:
        pass

    # delete_trashが呼ばれたことを確認
    assert mock_delete_trash.call_count == 2  # result1とtd1の2回

    # ディレクトリが削除されないことを確認 (モックなので実際には削除されない)
    # 実際にファイル削除をテストしたい場合はdelete_trashをモックせずにテストするべき
    # ここでは削除処理が正しく呼ばれることを確認する


@pytest.mark.anyio
async def test_watch_delete_job_unavailable_returns_early(monkeypatch):
    """Redis が利用不可なら watch_delete_job が終了することをテスト"""
    from unittest.mock import AsyncMock

    # Arrange: 準備
    class DummyQM:
        async def isAvailable(self) -> bool:
            return False

    class MockDeleteQueueService:
        def __init__(self):
            self._qm = DummyQM()
            self.get_running_jobs = AsyncMock()
            self.start = AsyncMock()

    mock_service = MockDeleteQueueService()
    monkeypatch.setattr(
        "webapp.tasks.delete_job.DeleteQueueService",
        lambda: mock_service,
    )

    # Act: 実行
    await watch_delete_job()

    # Assert: 検証
    assert mock_service.get_running_jobs.call_count == 0
    assert mock_service.start.call_count == 0
