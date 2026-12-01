from datetime import datetime
from pathlib import Path

import pytest

from .file_manager_helper import (
    generation11,
    model_name1,
)


class TestSetToError:
    """set_to_errorメソッドのテストクラス"""

    @pytest.mark.anyio
    async def test_set_to_error(self, set_up_model_file_manager, monkeypatch):
        """set_to_error"""
        work_dir = "/tmp/work"
        expected_process_time = 80
        expected_message = "error message"
        expected_execution_date = datetime(2000, 1, 2, 3, 4, 5)

        async def read_cli_log_mock(path):
            assert path == Path("/tmp/work/log/training_cli.log")
            return (None, expected_process_time, expected_message, None)

        monkeypatch.setattr("aiapp.model.cli_log.read_cli_log", read_cli_log_mock)

        def set_model_to_error_mock(
            conn, model_name, generation_name, process_time, message, execution_date
        ):
            assert conn == model_file_manager.conn
            assert model_name == model_name1
            assert generation_name == generation11
            assert process_time == expected_process_time
            assert message == expected_message
            assert execution_date == int(expected_execution_date.timestamp())

        monkeypatch.setattr(
            "aiapp.model.table.set_model_to_error", set_model_to_error_mock
        )
        model_file_manager = set_up_model_file_manager
        await model_file_manager.set_to_error(
            model_name1, generation11, work_dir, expected_execution_date
        )

    @pytest.mark.anyio
    async def test_set_to_error_no_execution_date(
        self, set_up_model_file_manager, monkeypatch
    ):
        """set_to_error"""
        work_dir = "/tmp/work"
        expected_process_time = 80
        expected_message = "error message"

        async def read_cli_log_mock(path):
            assert path == Path("/tmp/work/log/training_cli.log")
            return (None, expected_process_time, expected_message, None)

        monkeypatch.setattr("aiapp.model.cli_log.read_cli_log", read_cli_log_mock)

        def set_model_to_error_mock(
            conn, model_name, generation_name, process_time, message, execution_date
        ):
            assert conn == model_file_manager.conn
            assert model_name == model_name1
            assert generation_name == generation11
            assert process_time == expected_process_time
            assert message == expected_message
            assert execution_date is None

        monkeypatch.setattr(
            "aiapp.model.table.set_model_to_error", set_model_to_error_mock
        )
        model_file_manager = set_up_model_file_manager
        await model_file_manager.set_to_error(model_name1, generation11, work_dir)
