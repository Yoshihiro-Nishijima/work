import logging
import os
from pathlib import Path

import pytest

from aiapp.model import file_manager


class TestGetDirs:
    """_get_dirsメソッドのテストクラス"""

    @pytest.mark.anyio
    async def test_get_dirs(
        self, tmp_path, set_up_training_data_path, set_up_model_file_manager, caplog
    ):
        """_get_dirs 成功"""
        model_path = tmp_path / "Data" / "Model"
        path_list = [
            model_path / "D2D" / "Model1" / "20200102030405",
            model_path / "D2D" / "Model1" / "20200102030406",
            model_path / "D2D" / "Model2" / "20200102030405",
            model_path / "D2DB" / "Model1" / "20200102030405",
        ]
        [os.makedirs(path, exist_ok=True) for path in path_list]

        # 不正なディレクトリ名は取得しないこと
        invalid_path_list = [
            model_path / "D2D" / "Model1" / "20200132030406",
            model_path / "D2D" / "Model1" / "abcdefg",
            model_path / "D2DD" / "Model3" / "20200102030405",
        ]
        [os.makedirs(path, exist_ok=True) for path in invalid_path_list]

        # symlinkは取得しないこと
        os.symlink(
            str(model_path / "D2D" / "Model1" / "20200102030406"),
            str(model_path / "D2D" / "Model1" / "20200102030407"),
        )
        os.symlink(
            str(model_path / "D2D" / "Model1" / "20200102030406"),
            str(model_path / "D2D" / "Model1" / "latest"),
        )

        # ファイルは取得しないこと
        Path(model_path / "D2D" / "Model1" / "20200102030408").touch()

        model_file_manager = set_up_model_file_manager
        dir_list = await model_file_manager._get_dirs(model_path, 3)  # noqa: SLF001 ユニットテストのため

        path_list.sort()
        dir_list.sort()

        def assert_dir(expected, actual):
            assert str(expected) == actual

        assert len(path_list) == len(dir_list)
        [assert_dir(path_list[idx], dir_list[idx]) for idx in range(len(dir_list))]

        # ログメッセージの内容を確認 (順序に依存しない)
        error_messages = [
            record.message
            for record in caplog.records
            if record.levelno == logging.ERROR
        ]
        expected_messages = {
            f"Directory[{model_path / 'D2D/Model1/abcdefg'}] is invalid model.",
            f"Directory[{model_path / 'D2D/Model1/20200132030406'}] is invalid model.",
            f"Directory[{model_path / 'D2DD'}] is invalid training type.",
        }
        assert len([msg for msg in error_messages if msg in expected_messages]) == 3

    @pytest.mark.anyio
    async def test_get_dirs_permission_error(
        self,
        tmp_path,
        set_up_model_file_manager,
        monkeypatch,
        caplog,
    ):
        """_get_dirs access denied returns empty list"""

        def scandir_mock(path):
            raise PermissionError

        monkeypatch.setattr(file_manager.os, "scandir", scandir_mock)

        model_file_manager = set_up_model_file_manager
        model_path = tmp_path / "Data" / "Model"

        caplog.set_level(logging.ERROR)

        dir_list = await model_file_manager._get_dirs(model_path, 3)  # noqa: SLF001

        assert dir_list == []
        assert any(
            record.message == f"{model_path} is not accessible."
            for record in caplog.records
        )
