import os
import re
from pathlib import Path

import pytest

from aiapp.path import AiAppPath

from .file_manager_helper import (
    generation11,
    model_name1,
)


class TestSetToCancel:
    """set_to_cancelメソッドのテストクラス"""

    @pytest.mark.anyio
    async def test_set_to_cancel(self, set_up_model_file_manager, monkeypatch):
        """set_to_cancel"""
        work_dir = "/tmp/work"
        expected_process_time = 80
        expected_message = "cancel message"

        async def read_cli_log_mock(path):
            assert path == Path("/tmp/work/log/training_cli.log")
            return (None, expected_process_time, expected_message, None)

        monkeypatch.setattr("aiapp.model.cli_log.read_cli_log", read_cli_log_mock)

        def set_model_to_cancel_mock(
            conn, model_name, generation_name, process_time, message
        ):
            assert conn == model_file_manager.conn
            assert model_name == model_name1
            assert generation_name == generation11
            assert process_time == expected_process_time
            assert message == expected_message

        monkeypatch.setattr(
            "aiapp.model.table.set_model_to_cancel", set_model_to_cancel_mock
        )

        model_file_manager = set_up_model_file_manager
        await model_file_manager.set_to_cancel(
            model_name1,
            generation11,
            work_dir,
        )
        # TOCTOU修正により、exists()は使用されなくなりました

    @pytest.mark.anyio
    async def test_set_to_cancel_no_log(
        self, tmp_path, set_up_model_file_manager, monkeypatch
    ):
        """set_to_cancel 学習CLIログファイルなし"""
        work_dir = tmp_path / "work"
        os.makedirs(work_dir, exist_ok=True)
        expected_process_time = 0
        expected_message = "Cancel by user"

        ai_app_path = AiAppPath(work_dir)
        log_dir = Path(ai_app_path.log_dir())
        log_path = Path(ai_app_path.cli_log_path())

        # log_dirを事前に作成して、makedirs呼び出しを回避
        os.makedirs(log_dir, exist_ok=True)

        async def read_cli_log_mock(path):
            # ログファイルが存在しない場合の動作をシミュレート
            raise FileNotFoundError

        monkeypatch.setattr("aiapp.model.cli_log.read_cli_log", read_cli_log_mock)

        # makedirs のモックを追加して、anyio.to_thread.run_sync の問題を回避
        async def makedirs_mock(dirpath, exist_ok=True):
            os.makedirs(dirpath, exist_ok=exist_ok)

        monkeypatch.setattr("aiapp.model.file_manager.makedirs", makedirs_mock)

        def set_model_to_cancel_mock(
            conn, model_name, generation_name, process_time, message
        ):
            assert conn == model_file_manager.conn
            assert model_name == model_name1
            assert generation11 == generation11
            assert process_time == expected_process_time
            assert message == expected_message

        monkeypatch.setattr(
            "aiapp.model.table.set_model_to_cancel", set_model_to_cancel_mock
        )

        model_file_manager = set_up_model_file_manager
        await model_file_manager.set_to_cancel(
            model_name1,
            generation11,
            work_dir,
        )

        assert log_dir.exists() is True
        assert log_path.exists() is True
        with open(log_path) as f:
            lines = f.readlines()
        assert len(lines) == 1
        assert re.match(
            r"\[\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2},000\] "
            r"INFO Training CLI canceled before running. status=\[2\]",
            lines[0],
        )
