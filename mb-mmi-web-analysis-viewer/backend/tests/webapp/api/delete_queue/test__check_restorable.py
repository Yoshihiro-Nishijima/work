"""Delete Queue API の _check_restorable 関数のテスト

内容:
    - _check_restorable 関数のテスト
    - Resultのリストア可能状態の判定テスト
    - ToolDataのリストア可能状態の判定テスト
"""

import pytest
from mbmmi.util.queue_manager import JobStatus
from webapp.routers.api.delete_queue import _check_restorable

from tests.dbutils import create_results, create_tool_data
from tests.webapp.api.delete_queue.delete_queue_helpers import (
    DummyDeleteQueueService,
)


@pytest.fixture
def conn(engine):
    """テスト用のDB接続"""
    with engine.connect() as connection:
        yield connection


@pytest.fixture
def dummy_dq():
    """テスト用のDeleteQueueService"""
    return DummyDeleteQueueService()


@pytest.mark.anyio
async def test_not_queued_status_returns_false(dummy_dq, conn, engine):
    """Result record: deleteStatusがQUEUED以外の場合はFalse"""
    create_results(engine)
    create_tool_data(engine)
    # Arrange
    record = {
        "name": "Result1",
        "toolData": "ToolData1",
        "deleteStatus": JobStatus.RUNNING,
    }

    # Act
    result = await _check_restorable(record, dummy_dq, conn)

    # Assert
    assert result is False


@pytest.mark.anyio
async def test_no_tooldata_returns_false(dummy_dq, conn, engine):
    """Result record: 関連ToolDataがない場合はFalse"""
    create_results(engine)
    create_tool_data(engine)
    # Arrange
    record = {
        "name": "Result1",
        "toolData": None,
        "deleteStatus": JobStatus.QUEUED,
    }

    # Act
    result = await _check_restorable(record, dummy_dq, conn)

    # Assert
    assert result is False


@pytest.mark.anyio
async def test_tooldata_in_queue_returns_true(dummy_dq, conn, engine):
    """Result record: 関連ToolDataのdeleteStatusがQUEUEDの場合はTrue"""
    create_results(engine)
    create_tool_data(engine)

    # Arrange
    tool_data_name = "20221222_093332_MB_MMI_4nm"
    dummy_dq.jobs[tool_data_name] = {
        "tool_data": tool_data_name,
        "status": JobStatus.QUEUED,
    }

    record = {
        "name": "Result1",
        "toolData": tool_data_name,
        "deleteStatus": JobStatus.QUEUED,
    }

    # Act
    result = await _check_restorable(record, dummy_dq, conn)

    # Assert
    assert result is True


@pytest.mark.anyio
async def test_tooldata_in_db_returns_true(dummy_dq, conn, engine):
    """Result record: 関連ToolDataがDBに存在する場合はTrue"""
    create_results(engine)
    create_tool_data(engine)

    # Arrange
    # DBに存在するToolData名を使用
    tool_data_name = "20221222_093332_MB_MMI_4nm"

    record = {
        "name": "Result1",
        "toolData": tool_data_name,
        "deleteStatus": JobStatus.QUEUED,
    }

    # Act
    result = await _check_restorable(record, dummy_dq, conn)

    # Assert
    assert result is True


@pytest.mark.anyio
async def test_tooldata_not_found_returns_false(dummy_dq, conn, engine):
    """Result record: 関連ToolDataがキューにもDBにも存在しない場合はFalse"""
    create_results(engine)
    create_tool_data(engine)

    # Arrange
    record = {
        "name": "Result1",
        "toolData": "NonExistentToolData",
        "deleteStatus": JobStatus.QUEUED,
    }

    # Act
    result = await _check_restorable(record, dummy_dq, conn)

    # Assert
    assert result is False


@pytest.mark.anyio
async def test_no_tooldata_name_returns_false(dummy_dq, conn, engine):
    """Result record: ToolData名がない場合はFalse"""
    create_results(engine)
    create_tool_data(engine)
    # Arrange
    record = {
        "toolData": None,
        "deleteStatus": JobStatus.QUEUED,
    }

    # Act
    result = await _check_restorable(record, dummy_dq, conn)

    # Assert
    assert result is False


@pytest.mark.anyio
async def test_tooldata_not_queued_status_returns_false(dummy_dq, conn, engine):
    """ToolData record: deleteStatusがQUEUED以外の場合はFalse"""
    create_results(engine)
    create_tool_data(engine)
    # Arrange
    record = {
        "toolData": "ToolData1",
        "deleteStatus": JobStatus.RUNNING,
    }

    # Act
    result = await _check_restorable(record, dummy_dq, conn)

    # Assert
    assert result is False


@pytest.mark.anyio
async def test_queued_results_exist_returns_true(dummy_dq, conn, engine):
    """ToolData record: 削除キュー内に関連Resultが存在する場合はTrue"""
    create_results(engine)
    create_tool_data(engine)
    # Arrange
    tool_data_name = "ToolData1"
    result_name = "Result1"

    dummy_dq.jobs[result_name] = {
        "name": result_name,
        "tool_data": tool_data_name,
        "status": JobStatus.QUEUED,
    }

    record = {
        "toolData": tool_data_name,
        "deleteStatus": JobStatus.QUEUED,
    }

    # Act
    result = await _check_restorable(record, dummy_dq, conn)

    # Assert
    assert result is True


@pytest.mark.anyio
async def test_no_queued_results_returns_false(dummy_dq, conn, engine):
    """ToolData record: 削除キュー内に関連Resultが存在しない場合はFalse"""
    create_results(engine)
    create_tool_data(engine)
    # Arrange
    record = {
        "toolData": "ToolData1",
        "deleteStatus": JobStatus.QUEUED,
    }

    # Act
    result = await _check_restorable(record, dummy_dq, conn)

    # Assert
    assert result is False
