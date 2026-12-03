import os
from pathlib import Path, PurePath

import pytest
from mbmmi.tool_data.path import TOOLDataPath


@pytest.fixture(scope="module")
def path():
    return TOOLDataPath(
        "/home/hitachi/mmi/data/Tool/20230224_154748_MB_inspection_MMI_4nm_demo"
    )


def test_fspath(path: TOOLDataPath):
    assert (
        os.fspath(path) == "/home/hitachi/mmi/data/Tool/"
        "20230224_154748_MB_inspection_MMI_4nm_demo"
    )


def test_sem(path: TOOLDataPath):
    assert path.sem(1, 1) == PurePath(
        "/home/hitachi/mmi/data/Tool/"
        "20230224_154748_MB_inspection_MMI_4nm_demo/0000001/001.bmp"
    )


def test_sem_args(path: TOOLDataPath):
    assert path.sem(2, 3) == PurePath(
        "/home/hitachi/mmi/data/Tool/20230224_154748_MB_inspection_MMI_4nm_demo/0000002/003.bmp"
    )


def test_recipe(path: TOOLDataPath):
    assert (
        os.fspath(path.recipe("class_name", "idw", "idp"))
        == "/home/hitachi/mmi/data/Tool/"
        "20230224_154748_MB_inspection_MMI_4nm_demo/"
        "recexec/class_name/data/idw/idp"
    )


def test_lock_file(path: TOOLDataPath):
    """ロックファイルパスの取得"""
    assert path.lock_file() == PurePath(
        "/home/hitachi/mmi/data/Tool/"
        "20230224_154748_MB_inspection_MMI_4nm_demo/delete.lock"
    )


def test_as_path_returns_path_instance(path: TOOLDataPath):
    """as_path() が Path インスタンスを返す"""
    # Act
    result = path.as_path()

    # Assert
    assert isinstance(result, Path)
    assert str(result) == (
        "/home/hitachi/mmi/data/Tool/20230224_154748_MB_inspection_MMI_4nm_demo"
    )


def test_as_path_allows_filesystem_operations(tmp_path):
    """as_path() で取得した Path でファイルシステム操作ができる"""
    # Arrange
    test_dir = tmp_path / "tool_data_test"
    test_dir.mkdir(parents=True)
    tool_data_path = TOOLDataPath(test_dir)

    # Act
    path_obj = tool_data_path.as_path()

    # Assert
    assert path_obj.exists() is True
    assert path_obj.is_dir() is True


def test_pathlike_compatibility(tmp_path):
    """PathLike プロトコルの互換性テスト (Path コンストラクタで使用可能)"""
    # Arrange
    test_dir = tmp_path / "tool_data_pathlike"
    test_dir.mkdir(parents=True)
    tool_data_path = TOOLDataPath(test_dir)

    # Act
    path_obj = Path(tool_data_path)

    # Assert
    assert isinstance(path_obj, Path)
    assert path_obj.exists() is True
    assert str(path_obj) == str(test_dir)
