import os
from pathlib import PurePath

from mbmmi.recipe.path import RecipePath


def test_fspath():
    path = RecipePath("recexec/class/data/idw/idp")
    assert os.fspath(path) == "recexec/class/data/idw/idp"

    path = RecipePath(".")
    assert os.fspath(path) == "."


def test_common():
    path = RecipePath(".")
    assert path.common() == PurePath("./mmi_common_param.json")


def test_common_args():
    path = RecipePath("recipe")
    assert path.common() == PurePath("recipe/mmi_common_param.json")


def test_mode():
    path = RecipePath(".")
    assert path.mode(1) == PurePath("./MMIP0001/mmi_mode_param.json")


def test_mode_args():
    path = RecipePath("/recipe")
    assert path.mode(1) == PurePath("/recipe/MMIP0001/mmi_mode_param.json")


def test_defect_class_lookup():
    path = RecipePath(".")
    assert path.defect_class_lookup() == PurePath("./mmi_defect_class_lut.csv")


def test_defect_class_lookup_args():
    path = RecipePath("recipe")
    assert path.defect_class_lookup() == PurePath("recipe/mmi_defect_class_lut.csv")
