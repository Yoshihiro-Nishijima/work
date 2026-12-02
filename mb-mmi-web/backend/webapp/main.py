from collections.abc import Callable
from contextlib import asynccontextmanager
from http import HTTPStatus
from os import fspath
from signal import SIGINT, SIGTERM
from sys import argv
from typing import Any

import anyio
import orjson
from fastapi import Depends, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, ORJSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.cors import CORSMiddleware

from mbmmi.analysis_viewer_histogram.snapshot import get_histogram_snapshot_manager
from mbmmi.dataset.create_job import get_job_registry
from mbmmi.dataset.table import init_dataset_db
from mbmmi.design.table import init_design_db
from mbmmi.env import get_settings
from mbmmi.model import ModelList
from mbmmi.model.table import init_model_db
from mbmmi.result.table import init_data_db
from mbmmi.user.table import init_user_db
from webapp.routers import adc_annotation, ai_training
from webapp.session_auth import SessionAuth, get_current_session
from webapp.tasks.cleanup_tmp_datasets import cleanup_tmp_datasets
from webapp.tasks.dataset_job import watch_dataset_job_timeout
from webapp.tasks.delete_job import watch_delete_job

from .dependencies import init as init_dependencies
from .routers import (
    adc,
    api,
    capture_rate_calculator,
    datasets,
    integrated_viewer,
    jobs,
    login,
    models,
    progress_monitor,
    results,
    segmentation,
    sfov_view,
    test_run,
    tool_data,
)
from .templates import dist

init_dependencies()


async def _signal_handler(cancel: Callable[[], Any]):
    """シグナルハンドラー

    終了シグナル(SIGINT, SIGTERM)受信時にタスクを終了させる

    Args:
        cancel (Callable[[], Any]): タスクグループをキャンセルする関数
    """
    with anyio.open_signal_receiver(SIGINT, SIGTERM) as signals:
        async for _ in signals:
            cancel()
            return


async def _cleanup_histogram_snapshots():
    manager = get_histogram_snapshot_manager()
    while True:
        await anyio.sleep(
            get_settings().analysis_viewer_snapshot_cleanup_interval_sec
        )
        await anyio.to_thread.run_sync(manager.cleanup)


@asynccontextmanager
async def _lifespan(_app: FastAPI):
    """APIサーバ動作時に起動する関数
    uvicornから直接起動した場合にserver.pyが読み込まれないためこちらで起動
    Args:
        _app (FastAPI): FastAPI
    """

    # 各種DBを初期化
    async with anyio.create_task_group() as tg:
        tg.start_soon(anyio.to_thread.run_sync, init_user_db, get_settings().user_db)
        tg.start_soon(
            anyio.to_thread.run_sync, init_design_db, get_settings().design_db
        )
        tg.start_soon(anyio.to_thread.run_sync, init_data_db, get_settings().data_db)
        tg.start_soon(anyio.to_thread.run_sync, init_dataset_db, get_settings())
        tg.start_soon(anyio.to_thread.run_sync, init_model_db, get_settings())

    snapshot_manager = get_histogram_snapshot_manager()
    await anyio.to_thread.run_sync(snapshot_manager.startup_cleanup)

    async with anyio.create_task_group() as tg:
        tg.start_soon(_signal_handler, tg.cancel_scope.cancel)
        tg.start_soon(cleanup_tmp_datasets, get_job_registry())
        tg.start_soon(_cleanup_histogram_snapshots)
        tg.start_soon(watch_delete_job)
        tg.start_soon(watch_dataset_job_timeout, get_job_registry())

        yield {
            "d2db_model_list": ModelList(fspath(get_settings().d2db_model_path())),
            "d2d_model_list": ModelList(fspath(get_settings().d2d_model_path())),
            "adc_model_list": ModelList(fspath(get_settings().adc_model_path())),
        }


if "pytest" in argv[0]:
    app = FastAPI(default_response_class=ORJSONResponse, lifespan=_lifespan)
else:
    app = FastAPI(
        default_response_class=ORJSONResponse,
        dependencies=[Depends(get_current_session)],
        lifespan=_lifespan,
    )
    app.add_middleware(
        CORSMiddleware,
        # Cookieを許可するオリジンを指定
        allow_origins=["http://localhost:5173"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

app.include_router(api.router, prefix="/api")
app.include_router(adc.router, prefix="/adc")
app.include_router(capture_rate_calculator.router, prefix="/capture-rate-calculator")
app.include_router(datasets.router, prefix="/datasets")
app.include_router(jobs.router, prefix="/jobs")
app.include_router(integrated_viewer.router, prefix="/integrated-viewer")
app.include_router(models.router, prefix="/models")
app.include_router(progress_monitor.router, prefix="/progress-monitor")
app.include_router(results.router, prefix="/results")
app.include_router(segmentation.router, prefix="/segmentation")
app.include_router(sfov_view.router, prefix="/SFovView")
app.include_router(test_run.router, prefix="/test-run")
app.include_router(tool_data.router, prefix="/tool-data")
app.include_router(login.router, prefix="/login")
app.include_router(ai_training.router, prefix="/ai-training")
app.include_router(adc_annotation.router, prefix="/adc-annotation")

app.mount("/", SessionAuth(StaticFiles(directory=dist, html=True)), name="dist")


@app.exception_handler(RequestValidationError)
async def handler(request: Request, exc: RequestValidationError):
    print(exc)
    simplified_errors = [
        {k: v for k, v in error.items() if k in {"loc", "msg", "type"}}
        for error in exc.errors()
    ]
    return JSONResponse(
        content=orjson.loads(orjson.dumps(simplified_errors)),
        status_code=HTTPStatus.UNPROCESSABLE_ENTITY,
    )
