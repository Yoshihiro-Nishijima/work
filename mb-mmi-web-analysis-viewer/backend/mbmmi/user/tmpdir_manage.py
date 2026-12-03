import os
import shutil

from webapp.logging import logger

from mbmmi.env import get_settings
from mbmmi.user.session_manage import get_valid_session

DIRNAME_SPLITTER = "-"


def get_tmpdir_path(session_id: str) -> os.PathLike[str]:
    """セッションごとの一時ディレクトリの絶対パスを取得する。

    Args:
        session_id (str): セッションID

    Returns:
        str: 一時ディレクトリの絶対パス
    """
    return os.path.join(get_settings().tmp_path, session_id)


def mk_tmpdir(session_id: str) -> None:
    """セッションごとの一時ディレクトリを作成する。

    Args:
        session_id (str): セッションID

    Raises:
        FileNotFound: 親ディレクトリが存在しない。
    """
    gc_tmpdir()
    try:
        os.mkdir(get_tmpdir_path(session_id), mode=0o700)
    except FileExistsError:
        # 既に存在する場合はエラーとしない
        pass


def rm_tmpdir(session_id: str) -> None:
    """セッションごとの一時ディレクトリを削除する。

    Args:
        session_id (str): セッションID
    """
    try:
        shutil.rmtree(get_tmpdir_path(session_id))
    except FileNotFoundError:
        # ファイルがない場合はエラーとしない
        pass


def gc_tmpdir() -> None:
    """未使用の一時ディレクトリを削除する。"""
    root = get_settings().tmp_path
    # ディレクトリ名はセッションID
    for session_id in os.listdir(root):
        try:
            fullpath = os.path.join(root, session_id)
            if os.path.isdir(fullpath):
                # セッションIDをキーにセッションを検索し、該当なしならば削除
                session = get_valid_session(session_id)
                if session is None:
                    shutil.rmtree(fullpath)
        except Exception as e:
            logger.error(f"{type(e)} {e!s}")
            # エラーがあっても処理を続行する
