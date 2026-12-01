from os import PathLike
from pathlib import Path, PurePath

from ..recipe.path import RecipePath


class ResultPath(PathLike[str]):
    def __init__(self, result_path: str | PathLike[str]):
        self._root = PurePath(result_path)

    def __fspath__(self):
        return self._root.__fspath__()

    def as_path(self) -> Path:
        return Path(self.__fspath__())

    def recipe(self):
        return RecipePath(self._root / "recipe")

    def images_db(self):
        return self._root / "images.db"

    def cap_compare_db(self):
        return self._root / "cap_compare.db"

    def ail_area_list(self):
        return self._root / "ail_area_list.json"

    def area_list(self):
        return self._root / "area_list.json"

    def record(self):
        return self._root / "record.json"

    # TODO 暫定でファイルとする
    def targets_arrow(self):
        return self._root.joinpath("arrows", "targets.arrow")

    def base_targets_arrow(self, training_type: str, model_name: str):
        return self._root.joinpath("arrows", training_type, model_name, "targets.arrow")

    def dataset_arrow(self):
        return self._root.joinpath("forADCDataset", "dataset.arrow")

    def predicted_arrow(self):
        return self._root.joinpath("forADCDataset", "predicted.arrow")

    def thumbnail(self, mfov_no: int):
        return self._root.joinpath(f"{mfov_no:0>7}", f"{mfov_no:0>7}.png")

    def overlay(self, mfov_no: int, sfov_no: int):
        return self._root.joinpath(f"{mfov_no:0>7}", f"{sfov_no:0>3}.png")

    def overlay_legacy(self, mfov_no: int, sfov_no: int):
        """Legacy bmp overlay path for backward compatibility."""
        return self._root.joinpath(f"{mfov_no:0>7}", f"{sfov_no:0>3}.bmp")

    def defect(self, mfov_no: int, sfov_no: int):
        return self._root.joinpath(f"{mfov_no:0>7}", f"{sfov_no:0>3}.json")

    def defect_features_csv(self, mfov_no: int, sfov_no: int):
        return self._root.joinpath(f"{mfov_no:0>7}", f"{sfov_no:0>3}_features.csv")

    def clipped_defect_images_archive(self, mfov_no: int, sfov_no: int):
        return self._root.joinpath(f"{mfov_no:0>7}", f"{sfov_no:0>3}.zip")

    def defect_thumbnail(self, mfov_no: int, sfov_no: int, defect_no: int):
        return self._root.joinpath(
            f"{mfov_no:0>7}", f"{sfov_no:0>3}_{defect_no:0>4}.png"
        )

    def design(self, poly_no: int):
        return self._root.joinpath("ClippiedDesign", f"{poly_no:05}.poly5")

    def matching_result(self, mfov_no: int, sfov_no: int):
        return self._root.joinpath(f"{mfov_no:0>7}", f"{sfov_no:0>3}.mat")

    def lock_file(self):
        return self._root / "delete.lock"

    def defect_parquet(self):
        return self._root / "defects.parquet"
