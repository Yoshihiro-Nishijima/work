# ruff: noqa: SLF001
from unittest.mock import AsyncMock

import pytest
from mbmmi.delete_queue.queue_manager import DeleteQueueService
from mbmmi.util.queue_manager import (
    Job,
    QueueManager,
)


@pytest.mark.anyio
async def test_get_job_exists():
    """ジョブが存在する場合、ジョブオブジェクトを返すことをテスト"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    # ジョブが存在する場合
    mock_job = AsyncMock(spec=Job)
    qm_mock.get_job.return_value = mock_job

    result = await service.get_job("test_name")
    assert result is not None
    qm_mock.get_job.assert_called_once_with("test_name")


@pytest.mark.anyio
async def test_get_job_not_exists():
    """ジョブが存在しない場合、None を返すことをテスト"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    # ジョブが存在しない場合
    qm_mock.get_job.return_value = None

    result = await service.get_job("test_name")
    assert result is None
    qm_mock.get_job.assert_called_once_with("test_name")
