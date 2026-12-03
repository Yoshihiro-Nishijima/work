import os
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


class TestGetDeletingTargetAllFromFile:
    """_get_deleting_target_all_from_fileメソッドのテストクラス"""

    @pytest.mark.anyio
    async def test_get_deleting_target_all_from_file(
        self, tmp_path, set_up_training_data_path, set_up_model_file_manager
    ):
        """_get_deleting_target_all_from_file 成功"""
        training_data_path = set_up_training_data_path
        model_file_manager = set_up_model_file_manager
        Path(training_data_path.deleting_target_file_path()).write_text(
            f"{csv_for_path11}{expected_path11}\n{csv_for_path12}{expected_path12}\n"
            f"D2DD,model99,,/path/to/D2DD/model99\n{csv_for_path20}{expected_path20}\n"
        )

        actual_paths = await model_file_manager._get_deleting_target_all_from_file()  # noqa: SLF001 ユニットテストのため

        assert model_file_manager.lock.acquire_called_count == 1
        assert model_file_manager.lock.release_called_count == 1
        # 不正なパスは取得されないこと
        assert actual_paths == [expected_path11, expected_path12, expected_path20]

    @pytest.mark.anyio
    async def test_get_deleting_target_all_from_file_no_target(
        self, tmp_path, set_up_training_data_path, set_up_model_file_manager
    ):
        """_get_deleting_target_all_from_file 削除対象なしでもエラーにならないこと"""
        training_data_path = set_up_training_data_path
        model_file_manager = set_up_model_file_manager
        Path(training_data_path.deleting_target_file_path()).touch()

        actual_path = await model_file_manager._get_deleting_target_all_from_file()  # noqa: SLF001 ユニットテストのため

        assert model_file_manager.lock.acquire_called_count == 1
        assert model_file_manager.lock.release_called_count == 1
        assert actual_path == []

    @pytest.mark.anyio
    async def test_get_deleting_target_all_from_file_no_file(
        self, tmp_path, set_up_training_data_path, set_up_model_file_manager
    ):
        """_get_deleting_target_all_from_file ファイルなしでもエラーにならないこと"""
        model_file_manager = set_up_model_file_manager

        actual_path = await model_file_manager._get_deleting_target_all_from_file()  # noqa: SLF001 ユニットテストのため

        assert model_file_manager.lock.acquire_called_count == 1
        assert model_file_manager.lock.release_called_count == 1
        assert actual_path == []

    @pytest.mark.anyio
    async def test_get_deleting_target_all_from_file_error(
        self, tmp_path, set_up_training_data_path, set_up_model_file_manager
    ):
        """_get_deleting_target_all_from_file エラー"""
        trainining_data_path = set_up_training_data_path
        model_file_manager = set_up_model_file_manager
        os.makedirs(trainining_data_path.deleting_target_file_path(), exist_ok=True)

        with pytest.raises(IsADirectoryError):
            await model_file_manager._get_deleting_target_all_from_file()  # noqa: SLF001 ユニットテストのため
