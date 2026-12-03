import os
from pathlib import PurePath

import pytest
from mbmmi.result.testrun.path import TESTRunPath


@pytest.fixture(scope="module")
def path():
    return TESTRunPath(
        "/home/hitachi/mmi/data/Result/20230202_090508_20221222_093332_MB_MMI_4nm",
        "fSUHpG0hcnA3qU2a",
    )


def test_fspath(path: TESTRunPath):
    assert (
        os.fspath(path) == "/home/hitachi/mmi/data/Result/"
        "20230202_090508_20221222_093332_MB_MMI_4nm/"
        "test-run/fSUHpG0hcnA3qU2a"
    )


def test_result(path: TESTRunPath):
    assert (
        os.fspath(path.result()) == "/home/hitachi/mmi/data/Result/"
        "20230202_090508_20221222_093332_MB_MMI_4nm"
    )


def test_defects(path: TESTRunPath):
    assert path.defects() == PurePath(
        "/home/hitachi/mmi/data/Result/"
        "20230202_090508_20221222_093332_MB_MMI_4nm/"
        "test-run/fSUHpG0hcnA3qU2a/defects.bmp"
    )


def test_overlay(path: TESTRunPath):
    assert path.overlay() == PurePath(
        "/home/hitachi/mmi/data/Result/"
        "20230202_090508_20221222_093332_MB_MMI_4nm/"
        "test-run/fSUHpG0hcnA3qU2a/overlay.png"
    )


def test_potential(path: TESTRunPath):
    assert path.potential() == PurePath(
        "/home/hitachi/mmi/data/Result/"
        "20230202_090508_20221222_093332_MB_MMI_4nm/"
        "test-run/fSUHpG0hcnA3qU2a/potential.png"
    )


def test_intermediate(path: TESTRunPath):
    assert path.intermediate() == PurePath(
        "/home/hitachi/mmi/data/Result/"
        "20230202_090508_20221222_093332_MB_MMI_4nm/"
        "test-run/fSUHpG0hcnA3qU2a/intermediate.png"
    )


def test_result_json(path: TESTRunPath):
    assert path.result_json() == PurePath(
        "/home/hitachi/mmi/data/Result/"
        "20230202_090508_20221222_093332_MB_MMI_4nm/"
        "test-run/fSUHpG0hcnA3qU2a/result.json"
    )


def test_dwa(path: TESTRunPath):
    assert path.dwa() == PurePath(
        "/home/hitachi/mmi/data/Result/"
        "20230202_090508_20221222_093332_MB_MMI_4nm/"
        "test-run/fSUHpG0hcnA3qU2a/test-run.dwa"
    )
