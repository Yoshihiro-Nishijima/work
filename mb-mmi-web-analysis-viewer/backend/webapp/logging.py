from logging import LogRecord, getLogger
from logging.handlers import QueueHandler, QueueListener
from queue import SimpleQueue

from uvicorn.config import LOGGING_CONFIG

from mbmmi.logging import ConnectedDatagramHandler

logger = getLogger("uvicorn.mmi")


# Python 3.12からdictConfigでQueueHandlerとQueueListenerを設定できる
# Python 3.11では設定できないのでハックする
_queue: SimpleQueue[LogRecord]


def _init_queue(port: int) -> SimpleQueue[LogRecord]:
    global _queue

    try:
        return _queue
    except NameError:
        pass

    _queue = SimpleQueue()

    QueueListener(_queue, ConnectedDatagramHandler("127.0.0.1", port)).start()

    return _queue


def _queue_handler(port: int) -> QueueHandler:
    return QueueHandler(_init_queue(port))


def logging_config(port: int):
    cfg = LOGGING_CONFIG.copy()
    formatters = cfg["formatters"] = cfg["formatters"].copy()
    handlers = cfg["handlers"] = cfg["handlers"].copy()
    loggers = cfg["loggers"] = cfg["loggers"].copy()

    default_formatter = formatters["default"] = formatters["default"].copy()
    default_formatter.update(
        fmt="[%(asctime)s #%(process)d] " + default_formatter["fmt"],
        use_colors=False,
    )

    access_formatter = formatters["access"] = formatters["access"].copy()
    access_formatter.update(
        fmt="[%(asctime)s #%(process)d] " + access_formatter["fmt"],
        use_colors=False,
    )

    queue_handler = f"{__name__}._queue_handler"

    del handlers["access"]
    handlers["default.queue"] = {
        "formatter": "default",
        "()": queue_handler,
        "port": port,
    }
    handlers["access.queue"] = {
        "formatter": "access",
        "()": queue_handler,
        "port": port,
    }

    uvicorn = loggers["uvicorn"] = loggers["uvicorn"].copy()
    uvicorn["handlers"] = ["default", "default.queue"]

    access = loggers["uvicorn.access"] = loggers["uvicorn.access"].copy()
    access["handlers"] = ["access.queue"]

    # mbmmiパッケージのロガー追加
    mbmmi = loggers["mbmmi"] = loggers["uvicorn"].copy()
    mbmmi["handlers"] = ["default", "default.queue"]

    return cfg
