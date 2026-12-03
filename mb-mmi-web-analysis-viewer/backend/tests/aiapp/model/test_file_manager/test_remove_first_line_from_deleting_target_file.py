from pathlib import Path

import pytest

from .file_manager_helper import (
    csv_for_path12,
    csv_for_path20,
    expected_path12,
    expected_path20,
)


class TestRemoveFirstLineFromDeletingTargetFile:
    """_remove_first_line_from_deleting_target_fileメソッドのテストクラス"""

    @pytest.mark.anyio
    async def test_remove_first_line_from_deleting_target_file_1(
        self, tmp_path, set_up_training_data_path, set_up_model_file_manager
    ):
        """_remove_first_line_from_deleting_target_file 成功(1行->0行)"""
        training_data_path = set_up_training_data_path
        model_file_manager = set_up_model_file_manager

        target_path = Path(training_data_path.deleting_target_file_path())

        target_path.write_text(f"{csv_for_path20}{expected_path20}\n")

        await model_file_manager._remove_first_line_from_deleting_target_file()  # noqa: SLF001 ユニットテストのため

        assert model_file_manager.lock.acquire_called_count == 1
        assert model_file_manager.lock.release_called_count == 1
        assert target_path.read_text() == ""

    @pytest.mark.anyio
    async def test_remove_first_line_from_deleting_target_file_2(
        self, tmp_path, set_up_training_data_path, set_up_model_file_manager
    ):
        """_remove_first_line_from_deleting_target_file 成功(2行->1行)"""
        training_data_path = set_up_training_data_path
        model_file_manager = set_up_model_file_manager

        target_path = Path(training_data_path.deleting_target_file_path())

        target_path.write_text(
            f"{csv_for_path20}{expected_path20}\n{csv_for_path12}{expected_path12}\n"
        )

        await model_file_manager._remove_first_line_from_deleting_target_file()  # noqa: SLF001 ユニットテストのため

        assert model_file_manager.lock.acquire_called_count == 1
        assert model_file_manager.lock.release_called_count == 1
        assert target_path.read_text() == f"{csv_for_path12}{expected_path12}\n"

    @pytest.mark.anyio
    async def test_remove_first_line_from_deleting_target_file_0(
        self, tmp_path, set_up_training_data_path, set_up_model_file_manager
    ):
        """_remove_first_line_from_deleting_target_file 成功(0行)"""
        training_data_path = set_up_training_data_path
        model_file_manager = set_up_model_file_manager

        target_path = Path(training_data_path.deleting_target_file_path())

        target_path.touch()

        await model_file_manager._remove_first_line_from_deleting_target_file()  # noqa: SLF001 ユニットテストのため

        assert model_file_manager.lock.acquire_called_count == 1
        assert model_file_manager.lock.release_called_count == 1
        assert target_path.read_text() == ""

    @pytest.mark.anyio
    async def test_remove_first_line_from_deleting_target_file_no_file(
        self, tmp_path, set_up_training_data_path, set_up_model_file_manager
    ):
        """_remove_first_line_from_deleting_target_file
        削除中モデルリストファイルなし"""
        model_file_manager = set_up_model_file_manager

        await model_file_manager._remove_first_line_from_deleting_target_file()  # noqa: SLF001 ユニットテストのため

        assert model_file_manager.lock.acquire_called_count == 1
        assert model_file_manager.lock.release_called_count == 1
