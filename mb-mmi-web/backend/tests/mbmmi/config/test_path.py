import os
from pathlib import PurePath

from mbmmi.config import ConfigPath


def test_fspath():
    path = ConfigPath("/home/hitachi/mb/config")
    assert os.fspath(path) == "/home/hitachi/mb/config"

    path = ConfigPath(".")
    assert os.fspath(path) == "."


def test_defect_display():
    path = ConfigPath(".")
    assert path.defect_display() == PurePath("./defect-display.json")
