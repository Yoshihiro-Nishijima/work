from contextlib import contextmanager
from functools import partial
from os import utime
from pathlib import Path

import anyio
import pytest
from anyio import create_memory_object_stream, create_task_group, to_thread
from ddsapp.events import SyncEvent
from ddsapp.recover import accept_recover, recover, scan_designs
from mbmmi.design import Status

# noinspection SpellCheckingInspection
pytestmark = pytest.mark.anyio


# noinspection PyAsyncCall
class TestAcceptRecover:
    @pytest.fixture
    def design_dir(self, tmp_path) -> anyio.Path:
        return anyio.Path(tmp_path)

    async def test_init(self, design_dir) -> None:
        send_sync_stream, receive_sync_stream = create_memory_object_stream(1)

        async with receive_sync_stream, create_task_group() as tg:

            async def sync():
                return True

            await (design_dir / "a.info").touch()

            with await tg.start(
                accept_recover,
                send_sync_stream,
                design_dir,
                design_dir,
                sync,
                tg.start_soon,
            ):
                event: SyncEvent = await receive_sync_stream.receive()

        assert next(iter(event.updated)).name == "a"

    async def test_retry_when_init_failed(self, design_dir) -> None:
        send_sync_stream, receive_sync_stream = create_memory_object_stream(1)

        async with receive_sync_stream, create_task_group() as tg:
            count = 0

            async def sync():
                nonlocal count

                count += 1

                if count == 1:
                    return False
                else:
                    return True

            await (design_dir / "a.info").touch()

            with await tg.start(
                partial(accept_recover, delay=0.0),
                send_sync_stream,
                design_dir,
                design_dir,
                sync,
                tg.start_soon,
            ):
                event: SyncEvent = await receive_sync_stream.receive()

        assert next(iter(event.updated)).name == "a"
        assert count == 2

    async def test_request_recover(self, design_dir) -> None:
        send_sync_stream, receive_sync_stream = create_memory_object_stream(1)

        async with receive_sync_stream, create_task_group() as tg:
            count = 0

            async def sync():
                nonlocal count
                count += 1
                return True

            await (design_dir / "a.info").touch()

            with await tg.start(
                partial(accept_recover, delay=0.0),
                send_sync_stream,
                design_dir,
                design_dir,
                sync,
                tg.start_soon,
            ) as recover_event_stream:
                await receive_sync_stream.receive()
                recover_event_stream.send_nowait(1)

                event: SyncEvent = await receive_sync_stream.receive()

        assert next(iter(event.updated)).name == "a"
        assert count == 2

    async def test_retry(self, design_dir) -> None:
        send_recover_stream, receive_recover_stream = create_memory_object_stream(1)
        send_sync_stream, receive_sync_stream = create_memory_object_stream(1)

        async with send_recover_stream, receive_sync_stream, create_task_group() as tg:
            count = 0

            async def sync():
                nonlocal count

                count += 1

                match count:
                    case 1:  # 初期化
                        return True
                    case 2:  # リカバー
                        return False
                    case _:  # リトライ
                        return True

            await (design_dir / "a.info").touch()

            with await tg.start(
                partial(accept_recover, delay=0.0),
                send_sync_stream,
                design_dir,
                design_dir,
                sync,
                tg.start_soon,
            ) as recover_event_stream:
                await receive_sync_stream.receive()
                recover_event_stream.send_nowait(1)

                event: SyncEvent = await receive_sync_stream.receive()

        assert next(iter(event.updated)).name == "a"
        assert count == 3


class TestRecover:
    @pytest.fixture
    def design_dir(self, tmp_path) -> anyio.Path:
        return anyio.Path(tmp_path)

    async def test_empty_before_sync(self, design_dir):
        async def sync():
            return False

        mtime = await recover(design_dir, design_dir, sync, lambda _: ...)

        assert mtime is None

    async def test_failed_to_sync(self, design_dir):
        async def sync():
            return False

        await (design_dir / "a.info").write_bytes(b"lvmkc normally end.")
        await (design_dir / "a.lvcache").touch()
        mtime = await recover(design_dir, design_dir, sync, lambda _: ..., 1)

        assert mtime == 1

    async def test_empty_after_sync(self, design_dir):
        file = design_dir / "a.info"
        cache = design_dir / "a.lvcache"

        async def sync():
            await file.unlink()
            await cache.unlink()
            return True

        await file.write_bytes(b"lvmkc normally end.")
        await cache.touch()
        mtime = await recover(design_dir, design_dir, sync, lambda _: ...)

        assert mtime is None

    async def test_modified(self, design_dir):
        files = [design_dir / "a.info", design_dir / "b.info"]
        for file in files:
            await file.write_bytes(b"lvmkc normally end.")

        await (design_dir / "a.lvcache").touch()
        await (design_dir / "b.lvcache").touch()

        async def sync():
            for i, f in enumerate(files, 1):
                await to_thread.run_sync(utime, f, (i, i))
            return True

        push_called = False

        def push(_):
            nonlocal push_called
            push_called = True

        mtime = await recover(design_dir, design_dir, sync, push)

        assert mtime == 1
        assert not push_called

    async def test_push(self, design_dir) -> None:
        await (design_dir / "a.info").write_bytes(b"lvmkc normally end.")
        await (design_dir / "a.lvcache").touch()

        async def sync():
            return True

        sync_event = SyncEvent((), ())

        def push(event: SyncEvent):
            nonlocal sync_event
            sync_event = event

        mtime = await recover(design_dir, design_dir, sync, push)

        assert mtime is None
        assert next(iter(sync_event.updated)).name == "a"
        assert not sync_event.deleted

    async def test_waiting(self, design_dir):
        await (design_dir / "a.info").touch()
        await (design_dir / "b.gds").touch()

        async def sync():
            return True

        sync_event = SyncEvent((), ())

        def push(event: SyncEvent):
            nonlocal sync_event
            sync_event = event

        mtime = await recover(design_dir, design_dir, sync, push)
        updated = {info.name: info for info in sync_event.updated}

        assert mtime is None
        assert updated["b"].status == Status.WAIT
        assert not sync_event.deleted


class TestScanDesigns:
    @pytest.fixture
    def design_dir(self, tmp_path) -> Path:
        return Path(tmp_path)

    def test_info_importing(self, design_dir):
        file = design_dir / "a.info"
        file.touch()

        infos = scan_designs(design_dir, design_dir)

        assert infos["a"].status == Status.IMPORTING
        assert file.exists()

    def test_info_imported(self, design_dir):
        file = design_dir / "a.info"
        cache = design_dir / "a.lvcache"
        file.write_bytes(b"lvmkc normally end.")
        cache.touch()

        @contextmanager
        def _scandir(_):
            yield [file, cache]

        infos = scan_designs(design_dir, design_dir, scandir=_scandir)

        assert infos["a"].status == Status.IMPORTED
        assert file.exists()

    def test_info_imported_no_cache(self, design_dir):
        file = design_dir / "a.info"
        file.write_bytes(b"lvmkc normally end.")

        infos = scan_designs(design_dir, design_dir)

        assert not infos
        assert not file.exists()

    def test_info_imported_cache_not_file(self, design_dir):
        file = design_dir / "a.info"
        cache = design_dir / "a.lvcache"
        file.write_bytes(b"lvmkc normally end.")
        cache.mkdir()

        @contextmanager
        def _scandir(_):
            yield [file, cache]

        infos = scan_designs(design_dir, design_dir)

        assert not infos
        assert not file.exists()

    def test_info_modified_since(self, design_dir):
        file = design_dir / "a.info"
        file.touch()

        mtime = int(file.stat(follow_symlinks=False).st_mtime)
        infos = scan_designs(design_dir, design_dir, mtime)
        assert infos
        assert file.exists()

        infos = scan_designs(design_dir, design_dir, mtime + 1)
        assert not infos
        assert file.exists()

    def test_cache(self, design_dir):
        file = design_dir / "a.info"
        cache = design_dir / "a.lvcache"
        file.touch()
        cache.touch()

        @contextmanager
        def _scandir(_):
            yield [cache, file]

        infos = scan_designs(design_dir, design_dir)

        assert infos["a"].status == Status.IMPORTING
        assert cache.exists()

    def test_cache_no_info(self, design_dir):
        cache = design_dir / "a.lvcache"
        cache.touch()

        infos = scan_designs(design_dir, design_dir)

        assert not infos
        assert not cache.exists()

    def test_cache_not_file(self, design_dir):
        cache = design_dir / "a.lvcache"
        cache.mkdir()

        infos = scan_designs(design_dir, design_dir)

        assert not infos
        assert cache.exists()

    def test_cache_modified_since(self, design_dir):
        file = design_dir / "a.info"
        cache = design_dir / "a.lvcache"
        file.touch()
        cache.touch()

        @contextmanager
        def _scandir(_):
            yield [cache, file]

        mtime = int(file.stat(follow_symlinks=False).st_mtime)
        infos = scan_designs(design_dir, design_dir, mtime)
        assert infos
        assert cache.exists()

        infos = scan_designs(design_dir, design_dir, mtime + 1)
        assert not infos
        assert cache.exists()

    def test_waiting(self, design_dir):
        (design_dir / "a.info").touch()
        (design_dir / "a.gds").touch()
        (design_dir / "b.gds").touch()

        infos = scan_designs(design_dir, design_dir)

        assert infos["a"].status != Status.WAIT
        assert infos["b"].status == Status.WAIT
