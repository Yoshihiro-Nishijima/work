"""
学習AIのモック
mb-mmi-train とは別のプロセスで動作する
"""

import configparser
import random
import signal
import sys
from pathlib import Path

from anyio import (
    CancelScope,
    create_task_group,
    open_signal_receiver,
    run,
    sleep,
)

from mbmmi.util import async_shutils

wait_sec = 30


async def write_files(
    scope: CancelScope,
    log_path: str,
    progress_path: str,
    metrics_path: str,
    iteration: int,
):
    """一定間隔でファイルに出力
    Args:
        scope (CancelScope): キャンセルスコープ
        log_path (str): ログパス
        progress_path (str): 学習進捗ファイルパス
        metrics_path (str): 学習ロス値ファイルパス
        iteration (int): 繰り返し回数
    """
    for i in range(wait_sec):
        await async_shutils.write(
            Path(progress_path),
            f"{i} {wait_sec}",
        )
        await async_shutils.write(
            Path(metrics_path),
            f"{int(iteration * i / wait_sec * random.uniform(0.9, 1.1))} "
            f"{int(i / 10)} {i}\n",
            mode="a",
        )
        await async_shutils.write(Path(log_path), f"{i}/{wait_sec}\n", mode="a")
        await sleep(1)
    scope.cancel()


signum_g = 0


async def _signal_handler(scope: CancelScope, log_path: str):
    """シグナルハンドラ

    Ctrl+C(SIGINT), kill(SIGTERM) 受信時処理

    Args:
        scope (CancelScope): キャンセルスコープ
        log_path (str): ログパス
    """
    with open_signal_receiver(signal.SIGINT, signal.SIGTERM) as signals:
        async for signum in signals:
            global signum_g
            signum_g = signum
            await async_shutils.write(
                Path(log_path),
                f"signal {signum} recieved.\n",
                mode="a",
            )
            if signum == signal.SIGTERM:
                # SIGTERM で終了させる場合は以下を有効にする
                scope.cancel()
                # SIGTERM で終了させない場合は以下を有効にする
                # pass


async def main():
    """mockメイン"""
    config = configparser.ConfigParser()

    config.read_string(await async_shutils.read(Path(sys.argv[2])))

    log_path = config["Common"].get(
        "ILogPath", config["Common"].get("ILogFilePath", "./run_training.log")
    )
    await async_shutils.write(
        Path(log_path),
        f"mock training start {sys.argv[0]} {sys.argv[1]} {sys.argv[2]}\n",
        mode="a",
    )
    iteration = int(config["Common"]["Iteration"])
    progress_path = config["Common"]["OProgressFilePath"]
    metrics_path = config["Common"]["OMetricsFilePath"]
    async with create_task_group() as tg:
        tg.start_soon(_signal_handler, tg.cancel_scope, log_path)
        tg.start_soon(
            write_files,
            tg.cancel_scope,
            log_path,
            progress_path,
            metrics_path,
            iteration,
        )
    await async_shutils.write(
        Path(log_path),
        f"mock write result files {signum_g}\n",
        mode="a",
    )

    await async_shutils.write(Path(log_path), "mock training end\n", mode="a")
    return 0


if __name__ == "__main__":
    run(main)
