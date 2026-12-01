# ruff: noqa: SLF001
from pathlib import Path
from tempfile import TemporaryDirectory

import pytest
from anyio import create_task_group, to_thread
from ddsapp.events import WatchEvent
from ddsapp.watch import watch_designs

# noinspection SpellCheckingInspection
pytestmark = pytest.mark.anyio


@pytest.fixture
def design_dir():
    with TemporaryDirectory() as d:
        path = Path(d)
        (path / "a.info").open("w").close()
        yield path


@pytest.fixture
def data_dir():
    with TemporaryDirectory() as d:
        path = Path(d)
        (path / "a.gds").open("w").close()
        yield path


async def test_watch_designs_modified_designs(design_dir, data_dir):
    async with create_task_group() as tg:
        try:
            events = await tg.start(watch_designs, design_dir, data_dir)

            async with events:
                await to_thread.run_sync(
                    lambda: (design_dir / "b.info").write_bytes(b" ")
                )
                event_ = await events.receive()
        finally:
            # noinspection PyAsyncCall
            tg.cancel_scope.cancel()

    assert "b" in event_.modified_designs


async def test_watch_designs_deleted_designs(design_dir, data_dir):
    async with create_task_group() as tg:
        try:
            events = await tg.start(watch_designs, design_dir, data_dir)

            async with events:
                await to_thread.run_sync((design_dir / "a.info").unlink)
                event_ = await events.receive()
        finally:
            # noinspection PyAsyncCall
            tg.cancel_scope.cancel()

    assert "a" in event_.deleted_designs


async def test_watch_designs_added_data(design_dir, data_dir):
    async with create_task_group() as tg:
        try:
            events = await tg.start(watch_designs, design_dir, data_dir)

            async with events:
                await to_thread.run_sync(lambda: (data_dir / "a.oas").open("w").close())
                event_ = await events.receive()
        finally:
            # noinspection PyAsyncCall
            tg.cancel_scope.cancel()

    assert "a" in event_.added_data


async def test_watch_designs_deleted_data(design_dir, data_dir):
    async with create_task_group() as tg:
        try:
            events = await tg.start(watch_designs, design_dir, data_dir)

            async with events:
                await to_thread.run_sync((data_dir / "a.gds").unlink)
                event_ = await events.receive()
        finally:
            # noinspection PyAsyncCall
            tg.cancel_scope.cancel()

    assert "a" in event_.deleted_data


@pytest.fixture
def event():
    return WatchEvent("design", "data", [])


def test_watch_event_modify_design(event):
    event._delete_design("a.info")
    assert "a" in event.deleted_designs

    event._modify_design("a.info")
    assert "a" in event.modified_designs
    assert "a" not in event.deleted_designs


def test_watch_event_add_data(event):
    event._delete_data("a.gds")
    assert "a" in event.deleted_data

    event._add_data("a.gds")
    assert "a" in event.added_data
    assert "a" not in event.deleted_data


def test_watch_event_delete_design(event):
    event._modify_design("a.info")
    assert "a" in event.modified_designs

    event._delete_design("a.info")
    assert "a" in event.deleted_designs
    assert "a" not in event.modified_designs


def test_watch_event_delete_data(event):
    event._add_data("a.oas")
    assert "a" in event.added_data

    event._delete_data("a.oas")
    assert "a" in event.deleted_data
    assert "a" not in event.added_data
