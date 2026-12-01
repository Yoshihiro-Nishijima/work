import os
from os import PathLike
from pathlib import PurePath


class AiAppPath(PathLike[str]):
    """AiAppパス管理"""

    def __init__(self, ai_app_path: str | PathLike[str]):
        self._root = PurePath(ai_app_path)

    def __fspath__(self):
        return self._root.__fspath__()

    def output_image_dir(self) -> PurePath:
        return PurePath(self._root / "output_image")

    def output_image_path(self, tool_name: str, mfov_no: int, sfov_no: int) -> PurePath:
        return PurePath(
            self.output_image_dir()
            / tool_name
            / f"{mfov_no:0>7}"
            / f"{sfov_no:0>3}.tif"
        )

    def fill_image_dir(self) -> PurePath:
        return PurePath(self._root / "fill_image")

    def fill_image_path(self, tool_name: str, mfov_no: int, sfov_no: int) -> PurePath:
        return PurePath(
            self.fill_image_dir() / tool_name / f"{mfov_no:0>7}" / f"{sfov_no:0>3}.tif"
        )

    def division_images_1st_dir(self) -> PurePath:
        return PurePath(self._root / "division_image_1st")

    def division_images_2nd_dir(self) -> PurePath:
        return PurePath(self._root / "division_image_2nd")

    def model_file_dir(self) -> PurePath:
        return PurePath(self._root / "model_file" / "gen")

    def training_parameter_path(self) -> PurePath:
        return PurePath(self._root / "training_config_prm.ini")

    def input_file_list_path(self) -> PurePath:
        return PurePath(self._root / "training_data_list.csv")

    def log_dir(self) -> PurePath:
        return PurePath(self._root / "log")

    def training_log_path(self) -> PurePath:
        return PurePath(self._root / "log" / "training.log")

    def cli_log_path(self) -> PurePath:
        return PurePath(self._root / "log" / "training_cli.log")

    def progress_flie_path(self, suffix: str = "") -> PurePath:
        return PurePath(self._root / f"training_progress{suffix}.txt")

    def metrics_file_path(self, suffix: str = "") -> PurePath:
        return PurePath(self._root / f"training_loss{suffix}.txt")

    def assessment_img_dir(self) -> PurePath:
        return PurePath(self._root / "Dataset")

    def copy_dest_system_parameter_path(self) -> PurePath:
        return PurePath(self._root / "system.txt")

    def cli_progress_file_path(self) -> PurePath:
        return PurePath(self._root / "cli_progress.txt")

    def preprocessing_parameter_path(self) -> PurePath:
        # TODO 顧客回答待ち
        return PurePath(self._root / "model_prm.txt")

    @staticmethod
    def engineer_parameter_path() -> PurePath:
        return PurePath("/HITACHI/ai_training/system/engineer_param.toml")

    @staticmethod
    def configure_path() -> PurePath:
        return PurePath("/HITACHI/ai_training/system/Configure.json")

    @staticmethod
    def engine_python_path() -> PurePath:
        return PurePath("/HITACHI/ai_training/venv/bin/python3.9")

    @staticmethod
    def engine_dir() -> PurePath:
        return PurePath("/HITACHI/ai_training/engine")

    @staticmethod
    def engine_d2db_dir() -> PurePath:
        return AiAppPath.engine_dir() / "InspectionD2DB"

    @staticmethod
    def engine_d2db_script_path() -> PurePath:
        return AiAppPath.engine_d2db_dir() / "train_mmi.py"

    @staticmethod
    def engine_d2db_system_parameter_path() -> PurePath:
        return AiAppPath.engine_d2db_dir() / "system.txt"

    @staticmethod
    def engine_d2d_dir() -> PurePath:
        return AiAppPath.engine_dir() / "InspectionD2D"

    @staticmethod
    def engine_d2d_script_path() -> PurePath:
        return AiAppPath.engine_d2d_dir() / "train_USAD.py"

    @staticmethod
    def engine_d2d_system_parameter_path() -> PurePath:
        return AiAppPath.engine_d2d_dir() / "system.txt"

    @staticmethod
    def engine_segment_dir() -> PurePath:
        return AiAppPath.engine_dir() / "Segment"

    @staticmethod
    def engine_segment_script_path() -> PurePath:
        return AiAppPath.engine_segment_dir() / "train_segment.py"

    @staticmethod
    def engine_segment_system_parameter_path() -> PurePath:
        return AiAppPath.engine_segment_dir() / "system.txt"

    @staticmethod
    def default_cli_log_path() -> PurePath:
        return PurePath("./aiapp.log")

    @staticmethod
    def cli_script_path() -> PurePath:
        return PurePath(
            os.fspath(PurePath(__file__).parents[1] / "bin" / "mb-mmi-train")
        )


class AiAppTmpPath(PathLike[str]):
    """AiAppパス管理(一時ファイル用)
    ai_app_tmp_path をあらかじめ作成すること
    処理終了時にai_app_tmp_pathを削除すること
    """

    def __init__(self, ai_app_tmp_path: str | PathLike[str]):
        self._root = PurePath(ai_app_tmp_path)

    def __fspath__(self):
        return self._root.__fspath__()

    def progress_flie_path(self) -> PurePath:
        return PurePath(self._root / "training_progress.txt")

    def metrics_file_path(self) -> PurePath:
        return PurePath(self._root / "training_loss.txt")

    def work_dir(self) -> PurePath:
        return PurePath(self._root / "work")
