from aiapp.model.path import TrainingDataPath
from aiapp.webapp.model import get_model_file_manager, set_model_file_manager


class ModelFileManagerMock:
    def __init__(self, training_data_path: TrainingDataPath):
        self.training_data_path = training_data_path


def test_get_model_file_manager():
    """get_model_file_manager/set_model_file_manager"""
    expected_model_file_manager = ModelFileManagerMock(
        TrainingDataPath("/tmp/training/data")
    )
    set_model_file_manager(expected_model_file_manager)
    assert get_model_file_manager() == expected_model_file_manager
