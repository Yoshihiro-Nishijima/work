import pytest
from mbmmi.delete_queue.queue_manager import delete_queue_score_calculator


@pytest.mark.anyio
async def test_delete_queue_score_calculator_tooldata_with_execution_date():
    """ToolData(nameフィールドなし)でexecutionDateありの場合のスコア計算テスト"""
    # 準備: ToolDataのスナップショット(nameフィールドなし、executionDateあり)
    execution_date = 1700000000
    registered_at = 1600000000
    snapshot = {
        "toolData": "test_tool",
        "executionDate": execution_date,
    }

    # 実行
    score = delete_queue_score_calculator("test_tool", snapshot, registered_at)

    # 検証: group_weight=0なので execution_date がそのまま返される
    expected_score = float(execution_date)
    assert score == expected_score


@pytest.mark.anyio
async def test_delete_queue_score_calculator_tooldata_without_execution_date():
    """ToolData(nameフィールドなし)でexecutionDateなしの場合のスコア計算テスト"""
    # 準備: ToolDataのスナップショット(nameフィールドなし、executionDateなし)
    registered_at = 1600000000
    snapshot = {
        "toolData": "test_tool",
    }

    # 実行
    score = delete_queue_score_calculator("test_tool", snapshot, registered_at)

    # 検証: group_weight=0、executionDateなしなのでregistered_atがフォールバック
    expected_score = float(registered_at)
    assert score == expected_score


@pytest.mark.anyio
async def test_delete_queue_score_calculator_result_with_execution_date():
    """Result(nameフィールドあり)でexecutionDateありの場合のスコア計算テスト"""
    # 準備: Resultのスナップショット(nameフィールドあり、executionDateあり)
    execution_date = 1700000000
    registered_at = 1600000000
    snapshot = {
        "name": "test_result",
        "toolData": "test_tool",
        "executionDate": execution_date,
    }

    # 実行
    score = delete_queue_score_calculator("test_result", snapshot, registered_at)

    # 検証: group_weight=1なので SCORE_MULTIPLIER + execution_date
    score_multiplier = 10**12
    expected_score = float(score_multiplier + execution_date)
    assert score == expected_score


@pytest.mark.anyio
async def test_delete_queue_score_calculator_result_without_execution_date():
    """Result(nameフィールドあり)でexecutionDateなしの場合のスコア計算テスト"""
    # 準備: Resultのスナップショット(nameフィールドあり、executionDateなし)
    registered_at = 1600000000
    snapshot = {
        "name": "test_result",
        "toolData": "test_tool",
    }

    # 実行
    score = delete_queue_score_calculator("test_result", snapshot, registered_at)

    # 検証: group_weight=1、executionDateなしなのでregistered_atがフォールバック
    score_multiplier = 10**12
    expected_score = float(score_multiplier + registered_at)
    assert score == expected_score


@pytest.mark.anyio
async def test_delete_queue_score_calculator_with_none_snapshot():
    """snapshotがNoneの場合のスコア計算テスト"""
    # 準備: snapshot=None
    registered_at = 1600000000

    # 実行
    score = delete_queue_score_calculator("test_job", None, registered_at)

    # 検証: group_weight=0、snapshotがNoneなのでregistered_atがフォールバック
    expected_score = float(registered_at)
    assert score == expected_score


@pytest.mark.anyio
async def test_delete_queue_score_calculator_ordering():
    """ToolData→Resultの順序で、同グループ内はexecutionDate昇順になることを確認"""
    # 準備: 複数のToolDataとResultのスナップショット
    # ToolData1 (executionDate=1000)
    tool1_score = delete_queue_score_calculator(
        "tool1", {"toolData": "tool1", "executionDate": 1000}, 1600000000
    )

    # ToolData2 (executionDate=2000)
    tool2_score = delete_queue_score_calculator(
        "tool2", {"toolData": "tool2", "executionDate": 2000}, 1600000000
    )

    # Result1 (executionDate=1000)
    result1_score = delete_queue_score_calculator(
        "result1",
        {"name": "result1", "toolData": "tool1", "executionDate": 1000},
        1600000000,
    )

    # Result2 (executionDate=2000)
    result2_score = delete_queue_score_calculator(
        "result2",
        {"name": "result2", "toolData": "tool2", "executionDate": 2000},
        1600000000,
    )

    # 検証: ToolData同士の順序(executionDate昇順)
    assert tool1_score < tool2_score

    # 検証: Result同士の順序(executionDate昇順)
    assert result1_score < result2_score

    # 検証: Tool→Resultの順序(どのToolDataもどのResultより先に処理される)
    assert tool1_score < result1_score
    assert tool1_score < result2_score
    assert tool2_score < result1_score
    assert tool2_score < result2_score
