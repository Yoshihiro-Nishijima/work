from collections.abc import Callable
from logging.handlers import RotatingFileHandler
from signal import SIGINT, SIGTERM
from typing import Any

from anyio import (
    create_task_group,
    create_udp_socket,
    open_signal_receiver,
    run,
    to_thread,
)
from uvicorn import Config, Server
from uvicorn.config import LOGGING_CONFIG
from uvicorn.supervisors import Multiprocess

from mbmmi.adc.workspace import clean_adc_workspaces_periodically
from mbmmi.env import get_settings, init_settings
from mbmmi.logging import udp_logging_server

from .dds import watch_designs
from .logging import logging_config
from .storage import watch_storage


async def app_server(
    log_config: dict[str, Any] | str | None = None,
    *,
    host: str = "0.0.0.0",
    port: int = 8080,
    workers: int = 1,
):
    config = Config(
        "webapp.main:app",
        host=host,
        port=port,
        workers=workers,
        log_config=log_config if log_config else LOGGING_CONFIG,
    )
    supervisor = Multiprocess(
        config, target=Server(config).run, sockets=[config.bind_socket()]
    )

    await to_thread.run_sync(supervisor.run)


async def _signal_handler(cancel: Callable[[], Any]):
    with open_signal_receiver(SIGINT, SIGTERM) as signals:
        async for _ in signals:
            cancel()
            return


async def _main():
    async with create_task_group() as tglog:
        # 最初にロギングサーバを準備する
        port = await tglog.start(
            udp_logging_server,
            await create_udp_socket(local_host="127.0.0.1"),
            RotatingFileHandler(
                get_settings().log_dir / "mb-mmi-web.log",
                maxBytes=1024 * 1024,
                backupCount=10,
            ),
        )

        try:
            async with create_task_group() as tg:
                # シグナルハンドラを設定する
                tg.start_soon(_signal_handler, tg.cancel_scope.cancel)

                # バックグラウンドタスクを開始する
                tg.start_soon(watch_storage)
                await tg.start(watch_designs, get_settings().design_db)

                # アプリケーションサーバを起動する
                tg.start_soon(app_server, logging_config(port))

                # 古いADCワークスペースを定期的に削除する
                tg.start_soon(clean_adc_workspaces_periodically, get_settings().tmp_dir)
        finally:
            # noinspection PyAsyncCall
            tglog.cancel_scope.cancel()


def main():
    init_settings()

    run(_main, backend_options={"use_uvloop": True})
