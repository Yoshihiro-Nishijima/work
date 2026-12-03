from unittest.mock import AsyncMock

import pytest
from mbmmi.delete_queue.queue_manager import DeleteQueueService
from mbmmi.util.queue_manager import QueueManager


@pytest.mark.anyio
async def test_complete_success():
    """Result/ToolData を正常に完了できることをテスト。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    qm_mock.complete_job.return_value = True

    result = await service.complete("result1")
    assert result is True
    qm_mock.complete_job.assert_called_once_with("result1")


@pytest.mark.anyio
async def test_complete_failure():
    """存在しない名前で complete を呼んだ場合に False を返すことをテスト。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    qm_mock.complete_job.return_value = False

    result = await service.complete("nonexistent")
    assert result is False
    qm_mock.complete_job.assert_called_once_with("nonexistent")
