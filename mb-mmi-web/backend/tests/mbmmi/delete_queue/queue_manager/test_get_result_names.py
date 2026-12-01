import time
from unittest.mock import AsyncMock

import pytest
from mbmmi.delete_queue.queue_manager import DeleteQueueService
from mbmmi.util.queue_manager import Job, JobStatus, QueueManager


@pytest.mark.anyio
async def test_get_result_names_with_multiple_results():
    """複数の Result 名を取得できることをテスト。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    base_time = int(time.time())
    result1 = Job(
        name="result1",
        status=JobStatus.QUEUED,
        progress=0,
        registered_at=base_time,
        resource_snapshot={"name": "result1", "toolData": "td1"},
    )
    result2 = Job(
        name="result2",
        status=JobStatus.QUEUED,
        progress=0,
        registered_at=base_time + 10,
        resource_snapshot={"name": "result2", "toolData": "td1"},
    )
    result3 = Job(
        name="result3",
        status=JobStatus.QUEUED,
        progress=0,
        registered_at=base_time + 20,
        resource_snapshot={"name": "result3", "toolData": "td2"},  # 別のToolData
    )

    qm_mock.list_jobs.return_value = [result1, result2, result3]

    result_names = await service.get_result_names("td1")
    assert result_names == {"result1", "result2"}


@pytest.mark.anyio
async def test_get_result_names_with_all_results():
    """ToolData未指定で全ての Result 名を取得できることをテスト。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    base_time = int(time.time())
    result1 = Job(
        name="result1",
        status=JobStatus.QUEUED,
        progress=0,
        registered_at=base_time,
        resource_snapshot={"name": "result1", "toolData": "td1"},
    )
    result2 = Job(
        name="result2",
        status=JobStatus.QUEUED,
        progress=0,
        registered_at=base_time + 10,
        resource_snapshot={"name": "result2", "toolData": "td1"},
    )
    result3 = Job(
        name="result3",
        status=JobStatus.QUEUED,
        progress=0,
        registered_at=base_time + 20,
        resource_snapshot={"name": "result3", "toolData": "td2"},  # 別のToolData
    )

    qm_mock.list_jobs.return_value = [result1, result2, result3]

    result_names = await service.get_result_names()
    assert result_names == {"result1", "result2", "result3"}


@pytest.mark.anyio
async def test_get_result_names_no_results():
    """関連 Result がない場合は空 set を返すことをテスト。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    qm_mock.list_jobs.return_value = []

    result_names = await service.get_result_names("td1")
    assert result_names == set()


@pytest.mark.anyio
async def test_get_result_names_only_other_tooldata():
    """別の ToolData に紐づく Result のみがある場合は空 set を返すことをテスト。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    base_time = int(time.time())
    result1 = Job(
        name="result1",
        status=JobStatus.QUEUED,
        progress=0,
        registered_at=base_time,
        resource_snapshot={"name": "result1", "toolData": "td2"},
    )

    qm_mock.list_jobs.return_value = [result1]

    result_names = await service.get_result_names("td1")
    assert result_names == set()


@pytest.mark.anyio
async def test_get_result_names_ignores_missing_name():
    """resource_snapshot に name がない Job は無視されることをテスト。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    base_time = int(time.time())
    result1 = Job(
        name="result1",
        status=JobStatus.QUEUED,
        progress=0,
        registered_at=base_time,
        resource_snapshot={"name": "result1", "toolData": "td1"},
    )
    # name フィールドが無い Job
    invalid_job = Job(
        name="td1",
        status=JobStatus.QUEUED,
        progress=0,
        registered_at=base_time + 5,
        resource_snapshot={"toolData": "td1"},  # name が無い
    )

    qm_mock.list_jobs.return_value = [result1, invalid_job]

    result_names = await service.get_result_names("td1")
    assert result_names == {"result1"}


@pytest.mark.anyio
async def test_get_result_names_ignores_none_snapshot():
    """resource_snapshot が None の Job は無視されることをテスト。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    base_time = int(time.time())
    result1 = Job(
        name="result1",
        status=JobStatus.QUEUED,
        progress=0,
        registered_at=base_time,
        resource_snapshot={"name": "result1", "toolData": "td1"},
    )
    # resource_snapshot が None
    invalid_job = Job(
        name="invalid",
        status=JobStatus.QUEUED,
        progress=0,
        registered_at=base_time + 5,
        resource_snapshot=None,
    )

    qm_mock.list_jobs.return_value = [result1, invalid_job]

    result_names = await service.get_result_names("td1")
    assert result_names == {"result1"}
