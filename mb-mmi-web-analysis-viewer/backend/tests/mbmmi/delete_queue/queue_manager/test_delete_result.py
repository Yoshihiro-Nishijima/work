"""delete_result と delete_tooldata のテスト

内容:
    - Result/ToolData削除の正常系テスト
    - エラーケースのテスト
    - レースコンディションのテスト
"""

import time
from pathlib import Path
from unittest.mock import AsyncMock, patch

import pytest
from mbmmi.delete_queue.queue_manager import DeleteQueueService
from mbmmi.result.table import Result
from mbmmi.tool_data.table import TOOLData
from mbmmi.util.queue_manager import DeleteJobOutcome, Job, JobStatus, QueueManager
from sqlalchemy import insert, select

from .queue_manager_helper import apply_file_manager_mocks


@pytest.mark.anyio
async def test_delete_result_success(test_env, test_db):
    """Result を削除できることをテスト (ToolData も同時削除)。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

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

    # QueueManagerのモック設定
    qm_mock.remove_from_queue.return_value = True
    qm_mock.get_resource_snapshot.side_effect = [
        result_snapshot,
        tool_data_snapshot,
    ]
    qm_mock.get_job.side_effect = [
        Job(
            name="result1",
            status=JobStatus.QUEUED,
            progress=0,
            registered_at=0,
        ),
        Job(
            name="td1",
            status=JobStatus.QUEUED,
            progress=0,
            registered_at=0,
        ),
    ]
    qm_mock.delete_jobs_atomic.return_value = (DeleteJobOutcome.DELETED, [])

    with apply_file_manager_mocks(test_env.tmp_path):
        # 実際のDB接続を使用
        with test_db.connect() as conn:
            outcome, td_name = await service.delete_result("result1", conn, test_env)

            # 結果の検証
            assert outcome == DeleteJobOutcome.DELETED
            assert td_name == "td1"

            # ゴミ箱から実際のディレクトリにファイルが移動されたことを確認
            assert Path(test_env.result_path("result1")).exists()
            assert Path(test_env.tool_data_path("td1")).exists()
            assert not result_trash_path.exists()
            assert not td_trash_path.exists()

            # 削除キューから削除されたことを確認
            qm_mock.delete_jobs_atomic.assert_called_once_with(["td1", "result1"])

            # DBにデータが復元されたことを確認
            result_records = conn.execute(
                select(Result).where(Result.name == "result1")
            ).fetchall()
            td_records = conn.execute(
                select(TOOLData).where(TOOLData.name == "td1")
            ).fetchall()

            assert len(result_records) == 1
            assert len(td_records) == 1


@pytest.mark.anyio
async def test_delete_result_not_found(test_env, test_db):
    """存在しない Result の削除は NOT_FOUND。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    qm_mock.remove_from_queue.return_value = False
    qm_mock.get_job.return_value = None
    qm_mock.get_resource_snapshot.return_value = None

    with test_db.connect() as conn:
        outcome, td_name = await service.delete_result("result_missing", conn, test_env)
        assert outcome == DeleteJobOutcome.NOT_FOUND
        assert td_name == ""


@pytest.mark.anyio
async def test_delete_result_no_tooldata(test_env, test_db):
    """関連ToolData 情報がない Result は INCONSISTENT。"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    qm_mock.remove_from_queue.return_value = True
    qm_mock.get_job.return_value = Job(
        name="result1",
        status=JobStatus.QUEUED,
        progress=0,
        registered_at=0,
    )
    qm_mock.get_resource_snapshot.return_value = {"name": "result1"}
    qm_mock.requeue_job.return_value = True

    with test_db.connect() as conn:
        outcome, td_name = await service.delete_result("result1", conn, test_env)
        assert outcome == DeleteJobOutcome.INCONSISTENT
        assert td_name == ""
        # 再挿入が呼ばれたことを確認
        qm_mock.requeue_job.assert_called_once()


@pytest.mark.anyio
async def test_delete_result_tooldata_not_in_queue_and_db(test_env, test_db):
    """関連 ToolData がキュー/DB両方にない場合は INCONSISTENT"""
    nonexistent_tool_data = "NONEXISTENT_TOOLDATA"

    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    result_snapshot = {
        "name": "result1",
        "toolData": nonexistent_tool_data,
    }

    qm_mock.remove_from_queue.return_value = True
    qm_mock.get_job.side_effect = [
        Job(
            name="result1",
            status=JobStatus.QUEUED,
            progress=0,
            registered_at=0,
        ),
        None,  # ToolData のジョブは存在しない
    ]
    qm_mock.get_resource_snapshot.side_effect = [
        result_snapshot,
        None,  # ToolData のスナップショットは存在しない
    ]
    qm_mock.requeue_job.return_value = True

    with test_db.connect() as conn:
        outcome, td_name = await service.delete_result("result1", conn, test_env)
        assert outcome == DeleteJobOutcome.INCONSISTENT
        assert td_name == nonexistent_tool_data
        # 再挿入が呼ばれたことを確認
        qm_mock.requeue_job.assert_called_once_with("result1", result_snapshot)


@pytest.mark.anyio
async def test_delete_result_tooldata_not_in_queue(test_env, test_db):
    """関連 ToolData がキューになく、DBに存在する場合はResultのみ削除"""
    # tool_data.sqlの1レコード目
    tool_data_name1 = "20221215_103429_MB_MMI_2nm_45deg"

    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    # 実際のスナップショットデータ
    result_snapshot = {
        "name": "result1",
        "toolData": tool_data_name1,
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

    # 実際のゴミ箱ディレクトリにファイルを作成
    result_trash_path = Path(test_env.result_trash_path("result1"))
    result_trash_path.mkdir(parents=True, exist_ok=True)
    (result_trash_path / "test.txt").write_text("result data")

    # QueueManagerのモック設定
    qm_mock.remove_from_queue.return_value = True
    qm_mock.get_job.side_effect = [
        Job(
            name="result1",
            status=JobStatus.QUEUED,
            progress=0,
            registered_at=0,
        ),
        None,  # ToolDataのジョブは存在しない
    ]
    qm_mock.delete_job.return_value = DeleteJobOutcome.DELETED
    qm_mock.get_resource_snapshot.side_effect = [
        result_snapshot,
        None,
    ]

    with apply_file_manager_mocks(test_env.tmp_path):
        # 実際のDB接続を使用
        with test_db.connect() as conn:
            outcome, td_name = await service.delete_result("result1", conn, test_env)

            # 結果の検証
            assert outcome == DeleteJobOutcome.DELETED
            assert td_name == tool_data_name1

            # ゴミ箱から実際のディレクトリにファイルが移動されたことを確認
            assert Path(test_env.result_path("result1")).exists()
            assert not result_trash_path.exists()

            # 削除キューから削除されたことを確認
            qm_mock.delete_job.assert_called_once_with("result1")

            # DBにデータが復元されたことを確認
            result_records = conn.execute(
                select(Result).where(Result.name == "result1")
            ).fetchall()

            assert len(result_records) == 1


@pytest.mark.anyio
async def test_delete_result_without_tooldata_file_failed(test_env, test_db):
    """ToolDataなしでResult削除時に
    ファイル復元失敗で FILE_FAILED が返されることをテスト
    """
    # tool_data.sqlの1レコード目
    tool_data_name1 = "20221215_103429_MB_MMI_2nm_45deg"

    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    with test_db.connect() as conn:
        # Result のスナップショット
        result_snapshot = {
            "name": "result3",
            "toolData": tool_data_name1,
            "status": 0,
            "executionDate": 123456,
            "jobType": "Matching",
        }

        # モック設定
        qm_mock.remove_from_queue.return_value = True
        qm_mock.get_resource_snapshot.side_effect = lambda name: (
            result_snapshot if name == "result3" else None
        )
        qm_mock.get_job.side_effect = [
            Job(
                name="result3",
                status=JobStatus.QUEUED,
                progress=0,
                registered_at=0,
            ),
            None,  # ToolData のジョブは存在しない
        ]
        qm_mock.requeue_job.return_value = True

        with apply_file_manager_mocks(test_env.tmp_path):
            # ファイル復元が失敗するように、trashディレクトリにファイルを作成しない

            outcome, tool_name = await service.delete_result("result3", conn, test_env)

            assert outcome == DeleteJobOutcome.FILE_FAILED
            assert tool_name == tool_data_name1


@pytest.mark.anyio
async def test_delete_result_without_tooldata_db_failed(test_env, test_db):
    """ToolDataなしでResult削除時にDB復元失敗で
    DB_FAILED が返されることをテスト"""
    # tool_data.sqlの1レコード目
    tool_data_name1 = "20221215_103429_MB_MMI_2nm_45deg"

    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    with test_db.connect() as conn:
        # Result のスナップショット
        result_snapshot = {
            "name": "result4",
            "toolData": tool_data_name1,
            "status": 0,
            "executionDate": 123456,
            "jobType": "Matching",
        }

        # モック設定
        qm_mock.remove_from_queue.return_value = True
        qm_mock.get_resource_snapshot.side_effect = lambda name: (
            result_snapshot if name == "result4" else None
        )
        qm_mock.get_job.side_effect = [
            Job(
                name="result4",
                status=JobStatus.QUEUED,
                progress=0,
                registered_at=0,
            ),
            None,  # ToolData のジョブは存在しない
        ]
        qm_mock.requeue_job.return_value = True

        # ファイルをtrashディレクトリに作成(復元は成功させる)
        result_trash_path = Path(test_env.result_trash_path("result4"))
        result_trash_path.mkdir(parents=True, exist_ok=True)

        with apply_file_manager_mocks(test_env.tmp_path):
            # DB挿入を失敗させる
            with patch(
                "mbmmi.delete_queue.queue_manager._insert_from_snapshot",
                side_effect=Exception("DB insert failed"),
            ):
                outcome, tool_name = await service.delete_result(
                    "result4", conn, test_env
                )

                assert outcome == DeleteJobOutcome.DB_FAILED
                assert tool_name == tool_data_name1

                # キュー削除が呼ばれていないことを確認
                qm_mock.delete_job.assert_not_called()

                # ゴミ箱にファイルが存在することを確認
                assert result_trash_path.exists()


@pytest.mark.anyio
async def test_delete_result_tooldata_invalid_state(test_env, test_db):
    """ToolData が RUNNING の場合は INCONSISTENT (Resultを再挿入)"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    base_time = int(time.time())
    result_snapshot = {
        "name": "result1",
        "toolData": "td1",
    }
    tool_data_snapshot = {
        "toolData": "td1",
    }

    qm_mock.remove_from_queue.return_value = True
    qm_mock.get_resource_snapshot.side_effect = [
        result_snapshot,
        tool_data_snapshot,
    ]
    qm_mock.get_job.side_effect = [
        Job(
            name="result1",
            status=JobStatus.QUEUED,
            progress=0,
            registered_at=base_time,
        ),
        Job(
            name="td1",
            status=JobStatus.RUNNING,
            progress=50,
            registered_at=base_time,
        ),
    ]
    qm_mock.requeue_job.return_value = True

    with test_db.connect() as conn:
        outcome, td_name = await service.delete_result("result1", conn, test_env)
        assert outcome == DeleteJobOutcome.INCONSISTENT
        assert td_name == "td1"
        # Resultが再挿入されたことを確認
        qm_mock.requeue_job.assert_called_once_with("result1", result_snapshot)


@pytest.mark.anyio
async def test_delete_result_tooldata_file_failed(test_env, test_db):
    """ファイル復元失敗時に FILE_FAILED が返されることをテスト"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    # データベース接続を取得
    with test_db.connect() as conn:
        # Result のスナップショット
        result_snapshot = {
            "name": "result1",
            "toolData": "tool1",
            "status": 0,
            "executionDate": 123456,
            "jobType": "Matching",
        }
        tool_snapshot = {
            "toolData": "tool1",
        }

        # モック設定
        qm_mock.remove_from_queue.return_value = True
        qm_mock.get_resource_snapshot.side_effect = lambda name: (
            result_snapshot if name == "result1" else tool_snapshot
        )
        qm_mock.get_job.side_effect = [
            Job(
                name="result1",
                status=JobStatus.QUEUED,
                progress=0,
                registered_at=0,
            ),
            Job(
                name="tool1",
                status=JobStatus.QUEUED,
                progress=0,
                registered_at=0,
            ),
        ]
        qm_mock.requeue_job.return_value = True

        with apply_file_manager_mocks(test_env.tmp_path):
            # ファイル復元が失敗するように、trashディレクトリにファイルを作成しない

            outcome, tool_name = await service.delete_result("result1", conn, test_env)

            assert outcome == DeleteJobOutcome.FILE_FAILED
            assert tool_name == "tool1"


@pytest.mark.anyio
async def test_delete_result_tooldata_db_failed(test_env, test_db):
    """DB復元失敗時に DB_FAILED が返されることをテスト"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    # データベース接続を取得
    with test_db.connect() as conn:
        # Result のスナップショット
        result_snapshot = {
            "name": "result2",
            "toolData": "tool2",
            "status": 0,
            "executionDate": 123456,
            "jobType": "Matching",
        }
        tool_snapshot = {
            "toolData": "tool2",
        }

        # モック設定
        qm_mock.remove_from_queue.return_value = True
        qm_mock.get_resource_snapshot.side_effect = lambda name: (
            result_snapshot if name == "result2" else tool_snapshot
        )
        qm_mock.get_job.side_effect = [
            Job(
                name="result2",
                status=JobStatus.QUEUED,
                progress=0,
                registered_at=0,
            ),
            Job(
                name="tool2",
                status=JobStatus.QUEUED,
                progress=0,
                registered_at=0,
            ),
        ]
        qm_mock.requeue_job.return_value = True

        # ファイルをtrashディレクトリに作成(復元は成功させる)
        result_trash_path = Path(test_env.result_trash_path("result2"))
        result_trash_path.mkdir(parents=True, exist_ok=True)
        tool_trash_path = Path(test_env.tool_data_trash_path("tool2"))
        tool_trash_path.mkdir(parents=True, exist_ok=True)

        with apply_file_manager_mocks(test_env.tmp_path):
            # DB挿入を失敗させる
            with patch(
                "mbmmi.delete_queue.queue_manager._insert_from_snapshot",
                side_effect=Exception("DB insert failed"),
            ):
                outcome, tool_name = await service.delete_result(
                    "result2", conn, test_env
                )

                assert outcome == DeleteJobOutcome.DB_FAILED
                assert tool_name == "tool2"

                # キュー削除が呼ばれていないことを確認
                qm_mock.delete_jobs_atomic.assert_not_called()

                # ゴミ箱にファイルが存在することを確認
                assert result_trash_path.exists()
                assert tool_trash_path.exists()


# レースコンディションテスト


@pytest.mark.anyio
async def test_delete_result_already_cancelled_but_db_restored(test_env, test_db):
    """Result が既にキャンセル済みでDBに復元されている場合はDELETED"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

    # キューから削除できない(既にキャンセル済み)
    qm_mock.remove_from_queue.return_value = False
    qm_mock.get_job.return_value = None
    qm_mock.get_resource_snapshot.return_value = None

    with test_db.connect() as conn:
        # DBにデータを登録(キャンセル済み状態を再現)
        conn.execute(
            insert(Result).values(
                name="result1",
                toolData="td1",
                status=0,
                executionDate=0,
                reExecuted=0,
                **{"class": "class1"},  # classはPython予約語のため**で展開
                idw="idw1",
                idp="idp1",
                recipe="recipe1",
                port="port1",
                slotNo=1,
                lotID="lot1",
                processID="proc1",
                jobType="Matching",
                operator="op1",
                imageNum=100,
                hasDesign=0,
                diskSize=1000000,
                isLocked=0,
            )
        )
        conn.commit()

        outcome, td_name = await service.delete_result("result1", conn, test_env)

        assert outcome == DeleteJobOutcome.DELETED
        assert td_name == ""
        qm_mock.remove_from_queue.assert_called_once_with("result1")


@pytest.mark.anyio
async def test_delete_result_job_exists_but_not_in_queue(test_env, test_db):
    """ジョブ詳細は存在するがキューにない場合(処理中または完了直前)はNOT_FOUND"""
    qm_mock = AsyncMock(spec=QueueManager)
    service = DeleteQueueService(qm=qm_mock)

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

    # キューから削除できない(既に処理中)
    qm_mock.remove_from_queue.return_value = False
    qm_mock.get_job.return_value = Job(
        name="result1",
        status=JobStatus.RUNNING,
        progress=50,
        registered_at=int(time.time()),
    )
    qm_mock.get_resource_snapshot.return_value = result_snapshot

    with test_db.connect() as conn:
        # DBにデータがない(処理中)
        outcome, td_name = await service.delete_result("result1", conn, test_env)

        # ジョブが存在するがキューにない場合は、ジョブの状態をチェック
        # RUNNING状態なので INVALID_STATE が返される
        assert outcome == DeleteJobOutcome.INVALID_STATE
        assert td_name == ""
