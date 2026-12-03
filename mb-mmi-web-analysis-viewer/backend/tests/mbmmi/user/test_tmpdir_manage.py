import os
import pathlib

import pytest
from mbmmi.env import Settings
from mbmmi.user.session_manage import _clear_sessions, create_session
from mbmmi.user.tmpdir_manage import gc_tmpdir, get_tmpdir_path, mk_tmpdir, rm_tmpdir


# get_tmpdir_path
def test_get_tmpdir_path(tmp_path, monkeypatch):
    target_dir = tmp_path / "tmp"
    monkeypatch.setattr(Settings, "tmp_path", target_dir)
    session_id = "1234567890123456789012345678901234567890123"

    tmpdir_path = get_tmpdir_path(session_id)

    assert tmpdir_path == os.path.join(
        target_dir,
        "1234567890123456789012345678901234567890123",
    )


# mk_tmpdir (正常)
def test_mk_tmpdir(tmp_path, monkeypatch):
    target_dir = tmp_path / "tmp"
    monkeypatch.setattr(Settings, "tmp_path", target_dir)
    os.makedirs(target_dir, exist_ok=True)
    session_id = "1234567890123456789012345678901234567890123"
    tmpdir_path = get_tmpdir_path(session_id)

    mk_tmpdir(session_id)

    # tmpディレクトリ内に一時ディレクトリが作成されること
    dirs = os.listdir(target_dir)
    assert len(dirs) == 1
    assert os.path.join(target_dir, dirs[0]) == tmpdir_path
    assert os.path.isdir(tmpdir_path)


# mk_tmpdir (ディレクトリが既に存在する)
def test_mk_tmpdir_dir_exists(tmp_path, monkeypatch):
    target_dir = tmp_path / "tmp"
    monkeypatch.setattr(Settings, "tmp_path", target_dir)
    os.makedirs(target_dir, exist_ok=True)
    session_id = "1234567890123456789012345678901234567890123"
    tmpdir_path = get_tmpdir_path(session_id)
    os.makedirs(tmpdir_path, exist_ok=True, mode=0o700)

    mk_tmpdir(session_id)

    # tmpディレクトリ内に一時ディレクトリが作成されること
    dirs = os.listdir(target_dir)
    assert len(dirs) == 1
    assert os.path.join(target_dir, dirs[0]) == tmpdir_path
    assert os.path.isdir(tmpdir_path)


# mk_tmpdir (親ディレクトリなし)
def test_mk_tmpdir_parent_dir_not_exists(tmp_path, monkeypatch):
    target_dir = tmp_path / "tmp"
    monkeypatch.setattr(Settings, "tmp_path", target_dir)
    session_id = "1234567890123456789012345678901234567890123"

    with pytest.raises(FileNotFoundError):
        mk_tmpdir(session_id)


# mk_tmpdir (セッションがない一時ディレクトリは削除)
def test_mk_tmpdir_gc(tmp_path, monkeypatch):
    try:
        target_dir = tmp_path / "tmp"
        monkeypatch.setattr(Settings, "tmp_path", target_dir)
        os.makedirs(target_dir, exist_ok=True)

        # 正常なセッションと一時ディレクトリを作成
        good_user_id_1 = "12345678901234567890123456"
        good_session_id_1 = create_session(good_user_id_1)
        mk_tmpdir(good_session_id_1)
        good_tmp_dir_1 = get_tmpdir_path(good_session_id_1)

        # セッションが存在しない一時ディレクトリを作成
        no_session_session_id = "2234567890123456789012345678901234567890123"
        mk_tmpdir(no_session_session_id)

        # 正常なセッションと一時ディレクトリを作成
        good_user_id_2 = "32345678901234567890123456"
        good_session_id_2 = create_session(good_user_id_2)
        mk_tmpdir(good_session_id_2)
        good_tmp_dir_2 = get_tmpdir_path(good_session_id_2)

        # ディレクトリ作成時にセッションがないディレクトリは削除する
        dirs = sorted(os.listdir(target_dir))
        _ = sorted([good_tmp_dir_1, good_tmp_dir_2])
        assert len(dirs) == 2
        good_tmp_dirs = sorted([good_tmp_dir_1, good_tmp_dir_2])
        assert os.path.join(target_dir, dirs[0]) == good_tmp_dirs[0]
        assert os.path.join(target_dir, dirs[1]) == good_tmp_dirs[1]
    finally:
        _clear_sessions()


# rm_tmpdir (正常)
def test_rm_tmpdir(tmp_path, monkeypatch):
    target_dir = tmp_path / "tmp"
    monkeypatch.setattr(Settings, "tmp_path", target_dir)
    os.makedirs(target_dir, exist_ok=True)
    session_id = "1234567890123456789012345678901234567890123"
    # 一時ディレクトリのルートディレクトリを配置
    tmpdir_path = get_tmpdir_path(session_id)
    os.makedirs(tmpdir_path, exist_ok=True, mode=0o700)
    # ルートディレクトリにファイルを配置
    pathlib.Path.touch(os.path.join(tmpdir_path, "file1"))
    # ルートディレクトリにサブディレクトリを配置
    subdir = os.path.join(tmpdir_path, "subdir")
    os.makedirs(subdir, exist_ok=True, mode=0o700)
    # サブディレクトリにファイルを配置
    pathlib.Path.touch(os.path.join(subdir, "file2"))

    rm_tmpdir(session_id)

    # tmpディレクトリ内の一時ディレクトリが削除されること
    dirs = os.listdir(target_dir)
    assert len(dirs) == 0


# rm_tmpdir (ディレクトリなし)
def test_rm_tmpdir_no_dir(tmp_path, monkeypatch):
    target_dir = tmp_path / "tmp"
    monkeypatch.setattr(Settings, "tmp_path", target_dir)
    os.makedirs(target_dir, exist_ok=True)
    session_id = "1234567890123456789012345678901234567890123"

    rm_tmpdir(session_id)

    # tmpディレクトリ内の一時ディレクトリが削除されること
    dirs = os.listdir(target_dir)
    assert len(dirs) == 0


# gc_tmpdir (セッションがない一時ディレクトリは削除)
def test_gc_tmpdir_no_session(tmp_path, monkeypatch):
    try:
        target_dir = tmp_path / "tmp"
        monkeypatch.setattr(Settings, "tmp_path", target_dir)
        os.makedirs(target_dir, exist_ok=True)

        # 正常なセッションと一時ディレクトリを作成
        good_user_id = "12345678901234567890123456"
        good_session_id = create_session(good_user_id)
        mk_tmpdir(good_session_id)
        good_tmp_dir = get_tmpdir_path(good_session_id)

        # セッションが存在しない一時ディレクトリを作成
        no_session_session_id = "2234567890123456789012345678901234567890123"
        mk_tmpdir(no_session_session_id)

        gc_tmpdir()

        # 正常なセッションがあるディレクトリは削除しない
        # セッションがないディレクトリは削除する
        dirs = os.listdir(target_dir)
        assert len(dirs) == 1
        assert os.path.join(target_dir, dirs[0]) == good_tmp_dir
    finally:
        _clear_sessions()
