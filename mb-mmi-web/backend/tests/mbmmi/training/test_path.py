import os
from pathlib import PurePath

from mbmmi.training.path import TrainingModelPath, WorkDirPath


class TestWorkDirPath:
    def test_fspass(self):
        path = WorkDirPath("training/test")
        assert os.fspath(path) == "training/test"

    def test_user_parameter(self):
        path = WorkDirPath(".")
        assert path.user_parameter_path() == PurePath("./user_param.json")

    def test_image_id_list(self):
        path = WorkDirPath(".")
        assert path.image_id_list_path() == PurePath("./image_id_list.json")


class TestTrainingModelPath:
    def test_fspass(self):
        path = TrainingModelPath("training/test")
        assert os.fspath(path) == "training/test"

    def test_model_dir(self):
        path = TrainingModelPath(".")
        training_type = "D2DB"
        model_name = "model_00001"
        assert path.model_dir(training_type, model_name) == PurePath(
            "./D2DB/model_00001"
        )

    def test_generation_dir_dir(self):
        path = TrainingModelPath(".")
        training_type = "D2DB"
        model_name = "model_00001"
        assert path.model_dir(training_type, model_name) == PurePath(
            "./D2DB/model_00001"
        )

    def test_user_parameter(self):
        path = TrainingModelPath(".")
        training_type = "D2DB"
        model_name = "model_00001"
        generation = "20210102030405"
        assert path.user_parameter_path(
            training_type, model_name, generation
        ) == PurePath("./D2DB/model_00001/20210102030405/user_param.json")

    def test_image_id_list(self):
        path = TrainingModelPath(".")
        training_type = "D2DB"
        model_name = "model_00001"
        generation = "20210102030405"
        assert path.image_id_list_path(
            training_type, model_name, generation
        ) == PurePath("./D2DB/model_00001/20210102030405/image_id_list.json")
