import anyio

from aiapp.cli.state import CliState
from aiapp.training.error import TrainingEngineError


async def run_training(
    python_path: str,
    script_path: str,
    system_parameter_path: str,
    training_parameter_path: str,
):
    """学習実行

    Args:
        python_path (str): pythonのパス
        script_path (str): 学習メインスクリプトのパス
        system_parameter_path (str): システムパラメータファイルのパス
        training_parameter_path (str): 学習パラメータファイルのパス
    """

    process = await anyio.open_process(
        [
            f"{python_path}",
            f"{script_path}",
            f"{system_parameter_path}",
            f"{training_parameter_path}",
        ],
        start_new_session=True,
    )
    CliState.ai_process = process
    returncode = await process.wait()
    if returncode != 0:
        raise TrainingEngineError
