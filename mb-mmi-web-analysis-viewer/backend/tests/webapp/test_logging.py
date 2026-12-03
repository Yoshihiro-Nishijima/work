from copy import deepcopy

from uvicorn.config import LOGGING_CONFIG

from webapp.logging import logging_config


def test_logging_config():
    original = deepcopy(LOGGING_CONFIG)
    config = logging_config(12345)

    # logging_configで誤って変更していないか確認する
    assert LOGGING_CONFIG == original

    assert config == {
        "disable_existing_loggers": False,
        "formatters": {
            "access": {
                "()": "uvicorn.logging.AccessFormatter",
                "fmt": "[%(asctime)s #%(process)d] %(levelprefix)s %(client_addr)s - "
                '"%(request_line)s" %(status_code)s',
                "use_colors": False,
            },
            "default": {
                "()": "uvicorn.logging.DefaultFormatter",
                "fmt": "[%(asctime)s #%(process)d] %(levelprefix)s %(message)s",
                "use_colors": False,
            },
        },
        "handlers": {
            "access.queue": {
                "()": "webapp.logging._queue_handler",
                "formatter": "access",
                "port": 12345,
            },
            "default": {
                "class": "logging.StreamHandler",
                "formatter": "default",
                "stream": "ext://sys.stderr",
            },
            "default.queue": {
                "()": "webapp.logging._queue_handler",
                "formatter": "default",
                "port": 12345,
            },
        },
        "loggers": {
            "uvicorn": {
                "handlers": ["default", "default.queue"],
                "level": "INFO",
                "propagate": False,
            },
            "uvicorn.access": {
                "handlers": ["access.queue"],
                "level": "INFO",
                "propagate": False,
            },
            "uvicorn.error": {"level": "INFO"},
            "mbmmi": {
                "handlers": ["default", "default.queue"],
                "level": "INFO",
                "propagate": False,
            },
        },
        "version": 1,
    }
