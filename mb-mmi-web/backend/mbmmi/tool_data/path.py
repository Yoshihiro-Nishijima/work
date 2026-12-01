from os import PathLike
from pathlib import Path, PurePath

from ..recipe import RecipePath


class TOOLDataPath(PathLike[str]):
    def __init__(self, tool_path: str | PathLike[str]):
        self._root = PurePath(tool_path)

    def __fspath__(self):
        return self._root.__fspath__()

    def as_path(self) -> Path:
        return Path(self.__fspath__())

    def record(self):
        return self._root / "record.json"

    def sem(self, mfov_no: int, sfov_no: int):
        return self._root.joinpath(f"{mfov_no:0>7}", f"{sfov_no:0>3}.bmp")

    def recipe(self, class_name: str, idw: str, idp: str):
        return RecipePath(self._root.joinpath("recexec", class_name, "data", idw, idp))

    def thumbnail(self, mfov_no: int, sfov_no: int):
        return self._root.joinpath(f"{mfov_no:0>7}", f"{sfov_no:0>3}.png")

    def lock_file(self):
        return self._root / "delete.lock"
