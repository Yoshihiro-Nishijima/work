from logging import LogRecord
from logging.handlers import QueueHandler
from os.path import basename
from queue import SimpleQueue

import pytest
from anyio import create_task_group, create_udp_socket
from anyio.to_thread import run_sync
from mbmmi.logging import ConnectedDatagramHandler, udp_logging_server

# noinspection SpellCheckingInspection
pytestmark = pytest.mark.anyio


class TestUDPLoggingServer:
    # noinspection SpellCheckingInspection
    async def test_close(self):
        closed = False

        # noinspection SpellCheckingInspection
        async def _aclose() -> None:
            nonlocal closed
            closed = True
            await aclose()

        async with create_task_group() as tg:
            udp = await create_udp_socket(local_host="127.0.0.1")
            await tg.start(udp_logging_server, udp)
            aclose, udp.aclose = udp.aclose, _aclose

            # noinspection PyAsyncCall
            tg.cancel_scope.cancel()

        assert closed

    async def test_log(self) -> None:
        queue: SimpleQueue[LogRecord] = SimpleQueue()

        async with create_task_group() as tg:
            port = await tg.start(
                udp_logging_server,
                await create_udp_socket(local_host="127.0.0.1"),
                QueueHandler(queue),
            )

            handler = ConnectedDatagramHandler("127.0.0.1", port)

            try:
                await run_sync(
                    handler.handle,
                    LogRecord("name", 0, __file__, 10, "test", None, None),
                )
            finally:
                await run_sync(handler.close)

            record = await run_sync(queue.get)

            # noinspection PyAsyncCall
            tg.cancel_scope.cancel()

        assert record.name == "name"
        assert record.levelno == 0
        assert record.filename == basename(__file__)
        assert record.lineno == 10
        assert record.msg == "test"
