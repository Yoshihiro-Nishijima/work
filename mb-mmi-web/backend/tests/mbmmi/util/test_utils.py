import os
import time
from datetime import datetime
from pathlib import Path

import pytest
from mbmmi.util.utils import count_files, get_epoch_seconds, make_datetime_directory


def test_get_epoch_seconds_with_specific_datetime():
    dt = datetime(1970, 1, 1)
    expected = int(dt.timestamp())
    assert get_epoch_seconds(dt) == expected


def test_get_epoch_seconds_default_is_now():
    before = int(time.time())
    val = get_epoch_seconds()
    after = int(time.time())
    assert before <= val <= after


def test_make_datetime_directory(tmp_path):
    """make_datetime_directory 成功"""
    dir_name, dir_path = make_datetime_directory(
        tmp_path, datetime(2000, 1, 2, 3, 4, 5)
    )
    assert Path(tmp_path / "20000102030405").exists() is True
    assert dir_name == "20000102030405"
    assert dir_path == str(tmp_path / "20000102030405")


def test_make_datetime_directory_format(tmp_path):
    """make_datetime_directory 成功(フォーマット付)"""
    dir_name, dir_path = make_datetime_directory(
        tmp_path, datetime(2000, 1, 2, 3, 4, 5), "start_%Y%m%d_%H%M%S_end"
    )
    assert Path(tmp_path / "start_20000102_030405_end").exists() is True
    assert dir_name == "start_20000102_030405_end"
    assert dir_path == str(tmp_path / "start_20000102_030405_end")


def test_make_datetime_directory_add_5sec(tmp_path):
    """make_datetime_directory 成功(既存ディレクトリがあるため、4秒ずらす)"""
    [os.makedirs(tmp_path / f"start_20000102_0304{sec:02d}_end") for sec in range(5, 9)]
    dir_name, dir_path = make_datetime_directory(
        tmp_path, datetime(2000, 1, 2, 3, 4, 5), "start_%Y%m%d_%H%M%S_end"
    )
    assert Path(tmp_path / "start_20000102_030409_end").exists() is True
    assert dir_name == "start_20000102_030409_end"
    assert dir_path == str(tmp_path / "start_20000102_030409_end")


def test_make_datetime_directory_error(tmp_path):
    """make_datetime_directory 失敗(既存ディレクトリがあるため作成できず)"""
    [
        os.makedirs(tmp_path / f"start_20000102_0304{sec:02d}_end")
        for sec in range(5, 10)
    ]
    with pytest.raises(FileExistsError):
        make_datetime_directory(
            tmp_path, datetime(2000, 1, 2, 3, 4, 5), "start_%Y%m%d_%H%M%S_end"
        )


def test_make_datetime_directory_conflict(tmp_path, monkeypatch):
    """make_datetime_directory 他処理とディレクトリ作成が重複した時"""
    os.makedirs(tmp_path / "start_20000102_030405_end")

    original_exists = Path.exists

    def exists_mock(self: Path, *, follow_symlinks: bool = True):
        if self == tmp_path / "start_20000102_030405_end":
            return False
        return original_exists(self, follow_symlinks=follow_symlinks)

    monkeypatch.setattr("pathlib.Path.exists", exists_mock)

    dir_name, dir_path = make_datetime_directory(
        tmp_path, datetime(2000, 1, 2, 3, 4, 5), "start_%Y%m%d_%H%M%S_end"
    )
    assert Path(tmp_path / "start_20000102_030406_end").exists() is True
    assert dir_name == "start_20000102_030406_end"
    assert dir_path == str(tmp_path / "start_20000102_030406_end")


def test_count_files_empty_directory(tmp_path):
    """count_files 空ディレクトリ"""
    assert count_files(tmp_path) == 0


def test_count_files_only_files(tmp_path):
    """count_files ファイルのみ"""
    (tmp_path / "file1.txt").touch()
    (tmp_path / "file2.txt").touch()
    (tmp_path / "file3.txt").touch()
    assert count_files(tmp_path) == 3


def test_count_files_with_subdirectories(tmp_path):
    """count_files サブディレクトリを含む"""
    # ルート直下のファイル
    (tmp_path / "root_file1.txt").touch()
    (tmp_path / "root_file2.txt").touch()

    # サブディレクトリとファイル
    sub_dir1 = tmp_path / "subdir1"
    sub_dir1.mkdir()
    (sub_dir1 / "file1.txt").touch()
    (sub_dir1 / "file2.txt").touch()

    sub_dir2 = tmp_path / "subdir2"
    sub_dir2.mkdir()
    (sub_dir2 / "file3.txt").touch()

    # 合計: 2 (ルート) + 2 (subdir1) + 1 (subdir2) = 5
    assert count_files(tmp_path) == 5


def test_count_files_nested_directories(tmp_path):
    """count_files ネストしたディレクトリ"""
    # ルート直下のファイル
    (tmp_path / "root_file.txt").touch()

    # 第1階層
    level1 = tmp_path / "level1"
    level1.mkdir()
    (level1 / "file1.txt").touch()

    # 第2階層
    level2 = level1 / "level2"
    level2.mkdir()
    (level2 / "file2.txt").touch()
    (level2 / "file3.txt").touch()

    # 合計: 1 (ルート) + 1 (level1) + 2 (level2) = 4
    assert count_files(tmp_path) == 4


def test_count_files_empty_subdirectories(tmp_path):
    """count_files 空のサブディレクトリを含む"""
    (tmp_path / "file.txt").touch()

    empty_dir = tmp_path / "empty"
    empty_dir.mkdir()

    # 空ディレクトリはカウントしない
    assert count_files(tmp_path) == 1


def test_count_files_mixed_structure(tmp_path):
    """count_files 複雑な構造"""
    # ルート直下
    (tmp_path / "root1.txt").touch()
    (tmp_path / "root2.txt").touch()

    # サブディレクトリ1
    dir1 = tmp_path / "dir1"
    dir1.mkdir()
    (dir1 / "file1.txt").touch()

    # サブディレクトリ2 (空)
    dir2 = tmp_path / "dir2"
    dir2.mkdir()

    # サブディレクトリ3 (ネスト)
    dir3 = tmp_path / "dir3"
    dir3.mkdir()
    (dir3 / "file2.txt").touch()

    nested = dir3 / "nested"
    nested.mkdir()
    (nested / "file3.txt").touch()
    (nested / "file4.txt").touch()

    # 合計: 2 (ルート) + 1 (dir1) + 0 (dir2) + 1 (dir3) + 2 (nested) = 6
    assert count_files(tmp_path) == 6
