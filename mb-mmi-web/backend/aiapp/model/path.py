import datetime
from os import PathLike
from pathlib import Path, PurePath


class TrainingDataPath(PathLike[str]):
    """学習サーバdataパス管理"""

    def __init__(self, data_path: str | PathLike[str]):
        self._root = PurePath(data_path)

    def __fspath__(self):
        return self._root.__fspath__()

    def model_db_path(self) -> PurePath:
        return PurePath(self._root / "model.db")

    def deleting_target_file_path(self):
        return PurePath(self._root / "deleting_models.csv")

    def model_dir(self):
        return PurePath(self._root / "Model")


def get_model_info_from_path(
    path: str | PathLike[str],
) -> tuple[str, str]:
    """モデルディレクトリパスよりモデル情報を取得

    Args:
        path (str | PathLike[str]): 世代のパス

    Returns:
        tuble[str, str]:
            モデルのtrainingType, モデル名
    """
    root = Path(path)
    parents = root.parents
    return (
        parents[0].name,
        root.name,
    )


def get_generation_info_from_path(
    path: str | PathLike[str],
) -> tuple[str, str, str, str, float]:
    """世代ディレクトリパスよりモデル情報を取得

    Args:
        path (str | PathLike[str]): 世代のパス

    Returns:
        tuble[str, str, str, str, float]:
            モデルのtrainingType, モデル名, モデルの世代名,
            モデルのパス, 世代の更新タイムスタンプ
    """
    root = Path(path)
    parents = root.parents
    return (
        parents[1].name,
        parents[0].name,
        root.name,
        str(parents[0]),
        datetime.datetime.strptime(root.name, "%Y%m%d%H%M%S").timestamp(),
    )
