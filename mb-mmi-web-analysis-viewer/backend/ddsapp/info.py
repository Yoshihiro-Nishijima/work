from collections.abc import Collection
from contextlib import suppress
from itertools import takewhile
from logging import Logger, getLogger
from math import inf
from os import PathLike, fstat
from os.path import basename, splitext
from pathlib import Path
from typing import Final, TextIO

from anyio import (
    TASK_STATUS_IGNORED,
    EndOfStream,
    create_memory_object_stream,
    to_thread,
)
from anyio.abc import TaskStatus
from anyio.streams.memory import MemoryObjectReceiveStream, MemoryObjectSendStream
from mbmmi.design.table import DesignInfo, Status

from .events import InfoEvent, WatchEvent

logger: Final[Logger] = getLogger(__name__)


def load(fp: TextIO, *, name="", mtime: int | None = None) -> DesignInfo:
    file_type = "(unknown)"
    cell: int | None = None
    layer: int | None = None
    layer_datatype_csv: str | None = None

    for line in fp:
        # noinspection SpellCheckingInspection
        match line.split(" : ", 1):
            case ["TargetFile", v]:
                name, file_type = name_and_file_type(v)

            case ["File Type     ", v]:
                file_type = v.rstrip()

            case ["Cell          ", v]:
                cell = int(v)

            case ["Total Layer   ", v]:
                layer = int(v)
                next(fp)
                layer_datatype_csv = ",".join(
                    line.split(maxsplit=1)[0]
                    for line in takewhile(_not_total_layer, fp)
                )

            case [s] if s.startswith("lvmkc normally end."):
                return DesignInfo(
                    name=name,
                    file_type=file_type,
                    status=Status.IMPORTED,
                    import_date=mtime,  # type: ignore[arg-type]
                    cell_num=cell,  # type: ignore[arg-type]
                    layer_num=layer,  # type: ignore[arg-type]
                    layer_datatype_csv=layer_datatype_csv,  # type: ignore[arg-type]
                )

            case [s] if s.startswith("lvmkc normally error."):
                return DesignInfo(
                    name=name,
                    file_type=file_type,
                    status=Status.ERROR,
                    cell_num=cell,  # type: ignore[arg-type]
                    layer_num=layer,  # type: ignore[arg-type]
                    layer_datatype_csv=layer_datatype_csv,  # type: ignore[arg-type]
                )

    return DesignInfo(
        name=name,
        file_type=file_type,
        status=Status.IMPORTING,
        cell_num=cell,  # type: ignore[arg-type]
        layer_num=layer,  # type: ignore[arg-type]
        layer_datatype_csv=layer_datatype_csv,  # type: ignore[arg-type]
    )


def loadfile(path: Path) -> DesignInfo:
    with path.open() as f:
        return load(f, name=path.stem, mtime=int(fstat(f.fileno()).st_mtime))


async def load_infos(
    watch_event_stream: MemoryObjectReceiveStream[WatchEvent],
    *,
    task_status: TaskStatus[MemoryObjectReceiveStream[InfoEvent]] = TASK_STATUS_IGNORED,
) -> None:
    send_stream, receive_stream = create_memory_object_stream(max_buffer_size=inf)

    with watch_event_stream, send_stream, suppress(EndOfStream):
        task_status.started(receive_stream)

        logger.debug("ready for loading design information files")

        while True:
            await _handle_watch_event(await watch_event_stream.receive(), send_stream)


def name_and_file_type(path: str | PathLike[str]) -> tuple[str, str]:
    name, ext = splitext(basename(path))

    match ext.rstrip():
        case ".gds":
            return name, "GDS"
        case ".oas":
            return name, "OASIS"
        case ext:
            return name, (ext[1:] or "(unknown)")


def _not_total_layer(s: str) -> bool:
    return not s.startswith("    Total ")


# noinspection PyAsyncCall
async def _handle_watch_event(
    event: WatchEvent, send_stream: MemoryObjectSendStream[InfoEvent]
) -> None:
    if designs := event.modified_designs:
        coro = to_thread.run_sync(_load_all, designs.values())
    else:
        coro = None

    if data := event.added_data:
        wait = []

        for path in data.values():
            name, file_type = name_and_file_type(path)
            wait.append(DesignInfo(name=name, file_type=file_type, status=Status.WAIT))
    else:
        wait = ()  # type: ignore[assignment]

    if designs := event.deleted_designs:
        deleted_designs: Collection[str] = designs.keys()
    else:
        deleted_designs = ()

    if data := event.deleted_data:
        deleted_data: Collection[str] = data.keys()
    else:
        deleted_data = ()

    if wait or deleted_designs or deleted_data:
        send_stream.send_nowait(
            InfoEvent(
                wait=wait, deleted_designs=deleted_designs, deleted_data=deleted_data
            )
        )

    if coro:
        send_stream.send_nowait(await coro)


def _load_all(paths: Collection[Path]) -> InfoEvent:
    importing = []
    imported = []
    errored = []

    for path in paths:
        # noinspection PyBroadException
        try:
            info = loadfile(path)
        except Exception:
            logger.exception(f"Failed to load design information file: {path}")
        else:
            match info.status:
                case Status.IMPORTING:
                    importing.append(info)
                case Status.IMPORTED:
                    imported.append(info)
                case Status.ERROR:
                    errored.append(info)

    return InfoEvent(importing=importing, imported=imported, errored=errored)
