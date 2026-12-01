from datetime import datetime

import pytest

from aiapp.model.cli_log import read_cli_log
from aiapp.model.table import ModelState

expected_execution_date = datetime(2025, 6, 13, 9, 58, 21).timestamp()
expected_process_time = 1203


@pytest.mark.parametrize(
    ("cli_status", "expected_message", "expected_state"),
    [
        (0, "", ModelState.FINISHED),
        (1, "Unknown error", ModelState.ERROR),
        (2, "Cancel by user", ModelState.CANCEL),
        (3, "File read error", ModelState.ERROR),
        (4, "Preprocessing error", ModelState.ERROR),
        (5, "File write error", ModelState.ERROR),
        (6, "Training error", ModelState.ERROR),
    ],
)
@pytest.mark.anyio
async def test_read_cli_log(tmp_path, cli_status, expected_message, expected_state):
    """read_cli_log 通常時"""
    log_path = tmp_path / "cli.log"
    log_path.write_text(
        "[2025-06-13 09:58:21,225] INFO Training start.\n"
        f"[2025-06-13 10:18:24,829] INFO Training CLI end. status=[{cli_status}]\n"
    )

    execution_date, process_time, message, state = await read_cli_log(log_path)

    assert execution_date == expected_execution_date
    assert process_time == expected_process_time
    assert message == expected_message
    assert state == expected_state


@pytest.mark.anyio
async def test_read_cli_log_invalid_format(tmp_path):
    """read_cli_log フォーマット異常時"""
    log_path = tmp_path / "cli.log"
    log_path.write_text("[2025-06-13 09:58:21,225] INFO Training start.\n")

    execution_date, process_time, message, state = await read_cli_log(log_path)

    assert execution_date == 0
    assert process_time == 0
    assert message == "Unknown error"
    assert state == ModelState.ERROR


@pytest.mark.anyio
async def test_read_cli_log_no_file(tmp_path):
    """read_cli_log ファイルなし"""
    log_path = tmp_path / "cli.log"

    execution_date, process_time, message, state = await read_cli_log(log_path)

    assert execution_date == 0
    assert process_time == 0
    assert message == "Unknown error"
    assert state == ModelState.ERROR
