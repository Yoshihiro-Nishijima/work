from os import PathLike
from pathlib import PurePath

from mbmmi.training.parameter.request_training import TrainingType


class WorkDirPath(PathLike[str]):
    def __init__(self, work_dir: str | PathLike[str]):
        self._root = PurePath(work_dir)

    def __fspath__(self):
        return self._root.__fspath__()

    def user_parameter_path(self) -> PurePath:
        return self._root / "user_param.json"

    def image_id_list_path(self) -> PurePath:
        return self._root / "image_id_list.json"


class TrainingModelPath(PathLike[str]):
    def __init__(self, training_path: str | PathLike[str]):
        self._root = PurePath(training_path)

    def __fspath__(self):
        return self._root.__fspath__()

    def model_dir(self, training_type: TrainingType, model_name: str) -> PurePath:
        return self._root / training_type / model_name

    def generation_dir(
        self, training_type: TrainingType, model_name: str, generation: str
    ) -> PurePath:
        return self._root / training_type / model_name / generation

    def user_parameter_path(
        self, training_type: TrainingType, model_name: str, generation: str
    ) -> PurePath:
        return WorkDirPath(
            self.generation_dir(training_type, model_name, generation)
        ).user_parameter_path()

    def image_id_list_path(
        self, training_type: TrainingType, model_name: str, generation: str
    ) -> PurePath:
        return WorkDirPath(
            self.generation_dir(training_type, model_name, generation)
        ).image_id_list_path()
