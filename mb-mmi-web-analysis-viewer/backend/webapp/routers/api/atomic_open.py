import os
from contextlib import contextmanager
from os import PathLike
from pathlib import PurePath
from tempfile import NamedTemporaryFile
from typing import Literal

FilePath = str | PathLike[str]


@contextmanager
def atomic_open(file_path: FilePath, mode: Literal["wb"]):
    path = PurePath(file_path)
    tmp_file = NamedTemporaryFile(mode, dir=path.parent, delete=False)
    try:
        yield tmp_file.file
    finally:
        tmp_path = tmp_file.name
        tmp_file.close()
        os.replace(tmp_path, path)
