from io import StringIO
from pathlib import Path

import pytest
from anyio import create_memory_object_stream, create_task_group, to_thread
from ddsapp.events import InfoEvent, WatchEvent
from ddsapp.info import load, load_infos, loadfile
from ddsapp.watch import Directory, Event, EventType
from mbmmi.design import Status

# noinspection SpellCheckingInspection
pytestmark = pytest.mark.anyio


def test_loadfile():
    info = loadfile(Path(__file__).parent / "hht_standard_reticle.info")

    assert info.name == "hht_standard_reticle"
    assert info.file_type == "GDS"
    assert info.status == "Imported"
    assert info.import_date is not None
    assert info.import_date >= 0
    assert info.cell_num == 298
    assert info.layer_num == 10
    assert info.layer_datatype_csv == "0/1,1/1,2/1,4/1,5/1,10/1,50/1,60/1,63/1,255/1"


def test_load_importing():
    info = load(StringIO())

    assert info.status == "Importing"


def test_load_error():
    info = load(StringIO("lvmkc normally error.\n"))

    assert info.status == "Error"


# noinspection PyAsyncCall
class TestLoadInfos:
    async def test_importing(self, tmp_path) -> None:
        send_stream, watch_event_stream = create_memory_object_stream(1)

        async with send_stream, create_task_group() as tg:
            try:
                events = await tg.start(load_infos, watch_event_stream)

                info_path = tmp_path / "a.info"
                await to_thread.run_sync(lambda: info_path.open("w").close())
                send_stream.send_nowait(
                    WatchEvent(
                        tmp_path,
                        "",
                        [Event(EventType.MODIFY, Directory.DESIGN, info_path.name)],
                    )
                )

                event: InfoEvent = await events.receive()
            finally:
                send_stream.close()

        info = next(iter(event.importing))
        assert info.name == "a"
        assert info.file_type == "(unknown)"
        assert info.status == Status.IMPORTING

    async def test_wait(self) -> None:
        send_stream, watch_event_stream = create_memory_object_stream(1)

        async with send_stream, create_task_group() as tg:
            try:
                events = await tg.start(load_infos, watch_event_stream)
                send_stream.send_nowait(
                    WatchEvent("", "", [Event(EventType.ADD, Directory.DATA, "a.gds")])
                )
                event: InfoEvent = await events.receive()
            finally:
                send_stream.close()

        info = next(iter(event.wait))
        assert info.name == "a"
        assert info.file_type == "GDS"
        assert info.status == Status.WAIT

    async def test_deleted_design(self) -> None:
        send_stream, watch_event_stream = create_memory_object_stream(1)

        async with send_stream, create_task_group() as tg:
            try:
                events = await tg.start(load_infos, watch_event_stream)
                send_stream.send_nowait(
                    WatchEvent(
                        "", "", [Event(EventType.DELETE, Directory.DESIGN, "a.info")]
                    )
                )
                event: InfoEvent = await events.receive()
            finally:
                send_stream.close()

        assert next(iter(event.deleted_designs)) == "a"

    async def test_deleted_data(self) -> None:
        send_stream, watch_event_stream = create_memory_object_stream(1)

        async with send_stream, create_task_group() as tg:
            try:
                events = await tg.start(load_infos, watch_event_stream)
                send_stream.send_nowait(
                    WatchEvent(
                        "", "", [Event(EventType.DELETE, Directory.DATA, "a.gds")]
                    )
                )
                event: InfoEvent = await events.receive()
            finally:
                send_stream.close()

        assert next(iter(event.deleted_data)) == "a"
