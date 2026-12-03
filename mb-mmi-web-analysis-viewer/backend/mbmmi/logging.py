from collections.abc import Buffer
from contextlib import suppress
from logging import Handler, LogRecord, makeLogRecord
from logging.handlers import DatagramHandler, QueueListener
from pickle import loads as unpickle
from queue import SimpleQueue
from socket import socket

from anyio import TASK_STATUS_IGNORED, CancelScope
from anyio.abc import SocketAttribute, TaskStatus, UDPSocket
from anyio.to_thread import run_sync


class ConnectedDatagramHandler(DatagramHandler):
    def makeSocket(self, timeout: float = 1) -> socket:  # noqa: N802
        s = super().makeSocket()
        s.connect(self.address)
        return s

    def send(self, s: Buffer):
        if self.sock is None:
            self.createSocket()

        self.sock.send(s)  # type: ignore[union-attr]


async def udp_logging_server(
    udp: UDPSocket,
    *handlers: Handler,
    task_status: TaskStatus[int] = TASK_STATUS_IGNORED,
):
    async with udp:
        queue: SimpleQueue[LogRecord] = SimpleQueue()

        def handle(data: bytes) -> None:
            with suppress(Exception):
                if len(data) > 4:
                    queue.put_nowait(makeLogRecord(unpickle(data[4:])))

        listener = QueueListener(queue, *handlers)
        listener.start()

        task_status.started(udp.extra(SocketAttribute.local_port))

        try:
            async for packet, _ in udp:
                handle(packet)
        finally:
            with CancelScope(shield=True):
                await run_sync(listener.stop)
