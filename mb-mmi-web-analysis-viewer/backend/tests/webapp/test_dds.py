from collections.abc import Mapping
from functools import partial

import pytest
from anyio import Event, create_task_group, to_thread
from httpx import Response
from mbmmi.design import DesignInfo
from sqlalchemy import create_engine, insert, select
from webapp.dds import HttpClient, watch_designs

# noinspection SpellCheckingInspection
pytestmark = pytest.mark.anyio


async def test_watch_designs(tmp_path):
    response = Event()

    class Client(HttpClient):
        # noinspection PyProtocol
        async def get(
            self, url: str, *, headers: Mapping[str, str] | None = None
        ) -> Response:
            await response.wait()
            return Response(200, content=b'[["a", "GDS", 1, "Imported", 1, 1, "1/1"]]')

    async with create_task_group() as tg:

        async def cancel(_):
            # noinspection PyAsyncCall
            tg.cancel_scope.cancel()

        await tg.start(
            partial(watch_designs, http_client_class=Client, sleep=cancel),
            database := tmp_path / "design.db",
        )

        engine = create_engine(f"sqlite:///{database}")

        def insert_designs():
            with engine.connect() as conn, conn.begin():
                conn.execute(
                    insert(DesignInfo).values(
                        [
                            ["a", "GDS", 0, "Importing", 0, 0, ""],
                            ["b", "GDS", 0, "Imported", 0, 0, ""],
                        ]
                    )
                )

        try:
            await to_thread.run_sync(insert_designs)
        finally:
            # noinspection PyAsyncCall
            response.set()

    def get_designs():
        with engine.connect() as conn:
            return conn.execute(select(DesignInfo)).all()

    assert await to_thread.run_sync(get_designs) == [
        ("a", "GDS", 1, "Imported", 1, 1, "1/1")
    ]
