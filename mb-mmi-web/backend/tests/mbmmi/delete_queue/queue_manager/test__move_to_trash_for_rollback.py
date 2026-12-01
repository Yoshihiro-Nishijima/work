# ruff: noqa: SLF001
from pathlib import Path

import pytest
from mbmmi.delete_queue.queue_manager import TrashMoveError, _move_to_trash_for_rollback

from .queue_manager_helper import apply_file_manager_mocks


@pytest.mark.anyio
async def test_move_to_trash_success(test_env):
    """ファイルをゴミ箱に正常に移動できることをテスト"""

    # テスト用ファイルを作成
    result_path = Path(test_env.result_path("test_result"))
    result_path.mkdir(parents=True)
    (result_path / "data.txt").write_text("result data")

    tooldata_path = Path(test_env.tool_data_path("test_tooldata"))
    tooldata_path.mkdir(parents=True)
    (tooldata_path / "data.txt").write_text("tooldata data")

    # モックを適用
    with apply_file_manager_mocks(test_env.tmp_path):
        # ゴミ箱に移動
        await _move_to_trash_for_rollback(test_env, ["test_result"], ["test_tooldata"])

    # 検証
    assert not result_path.exists()
    assert not tooldata_path.exists()
    assert Path(test_env.result_trash_path("test_result")).exists()
    assert Path(test_env.tool_data_trash_path("test_tooldata")).exists()


@pytest.mark.anyio
async def test_move_to_trash_with_rollback(test_env):
    """移動中にエラーが発生した場合、ロールバックが実行されることをテスト"""

    # 最初のファイルのみ作成
    result_path = Path(test_env.result_path("test_result"))
    result_path.mkdir(parents=True)
    (result_path / "data.txt").write_text("result data")

    # tooldata_pathは作成しない(存在しないファイルの移動でエラー)

    # モックを適用
    with apply_file_manager_mocks(test_env.tmp_path):
        # 移動を試みる(エラーが発生する)
        with pytest.raises(TrashMoveError):
            await _move_to_trash_for_rollback(
                test_env, ["test_result"], ["test_tooldata"]
            )

    # ロールバックにより元の場所に戻されていることを確認
    assert result_path.exists()
    assert not Path(test_env.result_trash_path("test_result")).exists()


@pytest.mark.anyio
async def test_move_to_trash_empty_lists(test_env):
    """空のリストでも正常に動作することをテスト"""

    # モックを適用
    with apply_file_manager_mocks(test_env.tmp_path):
        # 空のリストで実行(エラーなく完了する)
        await _move_to_trash_for_rollback(test_env, [], [])


@pytest.mark.anyio
async def test_move_to_trash_partial_success(test_env):
    """一部成功後にエラーが発生した場合のロールバック動作をテスト"""

    # 2つのResultファイルを作成
    result_path1 = Path(test_env.result_path("test_result1"))
    result_path1.mkdir(parents=True)
    (result_path1 / "data.txt").write_text("result data 1")

    result_path2 = Path(test_env.result_path("test_result2"))
    result_path2.mkdir(parents=True)
    (result_path2 / "data.txt").write_text("result data 2")

    # 1つのToolDataファイルを作成
    tooldata_path = Path(test_env.tool_data_path("test_tooldata"))
    tooldata_path.mkdir(parents=True)
    (tooldata_path / "data.txt").write_text("tooldata data")

    # モックを適用
    with apply_file_manager_mocks(test_env.tmp_path):
        # 存在しないファイルも含めて移動を試みる
        with pytest.raises(TrashMoveError):
            await _move_to_trash_for_rollback(
                test_env,
                ["test_result1", "test_result2", "non_existent"],
                ["test_tooldata"],
            )

    # ロールバックにより全て元の場所に戻されていることを確認
    assert result_path1.exists()
    assert result_path2.exists()
    assert tooldata_path.exists()
    assert not Path(test_env.result_trash_path("test_result1")).exists()
    assert not Path(test_env.result_trash_path("test_result2")).exists()
    assert not Path(test_env.tool_data_trash_path("test_tooldata")).exists()
