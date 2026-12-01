import time
from unittest.mock import AsyncMock

import pytest
from mbmmi.db.query import SearchModel
from mbmmi.delete_queue.queue_manager import DeleteQueueService
from mbmmi.util.queue_manager import Job, JobStatus, QueueManager


@pytest.mark.anyio
async def test_search_empty():
    """キューが空の場合、空リストが返されることをテスト。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    qm_mock.list_jobs.return_value = []

    model = SearchModel(filter=None, start=0, limit=10)
    results = await service.search(model)
    assert results == []


@pytest.mark.anyio
async def test_search_with_jobs():
    """キューにジョブがある場合、一覧が返されることをテスト。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    base_time = int(time.time())
    job1 = Job(
        name="result1",
        status=JobStatus.QUEUED,
        progress=0,
        registered_at=base_time,
        resource_snapshot={
            "name": "result1",
            "toolData": "td1",
            "status": 0,
        },
    )

    job1.idx = 1

    qm_mock.list_jobs.return_value = [job1]
    qm_mock.get_resource_snapshot.return_value = {
        "name": "result1",
        "toolData": "td1",
        "status": 0,
    }

    model = SearchModel(filter=None, start=0, limit=10)
    results = await service.search(model)

    assert len(results) == 1
    assert results[0]["idx"] == 1
    assert results[0]["deleteStatus"] == JobStatus.QUEUED.value
    assert results[0]["name"] == "result1"
