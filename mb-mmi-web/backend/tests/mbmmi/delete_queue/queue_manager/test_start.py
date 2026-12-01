import time
from unittest.mock import AsyncMock

import pytest
from mbmmi.delete_queue.queue_manager import DeleteQueueService
from mbmmi.util.queue_manager import Job, JobStatus, QueueManager


@pytest.mark.anyio
async def test_start_success():
    """キューから次の待機ジョブを取得して開始できることをテスト。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    base_time = int(time.time())
    job = Job(
        name="result1",
        status=JobStatus.RUNNING,
        progress=0,
        registered_at=base_time,
        started_at=base_time,
    )

    qm_mock.get_and_start_job.return_value = job

    def should_stop():
        return False

    result = await service.start(should_stop)
    assert result is not None
    assert result.name == "result1"
    assert result.status == JobStatus.RUNNING
    qm_mock.get_and_start_job.assert_called_once_with(should_stop)


@pytest.mark.anyio
async def test_start_no_job():
    """待機ジョブがない場合は None を返すことをテスト。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    qm_mock.get_and_start_job.return_value = None

    def should_stop():
        return False

    result = await service.start(should_stop)
    assert result is None
    qm_mock.get_and_start_job.assert_called_once_with(should_stop)


@pytest.mark.anyio
async def test_start_with_stop_condition():
    """停止条件で終了した場合は None を返すことをテスト。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    qm_mock.get_and_start_job.return_value = None

    def should_stop():
        return True

    result = await service.start(should_stop)
    assert result is None
    qm_mock.get_and_start_job.assert_called_once_with(should_stop)
