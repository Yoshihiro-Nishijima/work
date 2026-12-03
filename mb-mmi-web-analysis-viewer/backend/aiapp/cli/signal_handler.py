import os
import shutil
import signal
import time
from logging import Logger, getLogger
from typing import Final

from anyio.abc import Process

import aiapp.training.training as training
from aiapp.cli.command_status import CommandStatus
from aiapp.cli.state import CliState

logger: Final[Logger] = getLogger(__name__)


def set_signal_handlers() -> None:
    """Ctrl+C(SIGINT), kill(SIGTERM) 受信時のシグナルハンドラを設定する"""
    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)


def reset_signal_handlers() -> None:
    """Ctrl+C(SIGINT), kill(SIGTERM) 受信時のシグナルハンドラを元に戻す"""
    signal.signal(signal.SIGINT, signal.SIG_DFL)
    signal.signal(signal.SIGTERM, signal.SIG_DFL)


def is_process_alive(pid: int) -> bool:
    """プロセス生存チェック

    Args:
        pid (int): プロセスID
    Returns:
        生存していればTrue
    """
    try:
        # プロセス存在確認のためシグナル0を送信
        os.kill(pid, 0)
    except OSError:
        return False
    return True


def terminate_ai_process(process: Process) -> None:
    """プロセスを終了させる

    プロセスにSIGTERMを送信する。それでも終了しない場合はSIGKILLを送信する。

    Args:
        process (Process): 終了させるプロセス
    """
    logger.debug(f"send SIGTERM to pid:{process.pid}.")
    process.terminate()

    count = 0
    while is_process_alive(process.pid) and count < 10:
        logger.debug(f"wait {count}.")
        time.sleep(0.5)
        count += 1

    # SIGTERM 送信後も終了しないならば、 SIGKILLを送信する
    if is_process_alive(process.pid):
        logger.debug(f"send SIGKILL to pid:{process.pid}.")
        process.kill()


def remove_tmp_dir(tmp_dir: str) -> None:
    """一時ディレクトリを削除する

    Args:
        tmp_dir (str): 一時ディレクトリ
    """
    try:
        # 同期的にディレクトリを削除し、例外は EAFP の形で処理させる。
        shutil.rmtree(tmp_dir)
    except FileNotFoundError:
        # ディレクトリが既に存在しない場合は削除の目的が達成されているため、何もしない
        pass
    except OSError:
        # FileNotFoundError以外のOS関連のエラーは記録する
        logger.exception(f"rmtree({tmp_dir}) error.")


def signal_handler(signum, _) -> None:
    """シグナルハンドラ

    Ctrl+C(SIGINT), kill(SIGTERM) 受信時処理

    Args:
        signum (int): シグナル
    """
    logger.info(f"signal {signum} recieved.")

    if CliState.ai_process and (CliState.ai_process.returncode is None):
        terminate_ai_process(CliState.ai_process)
        training.reset_gpu(CliState.gpu_id)

    if CliState.tmp_dir:
        remove_tmp_dir(CliState.tmp_dir)
    logger.info("Training is canceled.")
    logger.info(f"Ai CLI end. status=[{CommandStatus.INTERRUPTION_BY_USER}]")
    reset_signal_handlers()
    os._exit(CommandStatus.INTERRUPTION_BY_USER)
