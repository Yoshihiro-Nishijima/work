# ruff: noqa: SLF001
from contextlib import ExitStack
from pathlib import Path
from unittest.mock import MagicMock, patch


def create_file_manager_mocks(base_path: Path):
    """delete_file_manager関数のモックを生成する

    Args:
        base_path: テスト用のベースディレクトリパス

    Returns:
        dict: モック関数の辞書
    """

    async def mock_move_result(settings, path):
        """Resultファイルをtrashに移動する"""
        src = Path(path)
        if not src.exists():
            return MagicMock(returncode=1, stderr=b"Directory not found")

        dest = base_path / "data" / "Result" / "trash" / src.name
        dest.parent.mkdir(parents=True, exist_ok=True)
        src.rename(dest)
        return MagicMock(returncode=0)

    async def mock_move_tooldata(settings, path):
        """ToolDataファイルをtrashに移動する"""
        src = Path(path)
        if not src.exists():
            return MagicMock(returncode=1, stderr=b"Directory not found")

        dest = base_path / "data" / "Tool" / "trash" / src.name
        dest.parent.mkdir(parents=True, exist_ok=True)
        src.rename(dest)
        return MagicMock(returncode=0)

    async def mock_restore_result(settings, trash_path):
        """Resultファイルをtrashから復元する"""
        src = Path(trash_path)
        if not src.exists():
            return MagicMock(returncode=1, stderr=b"Directory not found")

        dest = base_path / "data" / "Result" / src.name
        src.rename(dest)
        return MagicMock(returncode=0)

    async def mock_restore_tooldata(settings, trash_path):
        """ToolDataファイルをtrashから復元する"""
        src = Path(trash_path)
        if not src.exists():
            return MagicMock(returncode=1, stderr=b"Directory not found")

        dest = base_path / "data" / "Tool" / src.name
        src.rename(dest)
        return MagicMock(returncode=0)

    return {
        "move_result_trash": mock_move_result,
        "move_tooldata_trash": mock_move_tooldata,
        "restore_result_trash": mock_restore_result,
        "restore_tooldata_trash": mock_restore_tooldata,
    }


def apply_file_manager_mocks(base_path: Path):
    """delete_file_manager関数のモックを適用する

    Args:
        base_path: テスト用のベースディレクトリパス

    Returns:
        ExitStack: patch適用済みのExitStack
    """
    mocks = create_file_manager_mocks(base_path)
    stack = ExitStack()
    stack.enter_context(
        patch(
            "mbmmi.delete_queue.queue_manager.move_result_trash",
            mocks["move_result_trash"],
        )
    )
    stack.enter_context(
        patch(
            "mbmmi.delete_queue.queue_manager.move_tooldata_trash",
            mocks["move_tooldata_trash"],
        )
    )
    stack.enter_context(
        patch(
            "mbmmi.delete_queue.queue_manager.restore_result_trash",
            mocks["restore_result_trash"],
        )
    )
    stack.enter_context(
        patch(
            "mbmmi.delete_queue.queue_manager.restore_tooldata_trash",
            mocks["restore_tooldata_trash"],
        )
    )
    return stack
