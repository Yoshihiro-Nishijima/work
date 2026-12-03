import os
from pathlib import Path as PathlibPath
from pathlib import PurePath

from mbmmi.model.path import ADCModelPath, D2DModelPath


def test_d2d_fspath():
    path = D2DModelPath("/home/hitachi/mmi/data/Model/D2D/MyModel")
    assert os.fspath(path) == "/home/hitachi/mmi/data/Model/D2D/MyModel"

    path = D2DModelPath(".")
    assert os.fspath(path) == "."


def test_d2d_learning_prm():
    path = D2DModelPath(".")
    assert path.learning_prm() == PurePath("./learning_prm.txt")


def test_d2d_seg_sensitivity():
    path = D2DModelPath(".")
    assert path.seg_sensitivity() == PurePath("./segSensitivity.json")


def test_d2d_dataset():
    path = D2DModelPath(".")
    assert path.dataset() == PurePath("./Dataset")


def test_d2d_segmentation():
    path = D2DModelPath(".")
    assert path.segmentation(1, 2, 3, 4) == PurePath(
        "./Dataset/001_0002_0000003_004_lbl.png"
    )


def test_d2d_sem():
    path = D2DModelPath(".")
    assert path.sem(1, 2, 3, 4) == PurePath("./Dataset/001_0002_0000003_004.bmp")


class TestADCModelPath:
    """ADCModelPathクラスのテスト"""

    def test_init(self):
        """初期化テスト"""
        path = ADCModelPath("/home/user/mmi/data/Model/ADC/MyModel")
        assert path.__fspath__() == "/home/user/mmi/data/Model/ADC/MyModel"

    def test_fspath(self):
        """__fspath__メソッドのテスト"""
        path = ADCModelPath("/data/Model/ADC/TestModel")
        assert os.fspath(path) == "/data/Model/ADC/TestModel"

    def test_as_path(self):
        """as_pathメソッドのテスト"""
        path = ADCModelPath("/data/Model/ADC/TestModel")

        assert path.as_path() == PathlibPath("/data/Model/ADC/TestModel")

    def test_record(self):
        """recordメソッドのテスト"""
        path = ADCModelPath("/data/Model/ADC/MyModel")

        expected = PathlibPath("/data/Model/ADC/MyModel/record.json")
        assert path.record() == expected
