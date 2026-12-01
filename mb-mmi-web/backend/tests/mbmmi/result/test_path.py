import os
from pathlib import Path, PurePath

import pytest
from mbmmi.result.path import ResultPath


@pytest.fixture(scope="module")
def path():
    return ResultPath(
        "/home/hitachi/mmi/data/Result/20230202_090508_20221222_093332_MB_MMI_4nm"
    )


def test_fspath(path: ResultPath):
    assert (
        os.fspath(path) == "/home/hitachi/mmi/data/Result/"
        "20230202_090508_20221222_093332_MB_MMI_4nm"
    )


def test_recipe_fspath(path: ResultPath):
    assert (
        os.fspath(path.recipe()) == "/home/hitachi/mmi/data/Result"
        "/20230202_090508_20221222_093332_MB_MMI_4nm/recipe"
    )


def test_recipe_common(path: ResultPath):
    assert path.recipe().common() == PurePath(
        "/home/hitachi/mmi/data/Result"
        "/20230202_090508_20221222_093332_MB_MMI_4nm/recipe"
        "/mmi_common_param.json"
    )


def test_recipe_mode(path: ResultPath):
    assert path.recipe().mode(1) == PurePath(
        "/home/hitachi/mmi/data/Result"
        "/20230202_090508_20221222_093332_MB_MMI_4nm/recipe/MMIP0001"
        "/mmi_mode_param.json"
    )


def test_images_db(path: ResultPath):
    assert path.images_db() == PurePath(
        "/home/hitachi/mmi/data/Result"
        "/20230202_090508_20221222_093332_MB_MMI_4nm/images.db"
    )


def test_cap_compare_db(path: ResultPath):
    assert path.cap_compare_db() == PurePath(
        "/home/hitachi/mmi/data/Result"
        "/20230202_090508_20221222_093332_MB_MMI_4nm/cap_compare.db"
    )


def test_ail_area_list(path: ResultPath):
    assert path.ail_area_list() == PurePath(
        "/home/hitachi/mmi/data/Result"
        "/20230202_090508_20221222_093332_MB_MMI_4nm/ail_area_list.json"
    )


def test_area_list(path: ResultPath):
    assert path.area_list() == PurePath(
        "/home/hitachi/mmi/data/Result"
        "/20230202_090508_20221222_093332_MB_MMI_4nm/area_list.json"
    )


def test_record(path: ResultPath):
    assert path.record() == PurePath(
        "/home/hitachi/mmi/data/Result"
        "/20230202_090508_20221222_093332_MB_MMI_4nm/record.json"
    )


def test_targets_arrow_care_area(path: ResultPath):
    assert path.targets_arrow() == PurePath(
        "/home/hitachi/mmi/data/Result"
        "/20230202_090508_20221222_093332_MB_MMI_4nm/arrows/targets.arrow"
    )


def test_overlay(path: ResultPath):
    assert path.overlay(1, 2) == PurePath(
        "/home/hitachi/mmi/data/Result"
        "/20230202_090508_20221222_093332_MB_MMI_4nm/0000001/002.png"
    )


def test_defect(path: ResultPath):
    assert path.defect(1, 2) == PurePath(
        "/home/hitachi/mmi/data/Result"
        "/20230202_090508_20221222_093332_MB_MMI_4nm/0000001/002.json"
    )


def test_clipped_defect_images_archive(path: ResultPath):
    assert path.clipped_defect_images_archive(1, 2) == PurePath(
        "/home/hitachi/mmi/data/Result"
        "/20230202_090508_20221222_093332_MB_MMI_4nm/0000001/002.zip"
    )


def test_defect_thumbnail(path: ResultPath):
    assert path.defect_thumbnail(1, 2, 3) == PurePath(
        "/home/hitachi/mmi/data/Result"
        "/20230202_090508_20221222_093332_MB_MMI_4nm/0000001/002_0003.png"
    )


def test_design(path: ResultPath):
    assert path.design(1) == PurePath(
        "/home/hitachi/mmi/data/Result"
        "/20230202_090508_20221222_093332_MB_MMI_4nm/ClippiedDesign/00001.poly5"
    )


def test_matching_result(path: ResultPath):
    assert path.matching_result(1, 2) == PurePath(
        "/home/hitachi/mmi/data/Result"
        "/20230202_090508_20221222_093332_MB_MMI_4nm/0000001/002.mat"
    )


def test_base_targets_arrow(path: ResultPath):
    assert path.base_targets_arrow("training_type", "model_name") == PurePath(
        "/home/hitachi/mmi/data/Result"
        "/20230202_090508_20221222_093332_MB_MMI_4nm/arrows/training_type/model_name/targets.arrow"
    )


def test_dataset_arrow(path: ResultPath):
    assert path.dataset_arrow() == PurePath(
        "/home/hitachi/mmi/data/Result"
        "/20230202_090508_20221222_093332_MB_MMI_4nm/forADCDataset/dataset.arrow"
    )


def test_predicted_arrow(path: ResultPath):
    assert path.predicted_arrow() == PurePath(
        "/home/hitachi/mmi/data/Result"
        "/20230202_090508_20221222_093332_MB_MMI_4nm/forADCDataset/predicted.arrow"
    )


def test_thumbnail(path: ResultPath):
    assert path.thumbnail(1) == PurePath(
        "/home/hitachi/mmi/data/Result"
        "/20230202_090508_20221222_093332_MB_MMI_4nm/0000001/0000001.png"
    )


def test_overlay_legacy(path: ResultPath):
    assert path.overlay_legacy(1, 2) == PurePath(
        "/home/hitachi/mmi/data/Result"
        "/20230202_090508_20221222_093332_MB_MMI_4nm/0000001/002.bmp"
    )


def test_defect_features_csv(path: ResultPath):
    assert path.defect_features_csv(1, 2) == PurePath(
        "/home/hitachi/mmi/data/Result"
        "/20230202_090508_20221222_093332_MB_MMI_4nm/0000001/002_features.csv"
    )


def test_lock_file(path: ResultPath):
    """ロックファイルパスの取得"""
    assert path.lock_file() == PurePath(
        "/home/hitachi/mmi/data/Result"
        "/20230202_090508_20221222_093332_MB_MMI_4nm/delete.lock"
    )


def test_as_path_returns_path_instance(path: ResultPath):
    """as_path() が Path インスタンスを返す"""
    # Act
    result = path.as_path()

    # Assert
    assert isinstance(result, Path)
    assert str(result) == (
        "/home/hitachi/mmi/data/Result/20230202_090508_20221222_093332_MB_MMI_4nm"
    )


def test_as_path_allows_filesystem_operations(tmp_path):
    """as_path() で取得した Path でファイルシステム操作ができる"""
    # Arrange
    test_dir = tmp_path / "result_test"
    test_dir.mkdir(parents=True)
    result_path = ResultPath(test_dir)

    # Act
    path_obj = result_path.as_path()

    # Assert
    assert path_obj.exists() is True
    assert path_obj.is_dir() is True


def test_pathlike_compatibility(tmp_path):
    """PathLike プロトコルの互換性テスト (Path コンストラクタで使用可能)"""
    # Arrange
    test_dir = tmp_path / "result_pathlike"
    test_dir.mkdir(parents=True)
    result_path = ResultPath(test_dir)

    # Act
    path_obj = Path(result_path)

    # Assert
    assert isinstance(path_obj, Path)
    assert path_obj.exists() is True
    assert str(path_obj) == str(test_dir)
