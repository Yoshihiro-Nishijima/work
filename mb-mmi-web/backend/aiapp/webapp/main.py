from collections.abc import Callable
from contextlib import asynccontextmanager
from http import HTTPStatus
from os import fspath
from signal import SIGINT, SIGTERM
from sys import argv
from typing import Any

import anyio
from anyio import (
    open_signal_receiver,
)
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, ORJSONResponse
from mbmmi.env import get_settings
from mbmmi.model import ModelList
from starlette.middleware.cors import CORSMiddleware

from aiapp.webapp.job import watch_training_job
from aiapp.webapp.model import watch_deleteing_model

from .dependencies import init as init_dependencies
from .routers import (
    api,
)

init_dependencies()


async def _signal_handler(cancel: Callable[[], Any]):
    """シグナルハンドラー

    終了シグナル(SIGINT, SIGTERM)受信時にタスクを終了させる

    Args:
        cancel (Callable[[], Any]): タスクグループをキャンセルする関数
    """
    with open_signal_receiver(SIGINT, SIGTERM) as signals:
        async for _ in signals:
            cancel()
            return


@asynccontextmanager
async def _lifespan(_app: FastAPI):
    """APIサーバ動作時に起動する関数

    Args:
        _app (FastAPI): FastAPI
    """
    async with anyio.create_task_group() as tg:
        tg.start_soon(_signal_handler, tg.cancel_scope.cancel)
        tg.start_soon(watch_deleteing_model)
        tg.start_soon(watch_training_job)
        yield {
            "d2db_model_list": ModelList(fspath(get_settings().d2db_model_path())),
            "d2d_model_list": ModelList(fspath(get_settings().d2d_model_path())),
        }


@asynccontextmanager
async def _lifespan_test(_app: FastAPI):
    """ユニットテスト動作時に起動する関数

    学習ジョブ監視タスクは動作させない

    Args:
        _app (FastAPI): FastAPI
    """
    yield {
        "d2db_model_list": ModelList(fspath(get_settings().d2db_model_path())),
        "d2d_model_list": ModelList(fspath(get_settings().d2d_model_path())),
    }


if "pytest" in argv[0]:
    app = FastAPI(default_response_class=ORJSONResponse, lifespan=_lifespan_test)
else:
    app = FastAPI(
        default_response_class=ORJSONResponse,
        dependencies=None,
        lifespan=_lifespan,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

app.include_router(api.router, prefix="/api")


@app.exception_handler(RequestValidationError)
async def handler(request: Request, exc: RequestValidationError):
    print(exc)
    return JSONResponse(content={}, status_code=HTTPStatus.UNPROCESSABLE_CONTENT)
