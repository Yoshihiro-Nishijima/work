from collections.abc import Sequence
from functools import partial
from subprocess import CompletedProcess

import pytest
from anyio import (
    TASK_STATUS_IGNORED,
    create_memory_object_stream,
    create_task_group,
    to_thread,
)
from anyio.abc import TaskStatus
from anyio.streams.memory import MemoryObjectSendStream
from ddsapp.events import InfoEvent, SyncEvent
from ddsapp.sync import LocalDDS, RemoteDDS, synchronize
from mbmmi.design import DesignInfo, Status

# noinspection SpellCheckingInspection
pytestmark = pytest.mark.anyio


async def test_push_designs() -> None:
    command: Sequence[str] = []
    wd = ""

    async def run_process(
        args: Sequence[str], *, cwd: str, **_
    ) -> CompletedProcess[bytes]:
        nonlocal command, wd

        wd = cwd
        return CompletedProcess(command := args, 0)

    await RemoteDDS(
        "ddsA", "/design_data/design", run_process=run_process
    ).push_designs(["a", "b"])

    assert command == [
        "rsync",
        "--verbose",
        "a.lvcache",
        "b.lvcache",
        "ddsA::design",
    ]
    assert wd == "/design_data/design"


async def test_remove_designs() -> None:
    command: Sequence[str] = []

    async def run_process(args: Sequence[str], **_) -> CompletedProcess[bytes]:
        nonlocal command

        return CompletedProcess(command := args, 0)

    await RemoteDDS(
        "ddsA", "/design_data/design", run_process=run_process
    ).remove_designs(["a", "b c"])

    assert command == [
        "ssh",
        "-o",
        "BatchMode=yes",
        "ddsA",
        "cd /design_data/design && rm --force a.lvcache 'b c.lvcache'",
    ]


async def test_synchronize_all_designs() -> None:
    command: Sequence[str] = []
    wd = ""

    async def run_process(
        args: Sequence[str], *, cwd: str, **_
    ) -> CompletedProcess[bytes]:
        nonlocal command, wd

        wd = cwd
        return CompletedProcess(command := args, 0)

    await RemoteDDS(
        "ddsA", "/design_data/design", run_process=run_process
    ).synchronize_all_designs()

    assert command == [
        "rsync",
        "--verbose",
        "--dirs",
        "--delete",
        "--include=*.lvcache",
        "--exclude=*",
        "./",
        "ddsA::design",
    ]
    assert wd == "/design_data/design"


async def _recover(
    sync_event_stream: MemoryObjectSendStream[SyncEvent],
    *_,
    task_status: TaskStatus[MemoryObjectSendStream[int]] = TASK_STATUS_IGNORED,
) -> None:
    send_recover_stream, recover_event_stream = create_memory_object_stream(1)

    sync_event_stream.close()
    recover_event_stream.close()
    task_status.started(send_recover_stream)


# noinspection PyAsyncCall
class TestSynchronize:
    async def test_push(self, tmp_path) -> None:
        command: Sequence[str] = []

        async def run_process(args: Sequence[str], **_) -> CompletedProcess[bytes]:
            nonlocal command

            return CompletedProcess(command := args, 0)

        send_stream, info_event_stream = create_memory_object_stream(1)

        async with send_stream, create_task_group() as tg:
            try:
                events = await tg.start(
                    partial(synchronize, recover=_recover),
                    info_event_stream,
                    LocalDDS(tmp_path, tmp_path),
                    RemoteDDS("ddsA", "/design_data/design", run_process=run_process),
                )

                await to_thread.run_sync(
                    lambda: (tmp_path / "a.lvcache").open("w").close()
                )
                send_stream.send_nowait(
                    InfoEvent(imported=[DesignInfo(name="a", status=Status.IMPORTED)])
                )

                event: SyncEvent = await events.receive()
            finally:
                send_stream.close()

        updated = next(iter(event.updated))
        assert updated.name == "a"
        assert updated.status == Status.IMPORTED
        assert command != []

    async def test_push_failure(self, tmp_path) -> None:
        command: Sequence[str] = []

        async def run_process(args: Sequence[str], **_) -> CompletedProcess[bytes]:
            nonlocal command

            return CompletedProcess(command := args, 1, stderr=b"")

        send_stream, info_event_stream = create_memory_object_stream(1)
        send_recover_stream, recover_event_stream = create_memory_object_stream(1)

        async with send_stream, create_task_group() as tg:
            try:

                async def recover(
                    sync_event_stream: MemoryObjectSendStream[SyncEvent],
                    *_,
                    task_status: TaskStatus[
                        MemoryObjectSendStream[int]
                    ] = TASK_STATUS_IGNORED,
                ) -> None:
                    sync_event_stream.close()
                    task_status.started(send_recover_stream)

                await tg.start(
                    partial(synchronize, recover=recover),
                    info_event_stream,
                    LocalDDS(tmp_path, tmp_path),
                    RemoteDDS("ddsA", "/design_data/design", run_process=run_process),
                )

                await to_thread.run_sync(
                    lambda: (tmp_path / "a.lvcache").open("w").close()
                )
                send_stream.send_nowait(
                    InfoEvent(
                        imported=[
                            DesignInfo(name="a", status=Status.IMPORTED, import_date=7),
                            DesignInfo(name="b", status=Status.IMPORTED, import_date=5),
                        ]
                    )
                )

                event: int = await recover_event_stream.receive()
            finally:
                send_stream.close()

        assert event == 5
        assert command != []

    async def test_clean(self, tmp_path) -> None:
        command: Sequence[str] = []

        async def run_process(args: Sequence[str], **_) -> CompletedProcess[bytes]:
            nonlocal command

            return CompletedProcess(command := args, 0)

        send_stream, info_event_stream = create_memory_object_stream(1)

        async with send_stream, create_task_group() as tg:
            try:
                events = await tg.start(
                    partial(synchronize, recover=_recover),
                    info_event_stream,
                    LocalDDS(tmp_path, tmp_path),
                    RemoteDDS("ddsA", "/design_data/design", run_process=run_process),
                )

                await to_thread.run_sync(
                    lambda: (tmp_path / "a.lvcache").open("w").close()
                )
                send_stream.send_nowait(InfoEvent(deleted_designs=["a"]))

                event: SyncEvent = await events.receive()
            finally:
                send_stream.close()

        assert next(iter(event.deleted)) == "a"
        assert command != []
        assert not await to_thread.run_sync((tmp_path / "a.lvcache").exists)

    async def test_importing(self, tmp_path) -> None:
        called: bool = False

        async def run_process(args: Sequence[str], **_) -> CompletedProcess[bytes]:
            nonlocal called

            called = True
            return CompletedProcess(args, 0)

        send_stream, info_event_stream = create_memory_object_stream(1)

        async with send_stream, create_task_group() as tg:
            try:
                events = await tg.start(
                    partial(synchronize, recover=_recover),
                    info_event_stream,
                    LocalDDS(tmp_path, tmp_path, run_process=run_process),
                    RemoteDDS("ddsA", "/design_data/design", run_process=run_process),
                )

                send_stream.send_nowait(
                    InfoEvent(importing=[DesignInfo(name="a", status=Status.IMPORTING)])
                )

                event: SyncEvent = await events.receive()
            finally:
                send_stream.close()

        updated = next(iter(event.updated))
        assert updated.name == "a"
        assert updated.status == Status.IMPORTING
        assert not called

    async def test_delete_data(self, tmp_path) -> None:
        called: bool = False

        async def run_process(args: Sequence[str], **_) -> CompletedProcess[bytes]:
            nonlocal called

            return CompletedProcess(args, 0)

        send_stream, info_event_stream = create_memory_object_stream(1)

        async with send_stream, create_task_group() as tg:
            try:
                events = await tg.start(
                    partial(synchronize, recover=_recover),
                    info_event_stream,
                    LocalDDS(tmp_path, tmp_path, run_process=run_process),
                    RemoteDDS("ddsA", "/design_data/design", run_process=run_process),
                )

                await to_thread.run_sync(
                    lambda: (tmp_path / "a.info").open("w").close()
                )
                send_stream.send_nowait(InfoEvent(deleted_data=["a", "b"]))

                event: SyncEvent = await events.receive()
            finally:
                send_stream.close()

        assert event.deleted == ["b"]
        assert not called
