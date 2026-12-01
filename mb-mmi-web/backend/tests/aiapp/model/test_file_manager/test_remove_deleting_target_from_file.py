import pytest

from .file_manager_helper import (
    expected_path11,
    expected_path12,
    generation11,
    generation12,
    model_name1,
    training_type1,
)


class TestRemoveDeletingTargetFromFile:
    """_remove_deleting_target_from_fileメソッドのテストクラス"""

    @pytest.mark.anyio
    async def test_remove_deleting_target_from_file(
        self, tmp_path, set_up_training_data_path, set_up_model_file_manager
    ):
        """_remove_deleting_target_from_file 成功"""
        model_file_manager = set_up_model_file_manager

        # 削除(2->1)
        await model_file_manager._add_deleting_target_to_file(  # noqa: SLF001 ユニットテストのため
            training_type1, model_name1, generation11, expected_path11
        )
        await model_file_manager._add_deleting_target_to_file(  # noqa: SLF001 ユニットテストのため
            training_type1, model_name1, generation12, expected_path12
        )

        model_file_manager.lock.clear_count()

        await model_file_manager._remove_deleting_target_from_file(expected_path11)  # noqa: SLF001 ユニットテストのため

        assert model_file_manager.lock.acquire_called_count == 1
        assert model_file_manager.lock.release_called_count == 1
        actual_paths = await model_file_manager._get_deleting_target_all_from_file()  # noqa: SLF001 ユニットテストのため
        assert actual_paths == [expected_path12]

        # 存在しないレコードを削除でもエラーにならないこと
        model_file_manager.lock.clear_count()

        await model_file_manager._remove_deleting_target_from_file(expected_path11)  # noqa: SLF001 ユニットテストのため

        assert model_file_manager.lock.acquire_called_count == 1
        assert model_file_manager.lock.release_called_count == 1
        actual_paths = await model_file_manager._get_deleting_target_all_from_file()  # noqa: SLF001 ユニットテストのため
        assert actual_paths == [expected_path12]

        # 削除(1->0)
        model_file_manager.lock.clear_count()

        await model_file_manager._remove_deleting_target_from_file(expected_path12)  # noqa: SLF001 ユニットテストのため

        assert model_file_manager.lock.acquire_called_count == 1
        assert model_file_manager.lock.release_called_count == 1
        actual_paths = await model_file_manager._get_deleting_target_all_from_file()  # noqa: SLF001 ユニットテストのため
        assert actual_paths == []

    @pytest.mark.anyio
    async def test_remove_deleting_target_from_file_no_file(
        self, tmp_path, set_up_training_data_path, set_up_model_file_manager
    ):
        """_remove_deleting_target_from_file ファイルなしでもエラーにならないこと"""
        model_file_manager = set_up_model_file_manager

        await model_file_manager._remove_deleting_target_from_file(expected_path11)  # noqa: SLF001 ユニットテストのため

        assert model_file_manager.lock.acquire_called_count == 1
        assert model_file_manager.lock.release_called_count == 1
        actual_paths = await model_file_manager._get_deleting_target_all_from_file()  # noqa: SLF001 ユニットテストのため
        assert actual_paths == []
