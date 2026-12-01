from os import PathLike
from pathlib import Path


class ADCPath:
    def __init__(self, dir_: str | PathLike[str]):
        self._root = dir_ if isinstance(dir_, Path) else Path(dir_)

    def __fspath__(self) -> str:
        return self._root.__fspath__()

    def defect_features(self, suffix=".arrow") -> Path:
        return self._root / ("DefectFeatures" + suffix)

    def annotation(self, suffix=".dat") -> Path:
        return self._root / ("annotation" + suffix)

    def result(self) -> Path:
        return self._root / "ADCResults.csv"

    def model(self) -> Path:
        return self._root / "model.pkl"

    def annotation_updated(self) -> Path:
        return self._root / ".annotation-updated"

    def model_updated(self) -> Path:
        return self._root / ".model-updated"
