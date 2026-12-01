from collections.abc import Mapping, Sequence
from http import HTTPStatus
from logging import getLogger
from os import PathLike
from typing import Protocol, Self

import anyio
from anyio import TASK_STATUS_IGNORED, CancelScope, to_thread
from anyio.abc import TaskStatus
from httpx import AsyncClient, Client, HTTPError, Response
from mbmmi.db import tune_connection
from mbmmi.design import DesignInfo, upsert_designs
from orjson import loads
from sqlalchemy import Connection, NullPool, create_engine, delete
from sqlalchemy.event import listen
from sqlalchemy.exc import SQLAlchemyError

logger = getLogger(__name__)

DEFAULT_DDS_API = "http://ddsB:8000/api/designs"


class HttpClient(Protocol):
    # noinspection PyUnusedLocal
    def __init__(self, *, trust_env: bool = True):
        pass

    async def get(
        self, url: str, *, headers: Mapping[str, str] | None = None
    ) -> Response: ...

    async def __aenter__(self) -> Self:
        return self

    async def __aexit__(self, exc_type, exc_value, traceback) -> None:
        pass


async def watch_designs(
    database: str | PathLike[str],
    ddsapi: str = DEFAULT_DDS_API,
    *,
    interval: float = 5 * 60.0,
    http_client_class: type[HttpClient] = AsyncClient,
    sleep=anyio.sleep,
    task_status: TaskStatus[None] = TASK_STATUS_IGNORED,
) -> None:
    engine = create_engine(f"sqlite:///{database}", poolclass=NullPool)
    listen(engine, "connect", tune_connection)

    conn = await to_thread.run_sync(engine.connect)

    try:
        await to_thread.run_sync(_create_table, conn)

        task_status.started()

        etag: str | None = None

        async with http_client_class(trust_env=False) as client:
            while True:
                try:
                    response = await client.get(
                        ddsapi, headers={"if-none-match": etag} if etag else None
                    )

                    match response.status_code:
                        case HTTPStatus.NOT_MODIFIED:
                            pass

                        case HTTPStatus.OK:
                            await to_thread.run_sync(
                                _update_db, conn, loads(response.content)
                            )
                            etag = response.headers.get("etag")

                        case _:
                            response.raise_for_status()
                except HTTPError:
                    logger.exception("Failed to get a design list")
                    await to_thread.run_sync(_update_db, conn, None)
                    await sleep(60.0)
                else:
                    await sleep(interval)
    finally:
        with CancelScope(shield=True):
            await to_thread.run_sync(conn.close)


def _create_table(conn: Connection) -> None:
    with conn.begin():
        DesignInfo.metadata.create_all(conn)


def _update_db(conn: Connection, designs: Sequence | None) -> None:
    try:
        with conn.begin():
            if not designs:
                conn.execute(delete(DesignInfo))
                return

            conn.execute(
                delete(DesignInfo).where(
                    DesignInfo.name.not_in(design[0] for design in designs)
                )
            )
            upsert_designs(conn, designs)
    except SQLAlchemyError:
        logger.exception("Failed to update the design database")


def is_design_imported(name: str, ddsapi: str = DEFAULT_DDS_API) -> bool:
    with Client() as client:
        return client.get(f"{ddsapi}/{name}/status").text == "Imported"
