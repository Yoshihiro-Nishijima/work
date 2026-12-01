from collections.abc import Collection
from contextlib import suppress
from hashlib import md5
from logging import Logger, getLogger
from time import time
from typing import Final, Protocol

from anyio import TASK_STATUS_IGNORED, EndOfStream
from anyio.abc import TaskStatus
from anyio.streams.memory import MemoryObjectReceiveStream
from mbmmi.design import DesignInfo, Status
from orjson import dumps, loads

from ddsapp.events import SyncEvent

logger: Final[Logger] = getLogger(__name__)


class DesignStoreView(Protocol):
    def __contains__(self, name: str) -> bool: ...

    def __getitem__(self, name: str) -> DesignInfo: ...

    @property
    def last_modified(self) -> float: ...

    def etag(self) -> str: ...

    def to_json(self) -> bytes: ...


# DesignInfoはGCとJSONレスポンスを考慮して
# コンパクトなタプルをJSON化して保持する
class DesignStore:
    _infos: dict[str, tuple[bytes, str]]
    _etag: str | None

    def __init__(self):
        self._infos = {}
        self._last_modified = 0.0
        self._etag = None

    def __contains__(self, name: str) -> bool:
        return name in self._infos

    def __getitem__(self, name: str) -> DesignInfo:
        info = loads(self._infos[name][0])
        return DesignInfo(
            name=info[0],
            file_type=info[1],
            import_date=info[2],
            status=info[3],
            cell_num=info[4],
            layer_num=info[5],
            layer_datatype_csv=info[6],
        )

    @property
    def last_modified(self) -> float:
        return self._last_modified

    def etag(self) -> str:
        if self._etag is None:
            self._etag = md5(
                str(self._last_modified).encode(), usedforsecurity=False
            ).hexdigest()

        return self._etag

    def add(self, info: DesignInfo, *, now: float | None = None) -> None:
        if (
            info.status == Status.IMPORTING
            and info.file_type == "(unknown)"
            and (prev := self._infos.get(info.name))
        ):
            # "(unknown)" をなるべく避ける
            file_type = prev[1]
        else:
            file_type = info.file_type

        self._infos[info.name] = (
            dumps(
                (
                    info.name,
                    file_type,
                    info.import_date,
                    info.status,
                    info.cell_num,
                    info.layer_num,
                    info.layer_datatype_csv,
                )
            ),
            info.file_type,
        )

        self._last_modified = now if now is not None else time()
        self._etag = None

    def update(
        self,
        infos: Collection[DesignInfo],
        deleted: Collection[str],
        *,
        now: float | None = None,
    ) -> None:
        if now is None:
            now = time()

        if not deleted:
            for info in infos:
                self.add(info, now=now)
            return

        if not infos:
            for name in deleted:
                if self._infos.pop(name, None):
                    self._last_modified = now
                    self._etag = None
            return

        # file_typeを残すため、追加してから最後に削除する
        deleted_ = set(deleted)

        for info in infos:
            deleted_.discard(info.name)
            self.add(info, now=now)

        for name in deleted_:
            if self._infos.pop(name, None):
                self._last_modified = now
                self._etag = None

    def to_json(self) -> bytes:
        match len(self._infos):
            case 0:
                return b"[]"
            case 1:
                json = bytearray(b"[")
                json += next(iter(self._infos.values()))[0]
            case _:
                it = iter(self._infos.values())
                json = bytearray(b"[")
                json += next(it)[0]
                for v in it:
                    json += b","
                    json += v[0]

        json += b"]"
        return bytes(json)


async def update_store(
    sync_event_stream: MemoryObjectReceiveStream[SyncEvent],
    *,
    task_status: TaskStatus[DesignStoreView] = TASK_STATUS_IGNORED,
) -> None:
    with sync_event_stream, suppress(EndOfStream):
        task_status.started(store := DesignStore())

        logger.debug("ready for updating design store")

        while True:
            event = await sync_event_stream.receive()
            store.update(event.updated, event.deleted)
