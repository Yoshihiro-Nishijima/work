# ruff: noqa: SLF001
import time
from unittest.mock import AsyncMock

import pytest
from mbmmi.delete_queue.queue_manager import DeleteQueueService
from mbmmi.util.queue_manager import (
    Job,
    JobStatus,
    QueueManager,
)


@pytest.mark.anyio
async def test_get_last_result_by_tool_data():
    """スコア最大の Result が取得できることをテスト。

    list_jobsはスコア昇順でソートされているため、
    リストの最後にあるtoolDataに紐づくResultがスコア最大として選ばれる。
    """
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
    result3 = Job(
        name="result3",
        status=JobStatus.QUEUED,
        progress=0,
        registered_at=base_time + 50,
        resource_snapshot={"name": "result3", "toolData": "td2"},  # 別のToolData
    )
    result2 = Job(
        name="result2",
        status=JobStatus.QUEUED,
        progress=0,
        registered_at=base_time + 100,
        resource_snapshot={"name": "result2", "toolData": "td1"},
    )

    # list_jobsはスコア昇順でソート済み。result2が最後のtd1関連Result
    qm_mock.list_jobs.return_value = [result1, result3, result2]

    latest = await service._get_last_result_by_tool_data("td1")
    assert latest == "result2"


@pytest.mark.anyio
async def test_get_last_result_by_tool_data_no_result():
    """関連 Result がない場合は None を返すことをテスト。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    qm_mock.list_jobs.return_value = []

    latest = await service._get_last_result_by_tool_data("td1")
    assert latest is None


@pytest.mark.anyio
async def test_get_last_result_ignores_non_queued():
    """QUEUED 状態でない Result は無視されることをテスト。

    list_jobs(status=JobStatus.QUEUED)はQUEUED状態のジョブのみを返すため、
    RUNNING等の他の状態のジョブは自動的に除外される。
    """
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    base_time = int(time.time())
    # result1 は RUNNING なので list_jobs(status=JobStatus.QUEUED) には含まれない
    result2 = Job(
        name="result2",
        status=JobStatus.QUEUED,
        progress=0,
        registered_at=base_time,
        resource_snapshot={"name": "result2", "toolData": "td1"},
    )

    # list_jobs(status=JobStatus.QUEUED) は QUEUED のみ返す
    qm_mock.list_jobs.return_value = [result2]

    latest = await service._get_last_result_by_tool_data("td1")
    assert latest == "result2"
