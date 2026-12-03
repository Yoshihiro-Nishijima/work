from unittest.mock import AsyncMock

import pytest
from mbmmi.delete_queue.queue_manager import DeleteQueueService
from mbmmi.util.queue_manager import QueueManager, RetryJobOutcome


@pytest.mark.anyio
async def test_retry_success():
    """失敗した Result/ToolData を再キューできることをテスト。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    qm_mock.retry_job.return_value = RetryJobOutcome.QUEUED

    outcome = await service.retry("result1")
    assert outcome == RetryJobOutcome.QUEUED
    qm_mock.retry_job.assert_called_once_with("result1")


@pytest.mark.anyio
async def test_retry_not_found():
    """存在しないジョブを retry した場合に NOT_FOUND を返すことをテスト。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    qm_mock.retry_job.return_value = RetryJobOutcome.NOT_FOUND

    outcome = await service.retry("nonexistent")
    assert outcome == RetryJobOutcome.NOT_FOUND
    qm_mock.retry_job.assert_called_once_with("nonexistent")


@pytest.mark.anyio
async def test_retry_invalid_state():
    """失敗状態でないジョブを retry した場合に INVALID_STATE を返すことをテスト。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    qm_mock.retry_job.return_value = RetryJobOutcome.INVALID_STATE

    outcome = await service.retry("result1")
    assert outcome == RetryJobOutcome.INVALID_STATE
    qm_mock.retry_job.assert_called_once_with("result1")
