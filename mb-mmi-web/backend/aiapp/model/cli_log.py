import re
from datetime import datetime
from pathlib import Path

from aiapp.model.model_state import ModelState
from mbmmi.util.async_shutils import readlines

ERROR_STATE_TABLE = {
    0: {"message": "", "state": ModelState.FINISHED},
    1: {"message": "Unknown error", "state": ModelState.ERROR},
    2: {"message": "Cancel by user", "state": ModelState.CANCEL},
    3: {"message": "File read error", "state": ModelState.ERROR},
    4: {"message": "Preprocessing error", "state": ModelState.ERROR},
    5: {"message": "File write error", "state": ModelState.ERROR},
    6: {"message": "Training error", "state": ModelState.ERROR},
}

ERROR_RETURN_VALUE = (0, 0, "Unknown error", ModelState.ERROR)
DATE_FORMAT = "%Y-%m-%d %H:%M:%S"


async def read_cli_log(
    path: Path,
) -> tuple[int | None, int | None, str, ModelState]:
    """CLIのログを読み込み、execution_date,process_time,error,stateを取得する

    Args:
        path (Path): CLIログファイルのパス

    Returns:
        tuple[int | None, int | None, str, ModelState]:
          開始日時のタイムスタンプ, 所持時間(秒), メッセージ, モデル状態
    """
    execution_date = None
    process_time = None
    try:
        lines = await readlines(path)

        execution_date = int(datetime.strptime(lines[0][1:20], DATE_FORMAT).timestamp())
        last_line = lines[-1]
        process_time = (
            int(datetime.strptime(last_line[1:20], DATE_FORMAT).timestamp())
            - execution_date
        )

        match = re.search(r"status=\[(.*)\]", last_line)
        if not match:
            return ERROR_RETURN_VALUE
        return_code = match.group(1)
        message_state = ERROR_STATE_TABLE[int(return_code)]

        return (
            execution_date,
            process_time,
            message_state["message"],
            message_state["state"],
        )

    except Exception:
        return ERROR_RETURN_VALUE
