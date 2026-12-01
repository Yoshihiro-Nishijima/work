from contextlib import asynccontextmanager
from sys import argv

from anyio import create_task_group
from anyio.abc import TaskGroup
from fastapi import FastAPI
from fastapi.responses import ORJSONResponse

from .info import load_infos
from .routers import api
from .store import DesignStore, DesignStoreView, update_store
from .sync import LocalDDS, RemoteDDS, synchronize
from .watch import watch_designs


async def _start_design_synchronizer(tg: TaskGroup) -> DesignStoreView:
    local = LocalDDS(
        design_dir := "/design_data/design", data_dir := "/design_data/data"
    )
    remote = RemoteDDS("ddsA", design_dir)

    watch_event_stream = await tg.start(watch_designs, design_dir, data_dir)
    info_event_stream = await tg.start(load_infos, watch_event_stream)
    sync_event_stream = await tg.start(synchronize, info_event_stream, local, remote)
    return await tg.start(update_store, sync_event_stream)


# noinspection PyAsyncCall
@asynccontextmanager
async def _lifespan(_app: FastAPI):
    if not argv[0].endswith("uvicorn"):
        yield {"design_store": DesignStore()}
        return

    async with create_task_group() as tg:
        store = await _start_design_synchronizer(tg)

        try:
            yield {"design_store": store}
        finally:
            tg.cancel_scope.cancel()


app = FastAPI(
    default_response_class=ORJSONResponse,
    lifespan=_lifespan,
)

app.include_router(api.router, prefix="/api")
