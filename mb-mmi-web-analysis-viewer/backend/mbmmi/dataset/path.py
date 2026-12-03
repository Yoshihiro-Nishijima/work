from os import PathLike
from pathlib import Path
from typing import ClassVar


class DatasetPath(PathLike[str]):
    """
    Datasetパス管理

    Dataset構造:
        ~/mmi/data/Dataset/
            ADC/
                DatasetName1/
                    dataset.arrow
                    annotation.arrow
                    predicted.arrow
            TrainableD2D/
                DatasetName2/
                    ...
    """

    FILESYSTEM_TYPE_MAP: ClassVar[dict[str, str]] = {
        "Trainable D2D": "TrainableD2D",
        "Trainable D2DB": "TrainableD2DB",
    }

    FILESYSTEM_TYPE_REVERSE_MAP: ClassVar[dict[str, str]] = {
        v: k for k, v in FILESYSTEM_TYPE_MAP.items()
    }

    def __init__(
        self,
        dataset_path: str | PathLike[str],
        dataset_type: str,
        dataset_name: str,
    ):
        self._root = Path(dataset_path).joinpath(
            self.FILESYSTEM_TYPE_MAP.get(dataset_type, dataset_type), dataset_name
        )

    def __fspath__(self):
        return self._root.__fspath__()

    def dataset_dir(self) -> Path:
        """指定されたDatasetのディレクトリパスを取得"""
        return Path(self._root)

    def dataset_arrow(self) -> Path:
        """
        dataset.arrow ファイルのパスを取得
        """
        return Path(self._root).joinpath("dataset.arrow")

    def dataset_arrow_tmp(self) -> Path:
        """
        dataset.arrow.tmp ファイルのパスを取得
        """
        return Path(self._root).joinpath("dataset.arrow.tmp")

    def annotation_arrow(self) -> Path:
        """
        annotation.arrow ファイルのパスを取得
        """
        return Path(self._root).joinpath("annotation.arrow")

    def annotation_arrow_tmp(self) -> Path:
        """
        annotation.arrow.tmp ファイルのパスを取得
        """
        return Path(self._root).joinpath("annotation.arrow.tmp")

    def predicted_arrow(self) -> Path:
        """
        predicted.arrow ファイルのパスを取得
        """
        return Path(self._root).joinpath("predicted.arrow")

    def predicted_arrow_tmp(self) -> Path:
        """
        predicted.arrow.tmp ファイルのパスを取得
        """
        return Path(self._root).joinpath("predicted.arrow.tmp")

    def model_pkl(self) -> Path:
        """
        model.pkl ファイルのパスを取得
        """
        return Path(self._root).joinpath("model.pkl")

    def source_dir(self, result_name: str) -> Path:
        """指定されたResultのソースディレクトリパスを取得"""
        return Path(self._root).joinpath("Sources").joinpath(result_name)

    def source_archive(self, result_name: str, mfov_no: int, sfov_no: int) -> Path:
        """
        ソースアーカイブファイルのパスを取得
        """
        return self.source_dir(result_name) / f"{mfov_no:0>7}" / f"{sfov_no:0>3}.zip"

    def record(self) -> Path:
        """
        record.json ファイルのパスを取得
        """
        return Path(self._root).joinpath("record.json")

    def dataset_working_marker(self) -> Path:
        """
        作業途中マーカーファイルのパスを取得

        このファイルが存在する場合、Dataset作成処理が進行中であることを示す。
        処理完了時に削除される。
        """
        return Path(self._root).joinpath(".working")
