from collections.abc import Collection, Mapping, Sequence
from dataclasses import dataclass
from logging import Logger, getLogger
from os import PathLike, fspath
from pathlib import Path
from typing import TYPE_CHECKING, Final

from mbmmi.design import DesignInfo

from ._watch import Directory, EventType

if TYPE_CHECKING:
    from . import _watch

logger: Final[Logger] = getLogger(__name__)


@dataclass(eq=False, frozen=True)
class InfoEvent:
    wait: Collection[DesignInfo] = ()
    importing: Collection[DesignInfo] = ()
    imported: Collection[DesignInfo] = ()
    errored: Collection[DesignInfo] = ()
    deleted_designs: Collection[str] = ()
    deleted_data: Collection[str] = ()


@dataclass(eq=False, frozen=True)
class SyncEvent:
    updated: Collection[DesignInfo]
    deleted: Collection[str]


class WatchEvent:
    def __init__(
        self,
        design_dir: str | PathLike[str],
        data_dir: str | PathLike[str],
        changes: Sequence["_watch.Event"],
    ):
        self._design_dir = fspath(design_dir)
        self._data_dir = fspath(data_dir)
        self._modified_designs: dict[str, Path] = {}
        self._deleted_designs: dict[str, Path] = {}
        self._added_data: dict[str, Path] = {}
        self._deleted_data: dict[str, Path] = {}

        for event in changes:
            match event.type:
                case EventType.MODIFY:
                    self._modify_design(event.name)

                case EventType.ADD:
                    if event.directory == Directory.DATA:
                        self._add_data(event.name)
                    else:
                        self._modify_design(event.name)

                case EventType.DELETE:
                    if event.directory == Directory.DATA:
                        self._delete_data(event.name)
                    else:
                        self._delete_design(event.name)

                case _:
                    logger.error("design data inotify event queue overflowed")

    @property
    def modified_designs(self) -> Mapping[str, Path]:
        return self._modified_designs

    @property
    def deleted_designs(self) -> Mapping[str, Path]:
        return self._deleted_designs

    @property
    def added_data(self) -> Mapping[str, Path]:
        return self._added_data

    @property
    def deleted_data(self) -> Mapping[str, Path]:
        return self._deleted_data

    def _modify_design(self, name: str) -> None:
        path = Path(self._design_dir, name)
        self._modified_designs[stem := path.stem] = path
        self._deleted_designs.pop(stem, None)

    def _add_data(self, name: str) -> None:
        path = Path(self._data_dir, name)
        self._added_data[stem := path.stem] = path
        self._deleted_data.pop(stem, None)

    def _delete_design(self, name: str) -> None:
        path = Path(self._design_dir, name)
        self._deleted_designs[stem := path.stem] = path
        self._modified_designs.pop(stem, None)

    def _delete_data(self, name: str) -> None:
        path = Path(self._data_dir, name)
        self._deleted_data[stem := path.stem] = path
        self._added_data.pop(stem, None)
