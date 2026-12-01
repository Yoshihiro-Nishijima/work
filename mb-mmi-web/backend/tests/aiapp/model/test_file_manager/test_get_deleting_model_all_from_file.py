import os
from pathlib import Path

import pytest

from .file_manager_helper import (
    csv_for_path11,
    csv_for_path20,
    csv_for_path30,
    expected_path11,
    expected_path20,
    expected_path30,
    model_name2,
    model_name3,
)


class TestGetDeletingModelAllFromFile:
    """get_deleting_model_all_from_fileメソッドのテストクラス"""

    @pytest.mark.anyio
    async def test_get_deleting_model_all_from_file(
        self, tmp_path, set_up_training_data_path, set_up_model_file_manager
    ):
        """get_deleting_model_all_from_file"""
        training_data_path = set_up_training_data_path
        model_file_manager = set_up_model_file_manager
        Path(training_data_path.deleting_target_file_path()).write_text(
            f"{csv_for_path20}{expected_path20}\n{csv_for_path11}{expected_path11}\n{csv_for_path30}{expected_path30}\n"
        )

        actual_models = await model_file_manager.get_deleting_model_all_from_file()

        assert model_file_manager.lock.acquire_called_count == 1
        assert model_file_manager.lock.release_called_count == 1
        assert actual_models == [model_name2, model_name3]

    @pytest.mark.anyio
    async def test_get_deleting_model_all_from_file_no_file(
        self, tmp_path, set_up_training_data_path, set_up_model_file_manager
    ):
        """get_deleting_model_all_from_file ファイルなしでもエラーにならないこと"""
        model_file_manager = set_up_model_file_manager

        actual_model = await model_file_manager.get_deleting_model_all_from_file()

        assert model_file_manager.lock.acquire_called_count == 1
        assert model_file_manager.lock.release_called_count == 1
        assert actual_model == []

    @pytest.mark.anyio
    async def test_get_deleting_model_all_from_file_error(
        self, tmp_path, set_up_training_data_path, set_up_model_file_manager
    ):
        """get_deleting_target_all_from_file エラー"""
        trainining_data_path = set_up_training_data_path
        model_file_manager = set_up_model_file_manager
        os.makedirs(trainining_data_path.deleting_target_file_path(), exist_ok=True)

        with pytest.raises(IsADirectoryError):
            await model_file_manager._get_deleting_target_all_from_file()  # noqa: SLF001 ユニットテストのため
