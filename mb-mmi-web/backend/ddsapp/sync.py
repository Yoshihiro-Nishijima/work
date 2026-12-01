import os
from collections.abc import Awaitable, Callable, Collection
from contextlib import suppress
from logging import Logger, getLogger
from math import inf
from os import O_DIRECTORY, O_PATH, PathLike, fspath, lstat
from os.path import join as join_path
from shlex import join, quote
from stat import S_ISREG
from subprocess import DEVNULL, CompletedProcess
from typing import Final, TypeVar, cast

import anyio
from anyio import (
    TASK_STATUS_IGNORED,
    EndOfStream,
    Lock,
    create_memory_object_stream,
    create_task_group,
    to_thread,
)
from anyio.abc import TaskStatus
from anyio.streams.memory import MemoryObjectReceiveStream, MemoryObjectSendStream
from mbmmi.design import DesignInfo

from .events import InfoEvent, SyncEvent
from .recover import accept_recover

logger: Final[Logger] = getLogger(__name__)


def _log_result(result: CompletedProcess[bytes]):
    command = join(result.args)

    if result.returncode == 0:
        logger.info(
            f"{command}\n{result.stdout.rstrip().decode(errors='replace')}"
            if result.stdout
            else command
        )

        return True
    else:
        logger.error(
            f"{command} (exit {result.returncode})\n"
            f"{result.stderr.rstrip().decode(errors='replace')}"
        )

        return False


_T = TypeVar("_T", bound=str | DesignInfo)


class LocalDDS:
    def __init__(
        self,
        design_dir: PathLike[str] | str,
        data_dir: PathLike[str] | str,
        *,
        run_process=anyio.run_process,
    ):
        self._design_dir = fspath(design_dir)
        self._data_dir = data_dir
        self._run_process = run_process

    @property
    def design_dir(self):
        return self._design_dir

    @property
    def data_dir(self):
        return self._data_dir

    async def remove_designs(self, names: Collection[str]) -> bool:
        return _log_result(
            await self._run_process(
                ["rm", "--force", *(name + ".lvcache" for name in names)],
                stdout=DEVNULL,
                check=False,
                cwd=self._design_dir,
            )
        )

    def find_info_exists(
        self, infos: Collection[_T], exists: bool = True
    ) -> Collection[_T]:
        return self._find_exists(infos, ".info", exists)

    def find_cache_exists(
        self, infos: Collection[_T], exists: bool = True
    ) -> Collection[_T]:
        return self._find_exists(infos, ".lvcache", exists)

    def _find_exists(
        self, infos: Collection[_T], ext: str, exists: bool
    ) -> Collection[_T]:
        match infos:
            # 1つが圧倒的に多いので最適化する
            case [info]:
                return (
                    infos
                    if exists
                    == _is_file(
                        join_path(
                            self._design_dir,
                            getattr(info, "name", info),  # type: ignore[arg-type]
                        ),
                        ext,
                        None,
                    )
                    else ()
                )
            case []:
                return infos

        fd = os.open(self._design_dir, O_PATH | O_DIRECTORY)

        try:
            return [
                info
                for info in infos
                if exists
                == _is_file(
                    getattr(info, "name", info),
                    ext,
                    fd,  # type: ignore[arg-type]
                )
            ]
        finally:
            os.close(fd)


def _is_file(name: str, ext: str, dir_fd: int | None) -> bool:
    try:
        return S_ISREG(lstat(name + ext, dir_fd=dir_fd).st_mode)
    except OSError:
        return False


class RemoteDDS:
    def __init__(
        self,
        host: str,
        design_dir: PathLike[str] | str,
        *,
        run_process=anyio.run_process,
    ):
        self._host = host
        self._design_dir = fspath(design_dir)
        self._run_process = run_process
        self._rsync_lock = Lock()

    async def push_designs(self, names: Collection[str]) -> bool:
        async with self._rsync_lock:
            result = await self._run_process(
                [
                    "rsync",
                    "--verbose",
                    *(name + ".lvcache" for name in names),
                    f"{self._host}::design",
                ],
                check=False,
                cwd=self._design_dir,
            )

        return _log_result(result)

    async def remove_designs(self, names: Collection[str]) -> bool:
        return _log_result(
            await self._run_process(
                [
                    "ssh",
                    "-o",
                    "BatchMode=yes",
                    self._host,
                    (
                        f"cd {quote(self._design_dir)} && rm --force "
                        f"{join(name + '.lvcache' for name in names)}"
                    ),
                ],
                stdout=DEVNULL,
                check=False,
            )
        )

    async def synchronize_all_designs(self) -> bool:
        async with self._rsync_lock:
            result = await self._run_process(
                [
                    "rsync",
                    "--verbose",
                    "--dirs",
                    "--delete",
                    "--include=*.lvcache",
                    "--exclude=*",
                    "./",
                    f"{self._host}::design",
                ],
                check=False,
                cwd=self._design_dir,
            )

        return _log_result(result)


async def synchronize(
    info_event_stream: MemoryObjectReceiveStream[InfoEvent],
    local: LocalDDS,
    remote: RemoteDDS,
    *,
    recover=accept_recover,
    task_status: TaskStatus[MemoryObjectReceiveStream[SyncEvent]] = TASK_STATUS_IGNORED,
) -> None:
    send_sync_stream, receive_sync_stream = create_memory_object_stream(
        max_buffer_size=inf
    )

    with info_event_stream, send_sync_stream:
        task_status.started(receive_sync_stream)

        async with create_task_group() as tg:
            recover_event_stream = await tg.start(
                recover,
                send_sync_stream.clone(),
                local.design_dir,
                local.data_dir,
                remote.synchronize_all_designs,
                tg.start_soon,
            )
            pusher = await tg.start(
                _pusher,
                remote.push_designs,
                local.find_cache_exists,
                send_sync_stream.clone(),
                recover_event_stream,
            )
            cleaner = await tg.start(
                _cleaner,
                local.remove_designs,
                remote.remove_designs,
                tg.start_soon,
            )

            with pusher, cleaner, suppress(EndOfStream):
                logger.debug("ready for synchronization")

                while True:
                    await _handle_info_event(
                        await info_event_stream.receive(),
                        pusher,
                        cleaner,
                        local.find_info_exists,
                        send_sync_stream,
                    )


# noinspection PyAsyncCall
async def _handle_info_event(
    event: InfoEvent,
    pusher: MemoryObjectSendStream[Collection[DesignInfo]],
    cleaner: MemoryObjectSendStream[Collection[str]],
    find_info_exists: Callable[[Collection[str], bool], Collection[str]],
    send_stream: MemoryObjectSendStream[SyncEvent],
) -> None:
    if imported := event.imported:
        pusher.send_nowait(imported)

    if designs := event.deleted_designs:
        cleaner.send_nowait(designs)

    # /design_data/dataのファイルが削除されても
    # インポート中、またはインポート済みのデザインの可能性があるため
    # infoファイルが存在するデザインは削除しない
    if data := event.deleted_data:
        try:
            data = await to_thread.run_sync(find_info_exists, data, False)
        except OSError:
            # アクセスできないときは、問答無用で削除する
            logger.exception("Cannot open design directory")

    # deleted_designsは削除したものとして扱うと
    # imported以外は同期する必要がないので、すぐに送信する
    updated = [*event.wait, *event.importing, *event.errored]
    deleted = [*designs, *data]

    if updated or deleted:
        send_stream.send_nowait(SyncEvent(updated, deleted))


async def _pusher(
    push_designs: Callable[[Collection[str]], Awaitable[bool]],
    find_cache_exists: Callable[[Collection[DesignInfo]], Collection[DesignInfo]],
    sync_event_stream: MemoryObjectSendStream[SyncEvent],
    recover_event_stream: MemoryObjectSendStream[int],
    *,
    task_status: TaskStatus[
        MemoryObjectSendStream[Collection[DesignInfo]]
    ] = TASK_STATUS_IGNORED,
) -> None:
    send_stream, receive_stream = create_memory_object_stream(max_buffer_size=inf)

    with recover_event_stream, sync_event_stream, receive_stream, suppress(EndOfStream):
        task_status.started(send_stream)

        logger.debug("ready for pushing designs")

        while True:
            designs: Collection[DesignInfo] = await receive_stream.receive()

            if await push_designs(
                cast(Collection[str], (design.name for design in designs))
            ):
                # rsync中にキャッシュファイルが削除されているかもしれないので
                # 改めてファイルの存在を確認してから送信する
                try:
                    designs = await to_thread.run_sync(find_cache_exists, designs)
                except OSError:
                    logger.exception("Cannot open design directory")
                else:
                    # noinspection PyAsyncCall
                    sync_event_stream.send_nowait(SyncEvent(designs, ()))
            else:
                # noinspection PyAsyncCall
                recover_event_stream.send_nowait(
                    min(design.import_date for design in designs)
                )


async def _cleaner(
    remove_local_designs: Callable[[Collection[str]], Awaitable[bool]],
    remove_remote_designs: Callable[[Collection[str]], Awaitable[bool]],
    start_soon: Callable[
        [Callable[[Collection[str]], Awaitable[bool]], Collection[str]], None
    ],
    *,
    task_status: TaskStatus[
        MemoryObjectSendStream[Collection[str]]
    ] = TASK_STATUS_IGNORED,
) -> None:
    send_stream, receive_stream = create_memory_object_stream(max_buffer_size=inf)

    with receive_stream, suppress(EndOfStream):
        task_status.started(send_stream)

        logger.debug("ready for removing designs")

        while True:
            designs = await receive_stream.receive()

            start_soon(remove_local_designs, designs)
            await remove_remote_designs(designs)
