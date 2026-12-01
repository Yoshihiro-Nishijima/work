"""delete_file_manager.pyのテスト"""

from unittest.mock import AsyncMock, MagicMock

import pytest
from mbmmi.delete_queue.delete_file_manager import (
    DataType,
    delete_trash,
    move_result_trash,
    move_tooldata_trash,
    restore_result_trash,
    restore_tooldata_trash,
)


@pytest.fixture
def mock_settings():
    """テスト用のSettingsモック"""
    settings = MagicMock()
    settings.mmi_data_command = "/usr/bin/mb-mmi-data"
    return settings


class TestDataType:
    """DataType Enumのテストクラス"""

    def test_result_value(self):
        """RESULT のデータタイプ値を確認"""
        # Arrange & Act & Assert
        assert DataType.RESULT.value == "result-data"

    def test_tooldata_value(self):
        """TOOLDATA のデータタイプ値を確認"""
        # Arrange & Act & Assert
        assert DataType.TOOLDATA.value == "tool-data"


class TestMoveResultTrash:
    """move_result_trash関数のテストクラス"""

    @pytest.mark.anyio
    async def test_calls_move_with_correct_args(self, mock_settings, monkeypatch):
        """正しい引数でmoveコマンドを呼び出すことをテスト"""
        # Arrange
        mock_run_process = AsyncMock()
        mock_run_process.return_value = MagicMock(returncode=0)
        monkeypatch.setattr(
            "mbmmi.delete_queue.delete_file_manager.anyio.run_process", mock_run_process
        )

        result_dir = "/data/Result/result1"

        # Act
        result = await move_result_trash(mock_settings, result_dir)

        # Assert
        mock_run_process.assert_called_once_with(
            [
                "/usr/bin/mb-mmi-data",
                "move",
                result_dir,
                "result-data",
            ],
            check=False,
        )
        assert result.returncode == 0

    @pytest.mark.anyio
    async def test_returns_process_result(self, mock_settings, monkeypatch):
        """プロセスの戻り値を返すことをテスト"""
        # Arrange
        mock_process = MagicMock(returncode=3, stderr=b"Lock failed")
        mock_run_process = AsyncMock(return_value=mock_process)
        monkeypatch.setattr(
            "mbmmi.delete_queue.delete_file_manager.anyio.run_process", mock_run_process
        )

        # Act
        result = await move_result_trash(mock_settings, "/data/Result/result1")

        # Assert
        assert result.returncode == 3
        assert result.stderr == b"Lock failed"


class TestMoveTooldataTrash:
    """move_tooldata_trash関数のテストクラス"""

    @pytest.mark.anyio
    async def test_calls_move_with_correct_args(self, mock_settings, monkeypatch):
        """正しい引数でmoveコマンドを呼び出すことをテスト"""
        # Arrange
        mock_run_process = AsyncMock()
        mock_run_process.return_value = MagicMock(returncode=0)
        monkeypatch.setattr(
            "mbmmi.delete_queue.delete_file_manager.anyio.run_process", mock_run_process
        )

        tooldata_dir = "/data/Tool/td1"

        # Act
        result = await move_tooldata_trash(mock_settings, tooldata_dir)

        # Assert
        mock_run_process.assert_called_once_with(
            [
                "/usr/bin/mb-mmi-data",
                "move",
                tooldata_dir,
                "tool-data",
            ],
            check=False,
        )
        assert result.returncode == 0


class TestRestoreResultTrash:
    """restore_result_trash関数のテストクラス"""

    @pytest.mark.anyio
    async def test_calls_restore_with_correct_args(self, mock_settings, monkeypatch):
        """正しい引数でrestoreコマンドを呼び出すことをテスト"""
        # Arrange
        mock_run_process = AsyncMock()
        mock_run_process.return_value = MagicMock(returncode=0)
        monkeypatch.setattr(
            "mbmmi.delete_queue.delete_file_manager.anyio.run_process", mock_run_process
        )

        result_dir = "/data/Result/trash/result1"

        # Act
        result = await restore_result_trash(mock_settings, result_dir)

        # Assert
        mock_run_process.assert_called_once_with(
            [
                "/usr/bin/mb-mmi-data",
                "restore",
                result_dir,
                "result-data",
            ],
            check=False,
        )
        assert result.returncode == 0


class TestRestoreTooldataTrash:
    """restore_tooldata_trash関数のテストクラス"""

    @pytest.mark.anyio
    async def test_calls_restore_with_correct_args(self, mock_settings, monkeypatch):
        """正しい引数でrestoreコマンドを呼び出すことをテスト"""
        # Arrange
        mock_run_process = AsyncMock()
        mock_run_process.return_value = MagicMock(returncode=0)
        monkeypatch.setattr(
            "mbmmi.delete_queue.delete_file_manager.anyio.run_process", mock_run_process
        )

        tooldata_dir = "/data/Tool/trash/td1"

        # Act
        result = await restore_tooldata_trash(mock_settings, tooldata_dir)

        # Assert
        mock_run_process.assert_called_once_with(
            [
                "/usr/bin/mb-mmi-data",
                "restore",
                tooldata_dir,
                "tool-data",
            ],
            check=False,
        )
        assert result.returncode == 0


class TestDeleteTrash:
    """delete_trash関数のテストクラス"""

    @pytest.mark.anyio
    async def test_calls_delete_with_correct_args(self, mock_settings, monkeypatch):
        """正しい引数でdeleteコマンドを呼び出すことをテスト"""
        # Arrange
        mock_run_process = AsyncMock()
        mock_run_process.return_value = MagicMock(returncode=0)
        monkeypatch.setattr(
            "mbmmi.delete_queue.delete_file_manager.anyio.run_process", mock_run_process
        )

        target_dir = "/data/Result/trash/result1"

        # Act
        result = await delete_trash(mock_settings, target_dir)

        # Assert
        mock_run_process.assert_called_once_with(
            [
                "/usr/bin/mb-mmi-data",
                "delete",
                target_dir,
            ],
            check=False,
        )
        assert result.returncode == 0

    @pytest.mark.anyio
    async def test_returns_error_code(self, mock_settings, monkeypatch):
        """エラーコードを返すことをテスト"""
        # Arrange
        mock_process = MagicMock(returncode=1, stderr=b"Directory not found")
        mock_run_process = AsyncMock(return_value=mock_process)
        monkeypatch.setattr(
            "mbmmi.delete_queue.delete_file_manager.anyio.run_process", mock_run_process
        )

        # Act
        result = await delete_trash(mock_settings, "/data/Result/trash/missing")

        # Assert
        assert result.returncode == 1
        assert result.stderr == b"Directory not found"
