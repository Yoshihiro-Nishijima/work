import os

import pytest

from .file_manager_helper import (
    expected_path11,
    expected_path12,
    expected_path30,
    generation11,
    generation12,
    model_name1,
    model_name3,
    training_type1,
)


class TestAddDeletingTargetToFile:
    """_add_deleting_target_to_fileメソッドのテストクラス"""

    @pytest.mark.anyio
    async def test_add_deleting_target_to_file(
        self, tmp_path, set_up_training_data_path, set_up_model_file_manager
    ):
        """_add_deleting_target_to_file 成功"""
        model_file_manager = set_up_model_file_manager

        # 新規追加
        await model_file_manager._add_deleting_target_to_file(  # noqa: SLF001 ユニットテストのため
            training_type1, model_name1, generation11, expected_path11
        )

        assert model_file_manager.lock.acquire_called_count == 1
        assert model_file_manager.lock.release_called_count == 1
        actual_paths = await model_file_manager._get_deleting_target_all_from_file()  # noqa: SLF001 ユニットテストのため
        assert actual_paths == [expected_path11]

        model_file_manager.lock.clear_count()

        # 既存ファイルに追加
        await model_file_manager._add_deleting_target_to_file(  # noqa: SLF001 ユニットテストのため
            training_type1, model_name1, generation12, expected_path12
        )

        assert model_file_manager.lock.acquire_called_count == 1
        assert model_file_manager.lock.release_called_count == 1
        actual_paths = await model_file_manager._get_deleting_target_all_from_file()  # noqa: SLF001 ユニットテストのため
        assert actual_paths == [expected_path11, expected_path12]

        # 空のファイルに追加
        await model_file_manager._remove_deleting_target_from_file(expected_path11)  # noqa: SLF001 ユニットテストのため
        await model_file_manager._remove_deleting_target_from_file(expected_path12)  # noqa: SLF001 ユニットテストのため

        model_file_manager.lock.clear_count()
        await model_file_manager._add_deleting_target_to_file(  # noqa: SLF001 ユニットテストのため
            training_type1, model_name3, "", expected_path30
        )

        assert model_file_manager.lock.acquire_called_count == 1
        assert model_file_manager.lock.release_called_count == 1
        actual_paths = await model_file_manager._get_deleting_target_all_from_file()  # noqa: SLF001 ユニットテストのため
        assert actual_paths == [expected_path30]

    @pytest.mark.anyio
    async def test_add_deleting_target_to_file_error(
        self, tmp_path, set_up_training_data_path, set_up_model_file_manager
    ):
        """_add_deleting_target_to_file 失敗"""
        trainining_data_path = set_up_training_data_path
        model_file_manager = set_up_model_file_manager
        os.makedirs(trainining_data_path.deleting_target_file_path(), exist_ok=True)

        with pytest.raises(IsADirectoryError):
            await model_file_manager._add_deleting_target_to_file(  # noqa: SLF001 ユニットテストのため
                training_type1, model_name1, generation11, expected_path11
            )
