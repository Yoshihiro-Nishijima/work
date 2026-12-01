from contextlib import closing
from logging import Logger, getLogger
from math import inf
from os import PathLike
from typing import TYPE_CHECKING, Final, cast

from anyio import (
    TASK_STATUS_IGNORED,
    create_memory_object_stream,
    to_thread,
    wait_readable,
)
from anyio.abc import TaskStatus
from anyio.streams.memory import MemoryObjectReceiveStream

from ._watch import Directory as Directory
from ._watch import Event as Event
from ._watch import EventType as EventType
from ._watch import create_design_inotify
from .events import WatchEvent

if TYPE_CHECKING:
    from socket import socket

logger: Final[Logger] = getLogger(__name__)


async def watch_designs(
    design_dir: str | PathLike[str],
    data_dir: str | PathLike[str],
    *,
    task_status: TaskStatus[
        MemoryObjectReceiveStream[WatchEvent]
    ] = TASK_STATUS_IGNORED,
) -> None:
    inotify = await to_thread.run_sync(create_design_inotify, design_dir, data_dir)
    send_stream, receive_stream = create_memory_object_stream(max_buffer_size=inf)

    with send_stream, closing(inotify):
        task_status.started(receive_stream)

        logger.debug("ready for watching designs")

        while True:
            await wait_readable(cast("socket", inotify))

            if changes := inotify.read_nonblock():
                # noinspection PyAsyncCall
                send_stream.send_nowait(WatchEvent(design_dir, data_dir, changes))
