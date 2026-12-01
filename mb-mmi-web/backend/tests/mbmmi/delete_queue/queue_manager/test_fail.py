from unittest.mock import AsyncMock

import pytest
from mbmmi.delete_queue.queue_manager import DeleteQueueService
from mbmmi.util.queue_manager import QueueManager


@pytest.mark.anyio
async def test_fail_success():
    """Result/ToolData を失敗状態に更新できることをテスト。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    qm_mock.fail_job.return_value = True
    error_message = "Disk full error"

    result = await service.fail("result1", error_message)
    assert result is True
    qm_mock.fail_job.assert_called_once_with("result1", error_message)


@pytest.mark.anyio
async def test_fail_with_empty_message():
    """空のエラーメッセージでも失敗状態に更新できることをテスト。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    qm_mock.fail_job.return_value = True

    result = await service.fail("result1", "")
    assert result is True
    qm_mock.fail_job.assert_called_once_with("result1", "")


@pytest.mark.anyio
async def test_fail_nonexistent_job():
    """存在しないジョブを fail した場合に False を返すことをテスト。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    qm_mock.fail_job.return_value = False

    result = await service.fail("nonexistent", "error")
    assert result is False
    qm_mock.fail_job.assert_called_once_with("nonexistent", "error")
