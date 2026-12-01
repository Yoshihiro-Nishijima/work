from pathlib import Path

import pytest

from .file_manager_helper import (
    csv_for_path11,
    csv_for_path12,
    csv_for_path20,
    expected_path11,
    expected_path12,
    expected_path20,
)


class TestGetDeletingTargetFromFile:
    """_get_deleting_target_from_fileメソッドのテストクラス"""

    @pytest.mark.anyio
    async def test_get_deleting_target_from_file_model(
        self, tmp_path, set_up_training_data_path, set_up_model_file_manager
    ):
        """_get_deleting_target_from_file 成功(モデルパス取得)"""
        training_data_path = set_up_training_data_path
        model_file_manager = set_up_model_file_manager

        Path(training_data_path.deleting_target_file_path()).write_text(
            f"{csv_for_path20}{expected_path20}\n{csv_for_path12}{expected_path12}\n"
        )

        actual_path = await model_file_manager._get_deleting_target_from_file()  # noqa: SLF001 ユニットテストのため

        assert model_file_manager.lock.acquire_called_count == 1
        assert model_file_manager.lock.release_called_count == 1
        assert actual_path == expected_path20

    @pytest.mark.anyio
    async def test_get_deleting_target_from_file_generation(
        self, tmp_path, set_up_training_data_path, set_up_model_file_manager
    ):
        """_get_deleting_target_from_file 成功(世代パス取得)"""
        training_data_path = set_up_training_data_path
        model_file_manager = set_up_model_file_manager

        Path(training_data_path.deleting_target_file_path()).write_text(
            f"{csv_for_path11}{expected_path11}\n{csv_for_path12}{expected_path12}\n"
        )

        actual_path = await model_file_manager._get_deleting_target_from_file()  # noqa: SLF001 ユニットテストのため

        assert model_file_manager.lock.acquire_called_count == 1
        assert model_file_manager.lock.release_called_count == 1
        assert actual_path == expected_path11

    @pytest.mark.anyio
    async def test_get_deleting_target_from_file_invalid_format(
        self, tmp_path, set_up_training_data_path, set_up_model_file_manager
    ):
        """_get_deleting_target_from_file 不正フォーマット時"""
        training_data_path = set_up_training_data_path
        model_file_manager = set_up_model_file_manager

        Path(training_data_path.deleting_target_file_path()).write_text("abcdefg")

        with pytest.raises(TypeError):
            await model_file_manager._get_deleting_target_from_file()  # noqa: SLF001 ユニットテストのため

        assert model_file_manager.lock.acquire_called_count == 1
        assert model_file_manager.lock.release_called_count == 1

    @pytest.mark.anyio
    async def test_get_deleting_target_from_file_no_target(
        self, tmp_path, set_up_training_data_path, set_up_model_file_manager
    ):
        """_get_deleting_target_from_file 削除対象なしでもエラーにならないこと"""
        training_data_path = set_up_training_data_path
        model_file_manager = set_up_model_file_manager
        Path(training_data_path.deleting_target_file_path()).touch()

        actual_path = await model_file_manager._get_deleting_target_from_file()  # noqa: SLF001 ユニットテストのため

        assert model_file_manager.lock.acquire_called_count == 1
        assert model_file_manager.lock.release_called_count == 1
        assert actual_path == ""

    @pytest.mark.anyio
    async def test_get_deleting_target_from_file_no_file(
        self, tmp_path, set_up_training_data_path, set_up_model_file_manager
    ):
        """_get_deleting_target_from_file ファイルなしでもエラーにならないこと"""
        model_file_manager = set_up_model_file_manager

        actual_path = await model_file_manager._get_deleting_target_from_file()  # noqa: SLF001 ユニットテストのため

        assert model_file_manager.lock.acquire_called_count == 1
        assert model_file_manager.lock.release_called_count == 1
        assert actual_path == ""
