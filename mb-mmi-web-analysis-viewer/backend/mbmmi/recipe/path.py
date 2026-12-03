from os import PathLike
from pathlib import PurePath


class RecipePath(PathLike[str]):
    def __init__(self, recipe_path: str | PathLike[str]):
        self._root = PurePath(recipe_path)

    def __fspath__(self):
        return self._root.__fspath__()

    def common(self):
        return self._root / "mmi_common_param.json"

    def mode(self, area_no: int):
        return self._root.joinpath(f"MMIP{area_no:0>4}", "mmi_mode_param.json")

    def defect_class_lookup(self):
        return self._root / "mmi_defect_class_lut.csv"
