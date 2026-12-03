import shutil
from os.path import expanduser
from pathlib import Path
from tempfile import TemporaryDirectory

from mbmmi.config._utils import validate_directory
from pydantic import DirectoryPath


def test_validate_directory_path():
    with TemporaryDirectory(dir=expanduser("~")) as root:
        root_str = f"{root}/test"
        if Path(root_str).exists():
            shutil.rmtree(root_str)

        # dir1 は事前に作成
        dir1_str = f"{root_str}/no1"
        path1 = Path(dir1_str)
        path1.mkdir(exist_ok=True, parents=True)
        assert path1.exists()

        # dir2 は作成しない
        dir2_str = f"{root_str}/no2"
        path2 = Path(dir2_str)
        assert not Path(dir2_str).exists()

        # 絶対パスではなくユーザホームで指定
        user_root_str = root_str.replace(expanduser("~"), "~")
        dir_path_1: DirectoryPath = validate_directory(f"{user_root_str}/no1")
        dir_path_2: DirectoryPath = validate_directory(f"{user_root_str}/no2")

        # Path が生成されることを確認
        expect_directory_path_1 = Path(path1)
        expect_directory_path_2 = Path(path2)
        assert str(dir_path_1) == str(expect_directory_path_1)
        assert str(dir_path_2) == str(expect_directory_path_2)
        # ディレクトリが作成されることを確認
        assert path1.exists()
        assert path2.exists()
