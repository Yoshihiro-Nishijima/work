import os
from collections.abc import Awaitable, Callable, Iterator, MutableMapping
from contextlib import suppress
from logging import Logger, getLogger
from math import inf
from os import O_DIRECTORY, O_RDONLY, PathLike, fdopen, lstat, unlink
from stat import S_ISREG
from typing import Any, Final

from anyio import (
    TASK_STATUS_IGNORED,
    EndOfStream,
    create_memory_object_stream,
    sleep,
    to_thread,
)
from anyio.abc import TaskStatus
from anyio.streams.memory import MemoryObjectSendStream
from mbmmi.design import DesignInfo, Status

from .events import SyncEvent
from .info import load, name_and_file_type

logger: Final[Logger] = getLogger(__name__)


async def accept_recover(
    sync_event_stream: MemoryObjectSendStream[SyncEvent],
    design_dir: str | PathLike[str],
    data_dir: str | PathLike[str],
    synchronize_all_designs: Callable[[], Awaitable[bool]],
    start_soon: Callable[[Callable[[], Awaitable[None]]], None],
    *,
    delay: float = 720.0,
    task_status: TaskStatus[MemoryObjectSendStream[int]] = TASK_STATUS_IGNORED,
) -> None:
    send_recover_stream, recover_event_stream = create_memory_object_stream(
        max_buffer_size=inf
    )

    with recover_event_stream, sync_event_stream:
        task_status.started(send_recover_stream)

        modified_since = await recover(
            design_dir, data_dir, synchronize_all_designs, sync_event_stream.send_nowait
        )
        running = False

        async def run() -> None:
            nonlocal modified_since, running

            next_delay = delay

            while modified_since is not None:
                await sleep(next_delay)

                since = modified_since
                modified_since = None

                retry = await recover(
                    design_dir,
                    data_dir,
                    synchronize_all_designs,
                    sync_event_stream.send_nowait,
                    since,
                )

                if retry is None:
                    # リカバー成功したので、即座に要求を処理する
                    next_delay = 0.0
                else:
                    next_delay = delay

                    # noinspection PyTypeChecker
                    if modified_since is None or retry < modified_since:
                        modified_since = retry

            running = False

        if modified_since is not None:
            running = True
            start_soon(run)

        with suppress(EndOfStream):
            while True:
                next_since = await recover_event_stream.receive()

                if modified_since is None or next_since < modified_since:
                    modified_since = next_since

                if not running:
                    running = True
                    start_soon(run)


async def recover(
    design_dir: str | PathLike[str],
    data_dir: str | PathLike[str],
    synchronize_all_designs: Callable[[], Awaitable[bool]],
    send_sync_event: Callable[[SyncEvent], Any],
    modified_since: int = 0,
) -> None | int:
    begins = await to_thread.run_sync(
        scan_designs, design_dir, data_dir, modified_since
    )

    if not begins:
        return None

    if not await synchronize_all_designs():
        return modified_since

    currents = await to_thread.run_sync(
        scan_designs, design_dir, data_dir, modified_since
    )
    if not currents:
        return None

    modified: list[str] = []
    mtime: int | None = None

    # 同期前後で状態が変わったか確認する
    for name, current in currents.items():
        if current.status != Status.IMPORTED:
            continue

        if (begin := begins.get(name)) and begin.import_date == current.import_date:
            continue

        # 状態が変わった
        modified.append(name)

        if mtime is None or current.import_date < mtime:
            mtime = current.import_date

    # 状態が変わったものは更新しない
    for name in modified:
        del currents[name]

    if currents:
        send_sync_event(SyncEvent(currents.values(), ()))

    if mtime is not None:
        return mtime

    return None


# noinspection PyBroadException
def scan_designs(
    design_dir: str | PathLike[str],
    data_dir: str | PathLike[str],
    modified_since: int = 0,
    *,
    scandir=os.scandir,
) -> MutableMapping[str, DesignInfo]:
    infos = {}
    fd = os.open(design_dir, O_DIRECTORY)

    try:
        with scandir(fd) as it:
            for entry in it:
                if entry.name.startswith("."):
                    pass
                elif entry.name.endswith(".info"):
                    name = entry.name[:-5]

                    if name in infos:
                        continue

                    try:
                        mtime = int(entry.stat(follow_symlinks=False).st_mtime)

                        if mtime < modified_since:
                            continue

                        with fdopen(os.open(entry.name, O_RDONLY, dir_fd=fd)) as f:
                            info = load(f, name=name, mtime=mtime)
                    except Exception:
                        logger.exception(
                            f"Failed to load design information file: {entry.name}"
                        )
                    else:
                        if info.status == Status.IMPORTED:
                            # キャッシュが無ければinfoファイルを削除する
                            try:
                                if not S_ISREG(
                                    lstat(name + ".lvcache", dir_fd=fd).st_mode
                                ):
                                    _unlink(entry.name, fd)
                                    continue
                            except OSError:
                                _unlink(entry.name, fd)
                                continue

                        infos[name] = info
                elif entry.name.endswith(".lvcache"):
                    name = entry.name[:-8]

                    if name in infos:
                        continue

                    if not entry.is_file(follow_symlinks=False):
                        continue

                    file = name + ".info"

                    try:
                        mtime = int(lstat(file, dir_fd=fd).st_mtime)

                        if mtime < modified_since:
                            continue

                        with fdopen(os.open(file, O_RDONLY, dir_fd=fd)) as f:
                            info = load(f, name=name, mtime=mtime)
                    except FileNotFoundError:
                        # infoファイルが無ければキャッシュを削除する
                        _unlink(entry.name, fd)
                    except Exception:
                        logger.exception(
                            f"Failed to load design information file: {file}"
                        )
                    else:
                        infos[name] = info
    finally:
        os.close(fd)

    infos.update(_scan_waiting(data_dir, fd, modified_since))

    return infos


def _scan_waiting(
    data_dir: str | PathLike[str],
    design_fd: int,
    modified_since: int,
    *,
    scandir=os.scandir,
) -> Iterator[tuple[str, DesignInfo]]:
    with scandir(data_dir) as it:
        for entry in it:
            if entry.name.startswith("."):
                continue

            name, file_type = name_and_file_type(entry.name)

            if file_type not in ("GDS", "OASIS"):
                continue

            if not entry.is_file():
                continue

            try:
                if int(entry.stat(follow_symlinks=False).st_mtime) < modified_since:
                    continue
            except OSError:
                continue

            try:
                lstat(name + ".info", dir_fd=design_fd)
            except OSError:
                yield (
                    name,
                    DesignInfo(name=name, file_type=file_type, status=Status.WAIT),
                )


def _unlink(name: str, dir_fd: int) -> None:
    try:
        unlink(name, dir_fd=dir_fd)
    except FileNotFoundError:
        pass
    except OSError:
        logger.exception(f"Failed to remove {name}")
    else:
        logger.info(f"Remove {name}")
