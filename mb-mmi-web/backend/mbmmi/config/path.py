from os import PathLike
from pathlib import PurePath


class ConfigPath:
    def __init__(self, config_path: str | PathLike[str]):
        self._root = PurePath(config_path)

    def __fspath__(self):
        return self._root.__fspath__()

    def defect_display(self):
        return self._root / "defect-display.json"

    def upload(self):
        return self._root / "upload.json"

    def dwa(self):
        return self._root / "dwa.toml"
