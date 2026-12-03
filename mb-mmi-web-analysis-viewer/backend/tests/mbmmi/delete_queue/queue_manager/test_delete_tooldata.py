"""delete_tooldata のテスト

内容:
    - ToolData削除の正常系テスト
    - エラーケースのテスト
    - レースコンディションのテスト
"""

import time
from pathlib import Path
from unittest.mock import AsyncMock

import pytest
from mbmmi.delete_queue.queue_manager import DeleteQueueService
from mbmmi.tool_data.table import TOOLData
from mbmmi.util.queue_manager import DeleteJobOutcome, Job, JobStatus, QueueManager
from sqlalchemy import insert

from .queue_manager_helper import apply_file_manager_mocks


@pytest.mark.anyio
async def test_delete_tooldata_success(test_env, test_db):
    """ToolData を削除できることをテスト (最新 Result も同時削除)。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    base_time = int(time.time())
    tool_data_job = Job(
        name="td1",
        status=JobStatus.QUEUED,
        progress=0,
        registered_at=base_time,
    )
    result_job = Job(
        name="result1",
        status=JobStatus.QUEUED,
        progress=0,
        registered_at=base_time + 10,
        resource_snapshot={"name": "result1", "toolData": "td1"},
    )

    # 実際のスナップショットデータ
    result_snapshot = {
        "name": "result1",
        "toolData": "td1",
        "status": 0,
        "executionDate": 0,
        "reExecuted": 0,
        "class": "class1",
        "idw": "idw1",
        "idp": "idp1",
        "recipe": "recipe1",
        "port": "port1",
        "slotNo": 1,
        "lotID": "lot1",
        "processID": "proc1",
        "jobType": "Matching",
        "operator": "op1",
        "imageNum": 100,
        "hasDesign": 0,
        "diskSize": 1000000,
        "isLocked": 0,
    }
    tool_data_snapshot = {
        "toolData": "td1",
        "executionDate": 0,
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

    # 実際のゴミ箱ディレクトリにファイルを作成
    result_trash_path = Path(test_env.result_trash_path("result1"))
    result_trash_path.mkdir(parents=True, exist_ok=True)
    (result_trash_path / "test.txt").write_text("result data")

    td_trash_path = Path(test_env.tool_data_trash_path("td1"))
    td_trash_path.mkdir(parents=True, exist_ok=True)
    (td_trash_path / "test.txt").write_text("tooldata data")

    qm_mock.remove_from_queue.side_effect = [True, True]  # ToolData, Result
    qm_mock.get_job.side_effect = [
        tool_data_job,
        tool_data_job,  # _get_last_result_by_tool_data内での呼び出し用
    ]
    qm_mock.list_jobs.return_value = [result_job]
    qm_mock.get_resource_snapshot.side_effect = [
        tool_data_snapshot,
        result_snapshot,
        tool_data_snapshot,  # _delete_result_with_tooldataでの取得用
    ]
    qm_mock.delete_jobs_atomic.return_value = (DeleteJobOutcome.DELETED, [])

    with apply_file_manager_mocks(test_env.tmp_path):
        # 実際のDB接続を使用
        with test_db.connect() as conn:
            outcome = await service.delete_tooldata("td1", conn, test_env)

            # 結果の検証
            assert outcome == DeleteJobOutcome.DELETED

            # ゴミ箱から実際のディレクトリにファイルが移動されたことを確認
            assert Path(test_env.result_path("result1")).exists()
            assert Path(test_env.tool_data_path("td1")).exists()
            assert not result_trash_path.exists()
            assert not td_trash_path.exists()

            # 削除キューから削除されたことを確認
            qm_mock.delete_jobs_atomic.assert_called_once_with(["td1", "result1"])


# レースコンディションテスト


@pytest.mark.anyio
async def test_delete_tooldata_already_processed(test_env, test_db):
    """ToolData が既に処理済みの場合はNOT_FOUND"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    # キューから削除できない
    qm_mock.remove_from_queue.return_value = False
    qm_mock.get_job.return_value = None
    qm_mock.get_resource_snapshot.return_value = None

    with test_db.connect() as conn:
        # DBにもデータが存在しない
        outcome = await service.delete_tooldata("td1", conn, test_env)

        assert outcome == DeleteJobOutcome.NOT_FOUND


@pytest.mark.anyio
async def test_delete_tooldata_already_cancelled(test_env, test_db):
    """ToolData が既にキャンセル済みでDB復元されている場合はDELETED"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    # キューから削除できない
    qm_mock.remove_from_queue.return_value = False
    qm_mock.get_job.return_value = None
    qm_mock.get_resource_snapshot.return_value = None

    with test_db.connect() as conn:
        # DBにToolDataを登録
        conn.execute(
            insert(TOOLData).values(
                name="td1",
                executionDate=0,
                **{"class": "class1"},  # classはPython予約語のため**で展開
                idw="idw1",
                idp="idp1",
                recipe="recipe1",
                port="port1",
                slotNo=1,
                lotID="lot1",
                processID="proc1",
                operator="op1",
                imageNum=100,
                comment="test",
                diskSize=1000000,
                isLocked=0,
            )
        )
        conn.commit()

        outcome = await service.delete_tooldata("td1", conn, test_env)

        assert outcome == DeleteJobOutcome.DELETED


@pytest.mark.anyio
async def test_delete_tooldata_with_requeue_on_no_result(test_env, test_db):
    """ToolData 削除時に関連Resultがない場合は再挿入してINCONSISTENT"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    tool_data_snapshot = {"toolData": "td1", "executionDate": 0}

    # キューから削除成功
    qm_mock.remove_from_queue.return_value = True
    qm_mock.get_job.return_value = Job(
        name="td1",
        status=JobStatus.QUEUED,
        progress=0,
        registered_at=int(time.time()),
    )
    qm_mock.get_resource_snapshot.return_value = tool_data_snapshot
    qm_mock.list_jobs.return_value = []  # 関連Resultなし
    qm_mock.requeue_job.return_value = True

    with test_db.connect() as conn:
        outcome = await service.delete_tooldata("td1", conn, test_env)

        assert outcome == DeleteJobOutcome.INCONSISTENT
        # 再挿入が呼ばれたことを確認
        qm_mock.requeue_job.assert_called_once_with("td1", tool_data_snapshot)


@pytest.mark.anyio
async def test_delete_tooldata_result_removed_during_processing(test_env, test_db):
    """ToolData 削除処理中にResultが別プロセスで処理された場合はINCONSISTENT"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    tool_data_snapshot = {"toolData": "td1", "executionDate": 0}
    result_snapshot = {"name": "result1", "toolData": "td1", "executionDate": 0}

    # ToolDataはキューから削除成功
    qm_mock.remove_from_queue.side_effect = [
        True,  # ToolData
        False,  # Result (別プロセスで既に処理された)
    ]
    qm_mock.get_job.return_value = Job(
        name="td1",
        status=JobStatus.QUEUED,
        progress=0,
        registered_at=int(time.time()),
    )
    qm_mock.get_resource_snapshot.side_effect = [
        tool_data_snapshot,
        result_snapshot,
    ]
    qm_mock.list_jobs.return_value = [
        Job(
            name="result1",
            status=JobStatus.QUEUED,
            progress=0,
            registered_at=int(time.time()),
            resource_snapshot=result_snapshot,
        )
    ]
    qm_mock.requeue_job.return_value = True

    with test_db.connect() as conn:
        outcome = await service.delete_tooldata("td1", conn, test_env)

        assert outcome == DeleteJobOutcome.INCONSISTENT
        # ToolDataを再挿入
        qm_mock.requeue_job.assert_called_once_with("td1", tool_data_snapshot)
