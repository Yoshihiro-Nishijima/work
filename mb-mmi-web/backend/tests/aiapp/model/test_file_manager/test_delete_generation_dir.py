import logging
import os
from pathlib import Path

import pytest


class TestDeleteGenerationDir:
    """delete_generation_dirメソッドのテストクラス"""

    @pytest.mark.anyio
    async def test_delete_generation_dir(
        self,
        tmp_path,
        caplog,
        set_up_training_data_path,
        set_up_model_file_manager,
        set_logger,
    ):
        """delete_generation_dir 成功"""
        model_path = tmp_path / "Data" / "Model"
        exists_path = str(
            model_path / "D2D" / "Model1" / "20200102030405",
        )
        delete_path = str(model_path / "D2D" / "Model1" / "20200102030406")
        path_list = [exists_path, delete_path]
        [os.makedirs(path, exist_ok=True) for path in path_list]
        training_data_path = set_up_training_data_path
        Path(training_data_path.deleting_target_file_path()).write_text(
            f"D2D,Model1,20200102030406,{delete_path}\n"
        )

        result = await set_up_model_file_manager.delete_generation_dir()

        assert result is True
        assert Path(exists_path).exists() is True
        assert Path(delete_path).exists() is False
        with open(training_data_path.deleting_target_file_path()) as f:
            assert f.read() == ""

        assert caplog.records[0].levelno == logging.INFO
        assert caplog.records[0].message == f"[{delete_path!s}] deleted."

    @pytest.mark.anyio
    async def test_delete_generation_dir_no_model(
        self, tmp_path, set_up_training_data_path, set_up_model_file_manager
    ):
        """delete_generation_dir 成功(削除中モデルなし)"""
        model_path = tmp_path / "Data" / "Model"
        path_list = [
            model_path / "D2D" / "Model1" / "20200102030405",
            model_path / "D2D" / "Model1" / "20200102030406",
        ]
        [os.makedirs(path, exist_ok=True) for path in path_list]
        training_data_path = set_up_training_data_path
        Path(training_data_path.deleting_target_file_path()).touch()

        model_file_manager = set_up_model_file_manager
        result = await model_file_manager.delete_generation_dir()

        assert result is False

        def assert_exists(path):
            assert Path(path).exists() is True

        [assert_exists(path) for path in path_list]
        with open(training_data_path.deleting_target_file_path()) as f:
            assert f.read() == ""

    @pytest.mark.anyio
    async def test_delete_generation_dir_not_exists(
        self,
        tmp_path,
        caplog,
        set_up_training_data_path,
        set_up_model_file_manager,
        set_logger,
    ):
        """delete_generation_dir 成功(モデル削除済み)"""
        model_path = tmp_path / "Data" / "Model"
        exists_path = str(
            model_path / "D2D" / "Model1" / "20200102030405",
        )
        delete_path = str(model_path / "D2D" / "Model1" / "20200102030406")
        os.makedirs(exists_path, exist_ok=True)
        training_data_path = set_up_training_data_path
        Path(training_data_path.deleting_target_file_path()).write_text(
            f"D2D,Model1,20200102030405,{delete_path}\n"
        )

        model_file_manager = set_up_model_file_manager
        result = await model_file_manager.delete_generation_dir()

        assert result is True
        assert Path(exists_path).exists() is True
        assert Path(delete_path).exists() is False
        with open(training_data_path.deleting_target_file_path()) as f:
            assert f.read() == ""

        assert caplog.records[0].levelno == logging.INFO
        assert (
            caplog.records[0].message
            == f"[{delete_path!s}] not deleted because not exists."
        )

    @pytest.mark.anyio
    async def test_delete_generation_dir_invalid_format(
        self, tmp_path, set_up_training_data_path, set_up_model_file_manager
    ):
        """delete_generation_dir 成功(ファイルのフォーマットが不正)"""
        training_data_path = set_up_training_data_path
        Path(training_data_path.deleting_target_file_path()).write_text("abcdefg")

        model_file_manager = set_up_model_file_manager
        result = await model_file_manager.delete_generation_dir()

        assert result is True
        with open(training_data_path.deleting_target_file_path()) as f:
            assert f.read() == ""
