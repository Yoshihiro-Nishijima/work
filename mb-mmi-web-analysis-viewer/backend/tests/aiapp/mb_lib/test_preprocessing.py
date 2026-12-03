from os import fspath
from pathlib import Path

import pytest
from aiapp.mb_lib._preprocessing._ail import (  # type: ignore 外部ライブラリのため
    d2d,
    d2db,
)


@pytest.mark.parametrize(
    ("shading", "gauss", "dyadic", "division_images_dir", "expected"),
    [
        (0, 0, 0, None, 66),
        (1, 0, 0, None, 67),
        (0, 1, 0, None, 70),
        (1, 1, 0, None, 71),
        (0, 0, 1, None, 74),
        (1, 0, 1, None, 75),
        (0, 0, 0, "d", 194),
        (1, 0, 0, "d", 195),
        (0, 1, 0, "d", 198),
        (1, 1, 0, "d", 199),
        (0, 0, 1, "d", 202),
        (1, 0, 1, "d", 203),
    ],
)
def test_d2db_run1st_mode(shading, gauss, dyadic, division_images_dir, expected):
    preprocessor = d2db.Preprocessor(bool(shading), 0, bool(gauss), 0, bool(dyadic))

    res = preprocessor.run1st(
        "a",
        "b",
        "c",
        "sem.tif",
        "fill.tif",
        d2db.CorrectionCoefficient(),
        division_images_dir,
    )

    assert res.mode == expected


def test_d2db_run1st_result():
    preprocessor = d2db.Preprocessor(False, 0, False, 0, False)

    res = preprocessor.run1st(
        "a",
        "b",
        "c",
        "sem.tif",
        "fill.tif",
        d2db.CorrectionCoefficient(),
    )

    assert res.code == 0
    assert fspath(res.design_path) == "b"
    assert fspath(res.matching_result_path) == "c"
    assert fspath(res.output_image_path or "") == "sem.tif"
    assert fspath(res.fill_image_path or "") == "fill.tif"


@pytest.mark.parametrize(
    ("division_images_dir", "expected"),
    [
        (None, []),
        (Path("d"), [(Path("d/sem_0001.tif"), Path("d/sem_0001_d.tif"))]),
    ],
)
def test_d2db_run1st_result_division_images(division_images_dir, expected):
    preprocessor = d2db.Preprocessor(False, 0, False, 0, False)

    res = preprocessor.run1st(
        "a",
        "b",
        "c",
        "sem.tif",
        "fill.tif",
        d2db.CorrectionCoefficient(),
        division_images_dir,
    )

    assert res.division_images_dir == division_images_dir
    assert res.num_divisions == len(expected)
    assert list(res.division_images()) == expected


@pytest.mark.parametrize(
    ("shading", "gauss", "dyadic", "expected"),
    [
        (0, 0, 0, 162),
        (1, 0, 0, 162),
        (0, 1, 0, 162),
        (1, 1, 0, 162),
        (0, 0, 1, 162),
        (1, 0, 1, 162),
    ],
)
def test_d2db_run2nd_mode(shading, gauss, dyadic, expected):
    preprocessor = d2db.Preprocessor(bool(shading), 0, bool(gauss), 0, bool(dyadic))

    res = preprocessor.run2nd(
        "a",
        "b",
        "c",
        "model",
        "p",
        "d",
    )

    assert res.mode == expected


def test_d2db_run2nd_result():
    preprocessor = d2db.Preprocessor(False, 0, False, 0, False)

    res = preprocessor.run2nd(
        "a",
        "b",
        "c",
        "model",
        "p",
        "d",
    )

    assert res.code == 0
    assert res.output_image_path is None
    assert res.fill_image_path is None
    assert fspath(res.division_images_dir or "") == "d"
    assert res.num_divisions == 1
    assert list(res.division_images()) == [
        (Path("d/p_0001.tif"), Path("d/p_0001_d.tif"))
    ]


def test_d2db_result_success():
    res = d2db.PreprocessingResult(0, 0, "", "")

    assert res.is_success
    assert not res.is_error


def test_d2db_result_error():
    res = d2db.PreprocessingResult(0, 1, "", "")

    assert not res.is_success
    assert res.is_error


@pytest.mark.parametrize(
    ("brightness_contrast", "blur", "zoom", "expected"),
    [
        (False, False, False, 0),
        (True, False, False, 1),
        (False, True, False, 2),
        (False, False, True, 4),
        (True, True, False, 3),
        (True, False, True, 5),
        (False, True, True, 6),
        (True, True, True, 7),
    ],
)
def test_d2d_run_mode(brightness_contrast, blur, zoom, expected):
    preprocessor = d2d.Preprocessor(brightness_contrast, blur, zoom, 1, 2, 3, 4, 5.0)

    res = preprocessor.run("a", "sem.png")

    assert res.mode == expected


def test_d2d_run_result():
    preprocessor = d2d.Preprocessor(False, False, False, 1, 2, 3, 4, 5.0)

    res = preprocessor.run("a", "sem.png")

    assert res.code == 0
    assert fspath(res.output_image_path) == "sem.png"


def test_d2d_result_success():
    res = d2d.PreprocessingResult(0, 0, "")

    assert res.is_success
    assert not res.is_error


def test_d2d_result_error():
    res = d2d.PreprocessingResult(0, 1, "")

    assert not res.is_success
    assert res.is_error
