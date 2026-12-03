from os import PathLike
from pathlib import Path, PurePath


class ADCModelPath(PathLike[str]):
    """ADC Model のパス管理クラス.

    Model/ADC/{model_name}/record.json の構造を管理する.
    """

    def __init__(self, model_path: str | PathLike[str]):
        """ADCModelPath を初期化する.

        Args:
            model_path: Model のルートパス
        """
        self._root = PurePath(model_path)

    def __fspath__(self) -> str:
        return self._root.__fspath__()

    def as_path(self) -> Path:
        """Path オブジェクトとして取得する.

        Returns:
            Path オブジェクト
        """
        return Path(self.__fspath__())

    def record(self) -> Path:
        """record.json ファイルのパスを取得する.

        Returns:
            record.json のパス
        """
        return Path(self._root / "record.json")


class D2DModelPath:
    def __init__(self, model_path: str | PathLike[str]):
        self._root = PurePath(model_path)

    def __fspath__(self):
        return self._root.__fspath__()

    def learning_prm(self):
        return self._root / "learning_prm.txt"

    def seg_sensitivity(self):
        return self._root / "segSensitivity.json"

    def dataset(self):
        return self._root / "Dataset"

    def segmentation(self, result_no: int, area_no: int, mfov_no: int, sfov_no: int):
        return self.dataset().joinpath(
            f"{result_no:03}_{area_no:04}_{mfov_no:07}_{sfov_no:03}_lbl.png"
        )

    def sem(self, result_no: int, area_no: int, mfov_no: int, sfov_no: int):
        return self.dataset().joinpath(
            f"{result_no:03}_{area_no:04}_{mfov_no:07}_{sfov_no:03}.bmp"
        )
