# ruff: noqa: SLF001
from pathlib import Path

import pytest
from mbmmi.delete_queue.queue_manager import TrashRestoreError, _restore_from_trash

from .queue_manager_helper import apply_file_manager_mocks


@pytest.mark.anyio
async def test_restore_from_trash_success(test_env):
    """ゴミ箱からファイルを正常に復元できることをテスト"""

    # ゴミ箱にテスト用ファイルを作成
    result_trash_path = Path(test_env.result_trash_path("test_result"))
    result_trash_path.mkdir(parents=True)
    (result_trash_path / "data.txt").write_text("result data")

    tooldata_trash_path = Path(test_env.tool_data_trash_path("test_tooldata"))
    tooldata_trash_path.mkdir(parents=True)
    (tooldata_trash_path / "data.txt").write_text("tooldata data")

    # モックを適用
    with apply_file_manager_mocks(test_env.tmp_path):
        # ゴミ箱から復元
        await _restore_from_trash(test_env, ["test_result"], ["test_tooldata"])

    # 検証
    assert not result_trash_path.exists()
    assert not tooldata_trash_path.exists()
    assert Path(test_env.result_path("test_result")).exists()
    assert Path(test_env.tool_data_path("test_tooldata")).exists()


@pytest.mark.anyio
async def test_restore_from_trash_with_rollback(test_env):
    """復元中にエラーが発生した場合、ロールバックが実行されることをテスト"""

    # 最初のファイルのみゴミ箱に作成
    result_trash_path = Path(test_env.result_trash_path("test_result"))
    result_trash_path.mkdir(parents=True)
    (result_trash_path / "data.txt").write_text("result data")

    # tooldata_trash_pathは作成しない(存在しないファイルの復元でエラー)

    # モックを適用
    with apply_file_manager_mocks(test_env.tmp_path):
        # 復元を試みる(エラーが発生する)
        with pytest.raises(TrashRestoreError):
            await _restore_from_trash(test_env, ["test_result"], ["test_tooldata"])

    # ロールバックによりゴミ箱に戻されていることを確認
    assert result_trash_path.exists()
    assert not Path(test_env.result_path("test_result")).exists()


@pytest.mark.anyio
async def test_restore_from_trash_empty_lists(test_env):
    """空のリストでも正常に動作することをテスト"""

    # モックを適用
    with apply_file_manager_mocks(test_env.tmp_path):
        # 空のリストで実行(エラーなく完了する)
        await _restore_from_trash(test_env, [], [])
