from os import PathLike
from pathlib import PurePath

from ..path import ResultPath


class TESTRunPath(PathLike[str]):
    def __init__(self, result_path: str | PathLike[str], id_name: str):
        self._result = ResultPath(result_path)
        self._root = PurePath(self._result).joinpath("test-run", id_name)

    def __fspath__(self):
        return self._root.__fspath__()

    def result(self):
        return self._result

    def defects(self):
        return self._root / "defects.bmp"

    def overlay(self):
        return self._root / "overlay.png"

    def potential(self):
        return self._root / "potential.png"

    def intermediate(self):
        return self._root / "intermediate.png"

    def result_json(self):
        return self._root / "result.json"

    def dwa(self):
        return self._root / "test-run.dwa"

    def abcc(self):
        return self._root / "abcc.txt"

    def sem(self):
        return self._root / "sem.png"

    def reference(self, no: int | str):
        return self._root / f"reference{no}.png"
