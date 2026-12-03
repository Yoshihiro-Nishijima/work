"""セッション管理"""

import secrets
from datetime import datetime, timedelta

from pydantic import BaseModel

# セッション有効期限[sec]
SESSION_EXPIRE_SEC = 21600  # 6[hour] x 3600[sec]


class Session(BaseModel):
    session_id: str
    user_id: str
    expires: datetime

    def __init__(self, session_id: str, user_id: str) -> None:
        super().__init__(
            session_id=session_id,
            user_id=user_id,
            expires=datetime.now() + timedelta(seconds=SESSION_EXPIRE_SEC),
        )

    def expired(self) -> bool:
        """セッションが期限切れか否か

        Returns:
            bool: セッションが期限切れか否か
        """
        return datetime.now() >= self.expires

    def extend(self) -> None:
        """セッション期限を延長"""
        self.expires = datetime.now() + timedelta(seconds=SESSION_EXPIRE_SEC)


# セッション管理 dict. K:session_id V:Session
_sessions_dict: dict[str, Session] = {}


def generate_sessionid() -> str:
    """セッションID生成
    32byteのランダムバイトを含む URLセーフなランダム テキスト文字列

    Returns:
        str: セッションID
    """
    return secrets.token_urlsafe(32)


def create_session(user_id: str) -> str:
    """セッション生成
    新規にセッションIDを生成してユーザIDに紐づけて管理
    ユーザID有無はチェックしない

    Args:
        user_id (str): ユーザID

    Returns:
        str: セッションID
    """
    gc_sessions()
    session_id = generate_sessionid()
    # 念のため重複チェック
    while session_id in _sessions_dict:
        session_id = generate_sessionid()
    _sessions_dict[session_id] = Session(session_id, user_id)
    return session_id


def get_valid_session(session_id: str) -> Session | None:
    """有効なセッションを取得

    Args:
        session_id (str): セッションID

    Returns:
        Session | None: 有効なセッション
    """
    session = _sessions_dict.get(session_id)
    if session is None:
        return None
    if session.expired():
        del _sessions_dict[session_id]
        return None
    return session


def extend_session(session_id: str) -> Session | None:
    """有効なセッションの期限を延長する

    Args:
        sessioin_id (str): セッションID

    Returns:
        Session | None: 期限延長済みの有効なセッション
    """
    session = get_valid_session(session_id)
    if session is None:
        return None
    _sessions_dict[session_id].extend()
    return _sessions_dict[session_id]


def remove_session(session_id: str) -> None:
    """セッション削除

    Args:
        session_id (str): セッションID
    """
    # 該当セッションがなくてもエラーとしない
    _sessions_dict.pop(session_id, None)


def gc_sessions() -> None:
    """期限切れのセッションを削除する"""
    session_keys = list(_sessions_dict.keys())
    for session_id in session_keys:
        if _sessions_dict[session_id].expired():
            remove_session(session_id)


def _clear_sessions() -> None:
    """全セッションを削除する(ユニットテスト用)"""
    _sessions_dict.clear()
