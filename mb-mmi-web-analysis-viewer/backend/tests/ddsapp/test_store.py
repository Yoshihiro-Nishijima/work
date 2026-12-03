import pytest
from anyio import create_memory_object_stream, create_task_group, to_thread
from ddsapp.events import SyncEvent
from ddsapp.store import DesignStore, update_store
from mbmmi.design import DesignInfo, Status
from orjson import loads

# noinspection SpellCheckingInspection
pytestmark = pytest.mark.anyio


def test_last_modified():
    store = DesignStore()
    assert store.last_modified == 0.0

    store.add(DesignInfo(name="c", status=Status.IMPORTING))
    assert store.last_modified > 0.0


def test_add_importing():
    store = DesignStore()
    store.add(DesignInfo(name="a", status=Status.WAIT, file_type="GDS"))
    store.add(DesignInfo(name="a", status=Status.IMPORTING, file_type="(unknown)"))

    assert store["a"].file_type == "GDS"


def test_update():
    store = DesignStore()
    store.add(DesignInfo(name="a", status=Status.WAIT, file_type="GDS"))
    store.update(
        [DesignInfo(name="a", status=Status.IMPORTING, file_type="(unknown)")], ["a"]
    )

    assert store["a"].file_type == "GDS"
    assert store.last_modified > 0.0


def test_to_json():
    store = DesignStore()
    assert loads(store.to_json()) == []

    store.add(DesignInfo(name="a"))
    assert loads(store.to_json()) == [["a", "", 0, "", 0, 0, ""]]

    store.add(DesignInfo(name="b"))
    assert loads(store.to_json()) == [
        ["a", "", 0, "", 0, 0, ""],
        ["b", "", 0, "", 0, 0, ""],
    ]

    store.update((), ["a", "b"])
    assert loads(store.to_json()) == []


class TestUpdateStore:
    async def test_add_and_delete(self, tmp_path):
        send_stream, receive_stream = create_memory_object_stream(1)

        async with send_stream, create_task_group() as tg:
            try:
                store = await tg.start(update_store, receive_stream)

                await to_thread.run_sync(
                    lambda: (tmp_path / "a.info").open("w").close()
                )
                store.add(DesignInfo(name="b", status=Status.WAIT))

                # noinspection PyAsyncCall
                send_stream.send_nowait(
                    SyncEvent([DesignInfo(name="a", status=Status.IMPORTING)], ["b"])
                )
            finally:
                send_stream.close()

        assert "a" in store
        assert "b" not in store
