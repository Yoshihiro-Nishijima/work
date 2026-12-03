from pathlib import Path

import pytest

from .file_manager_helper import (
    generation11,
    model_name1,
)


class TestSetToFinished:
    """set_to_finishedメソッドのテストクラス"""

    @pytest.mark.anyio
    async def test_set_to_finished(self, set_up_model_file_manager, monkeypatch):
        """set_to_finished"""
        work_dir = "/tmp/work"
        expected_process_time = 80

        async def read_cli_log_mock(path):
            assert path == Path("/tmp/work/log/training_cli.log")
            return (None, expected_process_time, None, None)

        monkeypatch.setattr("aiapp.model.cli_log.read_cli_log", read_cli_log_mock)

        def set_model_to_finished_mock(conn, model_name, generation_name, process_time):
            assert conn == model_file_manager.conn
            assert model_name == model_name1
            assert generation_name == generation11
            assert process_time == expected_process_time

        monkeypatch.setattr(
            "aiapp.model.table.set_model_to_finished", set_model_to_finished_mock
        )
        model_file_manager = set_up_model_file_manager
        await model_file_manager.set_to_finished(model_name1, generation11, work_dir)
