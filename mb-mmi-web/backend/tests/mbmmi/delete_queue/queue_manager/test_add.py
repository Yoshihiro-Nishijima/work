from unittest.mock import AsyncMock

import pytest
from mbmmi.delete_queue.queue_manager import DeleteQueueService
from mbmmi.util.queue_manager import QueueManager


@pytest.mark.anyio
async def test_add_results_only():
    """Result のみを追加できることをテスト。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    # Result データ作成 (dict 形式)
    result1 = {
        "name": "result1",
        "toolData": "td1",
        "status": 0,
        "executionDate": 123456,
        "reExecuted": 0,
        "class": "class1",
        "idw": "idw1",
        "idp": "idp1",
        "recipe": "recipe1",
        "port": "port1",
        "slotNo": 1,
        "lotID": "lot1",
        "processID": "proc1",
        "jobType": "MATCHING",
        "operator": "op1",
        "imageNum": 100,
        "hasDesign": 0,
        "diskSize": 1000000,
        "isLocked": 0,
    }
    result2 = {
        "name": "result2",
        "toolData": "td1",
        "status": 0,
        "executionDate": 123457,
        "reExecuted": 0,
        "class": "class1",
        "idw": "idw1",
        "idp": "idp1",
        "recipe": "recipe1",
        "port": "port1",
        "slotNo": 1,
        "lotID": "lot1",
        "processID": "proc1",
        "jobType": "MATCHING",
        "operator": "op1",
        "imageNum": 100,
        "hasDesign": 0,
        "diskSize": 1000000,
        "isLocked": 0,
    }

    qm_mock.add_job.return_value = True

    fail_names = await service.add([result2, result1], None)
    assert fail_names == []
    assert qm_mock.add_job.call_count == 2

    # 呼び出し順序を確認
    calls = qm_mock.add_job.call_args_list

    # Result(executionDate昇順)
    assert calls[0][0][0] == "result1"  # executionDate: 123456
    assert calls[1][0][0] == "result2"  # executionDate: 123457


@pytest.mark.anyio
async def test_add_results_with_tool_data():
    """Result と ToolData を追加できることをテスト。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    result = {
        "name": "result1",
        "toolData": "td1",
        "status": 0,
        "executionDate": 123456,
        "reExecuted": 0,
        "class": "class1",
        "idw": "idw1",
        "idp": "idp1",
        "recipe": "recipe1",
        "port": "port1",
        "slotNo": 1,
        "lotID": "lot1",
        "processID": "proc1",
        "jobType": "MATCHING",
        "operator": "op1",
        "imageNum": 100,
        "hasDesign": 0,
        "diskSize": 1000000,
        "isLocked": 0,
    }

    tool_data = {
        "name": "td1",
        "executionDate": 123456,
        "class": "class1",
        "idw": "idw1",
        "idp": "idp1",
        "recipe": "recipe1",
        "port": "port1",
        "slotNo": 1,
        "lotID": "lot1",
        "processID": "proc1",
        "operator": "op1",
        "imageNum": 100,
        "comment": "test",
        "diskSize": 1000000,
        "isLocked": 0,
    }

    qm_mock.add_job.return_value = True

    fail_names = await service.add([result], [tool_data])
    assert fail_names == []
    assert qm_mock.add_job.call_count == 2

    # 呼び出し順序を確認
    calls = qm_mock.add_job.call_args_list

    # ToolData, Result の順序
    assert calls[0][0][0] == "td1"  # executionDate: 123456
    assert calls[1][0][0] == "result1"  # executionDate: 123456


@pytest.mark.anyio
async def test_add_results_with_multiple_tool_data():
    """Result と 複数の ToolData を追加できることをテスト。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    result = {
        "name": "result1",
        "toolData": "td1",
        "status": 0,
        "executionDate": 123456,
        "reExecuted": 0,
        "class": "class1",
        "idw": "idw1",
        "idp": "idp1",
        "recipe": "recipe1",
        "port": "port1",
        "slotNo": 1,
        "lotID": "lot1",
        "processID": "proc1",
        "jobType": "MATCHING",
        "operator": "op1",
        "imageNum": 100,
        "hasDesign": 0,
        "diskSize": 1000000,
        "isLocked": 0,
    }

    tool_data_list = [
        {
            "name": "td2",
            "executionDate": 123457,
            "class": "class1",
            "idw": "idw1",
            "idp": "idp1",
            "recipe": "recipe1",
            "port": "port1",
            "slotNo": 1,
            "lotID": "lot1",
            "processID": "proc1",
            "operator": "op1",
            "imageNum": 100,
            "comment": "test",
            "diskSize": 1000000,
            "isLocked": 0,
        },
        {
            "name": "td1",
            "executionDate": 123456,
            "class": "class1",
            "idw": "idw1",
            "idp": "idp1",
            "recipe": "recipe1",
            "port": "port1",
            "slotNo": 1,
            "lotID": "lot1",
            "processID": "proc1",
            "operator": "op1",
            "imageNum": 100,
            "comment": "test",
            "diskSize": 1000000,
            "isLocked": 0,
        },
    ]

    qm_mock.add_job.return_value = True

    fail_names = await service.add([result], tool_data_list)
    assert fail_names == []
    assert qm_mock.add_job.call_count == 3

    # 呼び出し順序を確認
    calls = qm_mock.add_job.call_args_list

    # ToolData(executionDate昇順), Result の順序
    assert calls[0][0][0] == "td1"  # executionDate: 123456
    assert calls[1][0][0] == "td2"  # executionDate: 123457
    assert calls[2][0][0] == "result1"  # executionDate: 123456


@pytest.mark.anyio
async def test_add_with_failure():
    """追加に失敗した場合、失敗したジョブ名が返されることをテスト。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    result1 = {
        "name": "result1",
        "toolData": "td1",
        "status": 0,
        "executionDate": 123456,
        "reExecuted": 0,
        "class": "class1",
        "idw": "idw1",
        "idp": "idp1",
        "recipe": "recipe1",
        "port": "port1",
        "slotNo": 1,
        "lotID": "lot1",
        "processID": "proc1",
        "jobType": "MATCHING",
        "operator": "op1",
        "imageNum": 100,
        "hasDesign": 0,
        "diskSize": 1000000,
        "isLocked": 0,
    }

    # result1 は失敗
    qm_mock.add_job.return_value = False

    fail_names = await service.add([result1], None)
    assert fail_names == ["result1"]


@pytest.mark.anyio
async def test_add_skip_results_when_tool_data_fails():
    """ToolDataの追加に失敗した場合、Resultが追加されないことをテスト"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    result = {
        "name": "result1",
        "toolData": "td1",
        "executionDate": 1000100,
        "status": 0,
        "reExecuted": 0,
        "class": "class1",
        "idw": "idw1",
        "idp": "idp1",
        "recipe": "recipe1",
        "port": "port1",
        "slotNo": 1,
        "lotID": "lot1",
        "processID": "proc1",
        "jobType": "MATCHING",
        "operator": "op1",
        "imageNum": 100,
        "hasDesign": 0,
        "diskSize": 1000000,
        "isLocked": 0,
    }

    tool_data = {
        "name": "td1",
        "executionDate": 1000100,
        "class": "class1",
        "idw": "idw1",
        "idp": "idp1",
        "recipe": "recipe1",
        "port": "port1",
        "slotNo": 1,
        "lotID": "lot1",
        "processID": "proc1",
        "operator": "op1",
        "imageNum": 100,
        "comment": "test",
        "diskSize": 1000000,
        "isLocked": 0,
    }

    # ToolDataの追加は失敗、Resultの追加は成功するように設定
    qm_mock.add_job.return_value = False

    fail_names = await service.add([result], [tool_data])
    assert fail_names == ["td1"]

    # ToolDataの追加のみ試行され、Resultの追加はスキップされる
    assert qm_mock.add_job.call_count == 1
    assert qm_mock.add_job.call_args_list[0][0][0] == "td1"


@pytest.mark.anyio
async def test_add_with_missing_execution_date():
    """executionDateがない場合、0として扱われることをテスト"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    # executionDateがないデータと、あるデータを混在させる
    results = [
        {
            "name": "result2",
            "toolData": "td1",
            "executionDate": 1000200,
            "status": 0,
            "reExecuted": 0,
            "class": "class1",
            "idw": "idw1",
            "idp": "idp1",
            "recipe": "recipe1",
            "port": "port1",
            "slotNo": 1,
            "lotID": "lot1",
            "processID": "proc1",
            "jobType": "MATCHING",
            "operator": "op1",
            "imageNum": 100,
            "hasDesign": 0,
            "diskSize": 1000000,
            "isLocked": 0,
        },
        {
            "name": "result_no_date",
            "toolData": "td1",
            # executionDate なし
            "status": 0,
            "reExecuted": 0,
            "class": "class1",
            "idw": "idw1",
            "idp": "idp1",
            "recipe": "recipe1",
            "port": "port1",
            "slotNo": 1,
            "lotID": "lot1",
            "processID": "proc1",
            "jobType": "MATCHING",
            "operator": "op1",
            "imageNum": 100,
            "hasDesign": 0,
            "diskSize": 1000000,
            "isLocked": 0,
        },
    ]

    tool_datas = [
        {
            "name": "td2",
            "executionDate": 1000200,
            "class": "class1",
            "idw": "idw1",
            "idp": "idp1",
            "recipe": "recipe1",
            "port": "port1",
            "slotNo": 1,
            "lotID": "lot1",
            "processID": "proc1",
            "operator": "op1",
            "imageNum": 100,
            "comment": "test2",
            "diskSize": 1000000,
            "isLocked": 0,
        },
        {
            "name": "td_no_date",
            # executionDate なし
            "class": "class1",
            "idw": "idw1",
            "idp": "idp1",
            "recipe": "recipe1",
            "port": "port1",
            "slotNo": 1,
            "lotID": "lot1",
            "processID": "proc1",
            "operator": "op1",
            "imageNum": 100,
            "comment": "test_no_date",
            "diskSize": 1000000,
            "isLocked": 0,
        },
    ]

    qm_mock.add_job.return_value = True

    # Act
    fail_names = await service.add(results, tool_datas)

    # Assert
    assert fail_names == []
    assert qm_mock.add_job.call_count == 4

    # 呼び出し順序を確認: executionDateがないものは0として扱われ最初に来る
    calls = qm_mock.add_job.call_args_list

    # ToolData: executionDateなし(0扱い)が先、その後に1000200
    assert calls[0][0][0] == "td_no_date"
    assert calls[1][0][0] == "td2"

    # Result: executionDateなし(0扱い)が先、その後に1000200
    assert calls[2][0][0] == "result_no_date"
    assert calls[3][0][0] == "result2"
