import time
from unittest.mock import AsyncMock

import pytest
from mbmmi.delete_queue.queue_manager import DeleteQueueService
from mbmmi.util.queue_manager import Job, JobStatus, QueueManager


@pytest.mark.anyio
async def test_get_running_jobs():
    """処理中の削除ジョブリストを取得できることをテスト。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    base_time = int(time.time())
    running_job = Job(
        name="result1",
        status=JobStatus.RUNNING,
        progress=50,
        registered_at=base_time,
    )

    qm_mock.list_jobs.return_value = [running_job]

    jobs = await service.get_running_jobs()
    assert len(jobs) == 1
    assert jobs[0].name == "result1"
    qm_mock.list_jobs.assert_called_once_with(JobStatus.RUNNING)


@pytest.mark.anyio
async def test_get_running_jobs_empty():
    """処理中のジョブがない場合は空リストを返すことをテスト。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    qm_mock.list_jobs.return_value = []

    jobs = await service.get_running_jobs()
    assert jobs == []
    qm_mock.list_jobs.assert_called_once_with(JobStatus.RUNNING)
