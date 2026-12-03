# ruff: noqa: SLF001
from pathlib import Path

from mbmmi.dataset.path import DatasetPath


class TestDatasetPath:
    """DatasetPathクラスのテスト"""

    def test_init(self):
        """初期化テスト"""
        dp = DatasetPath("/test/path", "ADC", "Dataset1")
        assert str(dp._root) == "/test/path/ADC/Dataset1"

    def test_fspath(self):
        """__fspath__メソッドのテスト"""
        dp = DatasetPath("/test/path", "ADC", "Dataset1")
        assert dp.__fspath__() == "/test/path/ADC/Dataset1"

    def test_dataset_dir(self):
        """dataset_dirメソッドのテスト"""
        dp = DatasetPath("/root", "ADC", "Dataset1")
        assert dp.dataset_dir() == Path("/root/ADC/Dataset1")

    def test_dataset_arrow(self):
        """dataset_arrowメソッドのテスト"""
        dp = DatasetPath("/root", "ADC", "Dataset1")
        expected = Path("/root/ADC/Dataset1/dataset.arrow")
        assert dp.dataset_arrow() == expected

    def test_dataset_arrow_tmp(self):
        """dataset_arrow_tmpメソッドのテスト"""
        dp = DatasetPath("/root", "ADC", "Dataset1")
        expected = Path("/root/ADC/Dataset1/dataset.arrow.tmp")
        assert dp.dataset_arrow_tmp() == expected

    def test_annotation_arrow(self):
        """annotation_arrowメソッドのテスト"""
        dp = DatasetPath("/root", "ADC", "Dataset1")
        expected = Path("/root/ADC/Dataset1/annotation.arrow")
        assert dp.annotation_arrow() == expected

    def test_annotation_arrow_tmp(self):
        """annotation_arrow_tmpメソッドのテスト"""
        dp = DatasetPath("/root", "ADC", "Dataset1")
        expected = Path("/root/ADC/Dataset1/annotation.arrow.tmp")
        assert dp.annotation_arrow_tmp() == expected

    def test_predicted_arrow(self):
        """predicted_arrowメソッドのテスト"""
        dp = DatasetPath("/root", "ADC", "Dataset1")
        expected = Path("/root/ADC/Dataset1/predicted.arrow")
        assert dp.predicted_arrow() == expected

    def test_predicted_arrow_tmp(self):
        """predicted_arrow_tmpメソッドのテスト"""
        dp = DatasetPath("/root", "ADC", "Dataset1")
        expected = Path("/root/ADC/Dataset1/predicted.arrow.tmp")
        assert dp.predicted_arrow_tmp() == expected

    def test_source_dir(self):
        """source_dirメソッドのテスト"""
        dp = DatasetPath("/root", "ADC", "Dataset1")
        expected = Path("/root/ADC/Dataset1/Sources/Result1")
        assert dp.source_dir("Result1") == expected

    def test_source_archive(self):
        """source_archiveメソッドのテスト"""
        dp = DatasetPath("/root", "ADC", "Dataset1")
        expected = Path("/root/ADC/Dataset1/Sources/Result1/0000123/004.zip")
        assert dp.source_archive("Result1", 123, 4) == expected

    def test_trainable_d2d_mapping(self):
        """Trainable D2D のパス変換テスト"""
        dp = DatasetPath("/data/mmi/Dataset", "Trainable D2D", "TDD")
        assert dp.dataset_dir() == Path("/data/mmi/Dataset/TrainableD2D/TDD")

    def test_trainable_d2db_mapping(self):
        """Trainable D2DB のパス変換テスト"""
        dp = DatasetPath("/data/mmi/Dataset", "Trainable D2DB", "TDB")
        assert dp.dataset_dir() == Path("/data/mmi/Dataset/TrainableD2DB/TDB")

    def test_record(self):
        """recordメソッドのテスト"""
        dp = DatasetPath("/root", "ADC", "Dataset1")
        expected = Path("/root/ADC/Dataset1/record.json")
        assert dp.record() == expected

    def test_dataset_working_marker(self):
        """dataset_working_markerメソッドのテスト"""
        dp = DatasetPath("/root", "ADC", "Dataset1")
        expected = Path("/root/ADC/Dataset1/.working")
        assert dp.dataset_working_marker() == expected
