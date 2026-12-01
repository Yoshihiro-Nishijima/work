from collections.abc import Callable
from logging import Formatter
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

from aiapp.model.file_manager import ModelFileManager
from aiapp.model.path import TrainingDataPath
from aiapp.model.table import init_model_db
from aiapp.webapp.logging import logger
from mbmmi.env import get_settings, init_settings
from mbmmi.logging import udp_logging_server

from .logging import logging_config


async def app_server(
    log_config: dict[str, Any] | str | None = None,
    *,
    host: str = "0.0.0.0",
    port: int = 8090,
    workers: int = 1,
):
    config = Config(
        "aiapp.webapp.main:app",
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
    settings = get_settings()
    async with create_task_group() as tglog:
        # 最初にロギングサーバを準備する
        port = await tglog.start(
            udp_logging_server,
            await create_udp_socket(local_host="127.0.0.1"),
            RotatingFileHandler(
                settings.log_dir / "mb-mmi-aiweb.log",
                maxBytes=1024 * 1024,
                backupCount=10,
            ),
        )
        config = logging_config(port)

        handler = RotatingFileHandler(
            settings.log_dir / "mb-mmi-aiweb.log",
            maxBytes=1024 * 1024,
            backupCount=10,
        )
        logger.setLevel(config["loggers"]["uvicorn"]["level"])
        handler.formatter = Formatter(config["formatters"]["default"]["fmt"])
        handler.formatter = Formatter(
            "[%(asctime)s #%(process)d] %(levelname)s: %(message)s"
        )
        logger.addHandler(handler)

        try:
            async with create_task_group() as tg:
                # シグナルハンドラを設定する
                tg.start_soon(_signal_handler, tg.cancel_scope.cancel)

                try:
                    init_model_db(settings)
                except Exception:
                    logger.exception("Creating Model DB File Failed.")
                    tg.cancel_scope.cancel()
                    return

                try:
                    await ModelFileManager(
                        TrainingDataPath(settings.training_data_dir)
                    ).add_all_generations()

                except Exception:
                    logger.exception("Inserting to Model DB Failed.")
                    tg.cancel_scope.cancel()
                    return

                # アプリケーションサーバを起動する
                tg.start_soon(app_server, config)

        finally:
            # noinspection PyAsyncCall
            tglog.cancel_scope.cancel()


def main():
    init_settings()

    run(_main, backend_options={"use_uvloop": True})
