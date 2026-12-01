from datetime import datetime, timedelta

import mbmmi
from mbmmi.user.session_manage import (
    SESSION_EXPIRE_SEC,
    _clear_sessions,
    _sessions_dict,
    create_session,
    extend_session,
    gc_sessions,
    generate_sessionid,
    get_valid_session,
    remove_session,
)


# generate_sessionid 長さチェック(文字種は標準ライブラリで保持しているため省略)
def test_generate_sessionid():
    assert len(generate_sessionid()) == 43  # 32byteをbase64にするので、32*(4/3)=43文字


# create_session セッション作成
def test_create_session():
    try:
        _clear_sessions()
        user_id = "01234567890123456789012345"

        session_id = create_session(user_id)

        assert len(_sessions_dict) == 1
        assert _sessions_dict[session_id].session_id == session_id
        assert _sessions_dict[session_id].user_id == user_id
        # expiresはユニットテストでは完全には確認できない。F2T等で確認すること。
        assert (
            timedelta(seconds=0)
            <= (
                (datetime.now() + timedelta(seconds=SESSION_EXPIRE_SEC))
                - _sessions_dict[session_id].expires
            )
            <= timedelta(seconds=10)
        )

    finally:
        _clear_sessions()


# create_session 同一のUserIdでセッションを複数作成できること
def test_create_session_multiple():
    try:
        _clear_sessions()
        user_id = "01234567890123456789012345"

        session_id_1 = create_session(user_id)
        session_id_2 = create_session(user_id)

        assert len(_sessions_dict) == 2
        assert (
            _sessions_dict[session_id_1].session_id
            != _sessions_dict[session_id_2].session_id
        )
        assert (
            _sessions_dict[session_id_1].user_id == _sessions_dict[session_id_2].user_id
        )

    finally:
        _clear_sessions()


# create_session 期限切れセッションが削除されること
def test_create_session_expire():
    try:
        _clear_sessions()
        # 期限切れセッションを作成
        user_id = "01234567890123456789012345"
        session_id_1 = create_session(user_id)
        _sessions_dict[session_id_1].expires = datetime.now() - timedelta(seconds=1)

        session_id_2 = create_session(user_id)

        assert len(_sessions_dict) == 1
        assert session_id_1 not in _sessions_dict
        assert session_id_2 in _sessions_dict

    finally:
        _clear_sessions()


class MockGenerateSessionId:
    mock_generate_count: int = 0

    def mock_generate_sessionid(self):
        """generate_sessionidのモック。最初の3回は重複したセッションIDを返す"""
        if self.mock_generate_count in [0, 1, 2]:
            self.mock_generate_count += 1
            return "0123456789012345678901234567890123456789012"
        return "0123456789012345678901234567890123456789013"


# create_session セッションid重複時
def test_create_session_duplication(monkeypatch):
    try:
        _clear_sessions()
        _sessions_dict.clear()
        mg = MockGenerateSessionId()
        monkeypatch.setattr(
            mbmmi.user.session_manage, "generate_sessionid", mg.mock_generate_sessionid
        )
        user_id = "01234567890123456789012345"
        session_id_1 = create_session(user_id)
        session_id_2 = create_session(user_id)

        assert len(_sessions_dict) == 2
        assert session_id_1 != session_id_2

    finally:
        _clear_sessions()


# get_valid_session 成功
def test_get_valid_session():
    try:
        _clear_sessions()
        user_id = "01234567890123456789012345"
        session_id = create_session(user_id)

        session = get_valid_session(session_id)

        assert session.session_id == session_id
        assert session.user_id == user_id

    finally:
        _clear_sessions()


# get_valid_session 該当セッションidなし
def test_get_valid_session_id_not_exists(monkeypatch):
    try:
        _clear_sessions()
        mg = MockGenerateSessionId()
        monkeypatch.setattr(
            mbmmi.user.session_manage, "generate_sessionid", mg.mock_generate_sessionid
        )
        user_id = "01234567890123456789012345"
        create_session(user_id)
        session_id = (
            "0123456789012345678901234567890123456789014"  # 存在しないセッションID
        )

        session = get_valid_session(session_id)

        assert session is None

    finally:
        _clear_sessions()


# get_valid_session 期限切れ
def test_get_valid_session_expired():
    try:
        _clear_sessions()
        _sessions_dict.clear()
        # 期限切れのセッションを作成
        user_id = "01234567890123456789012345"
        session_id = create_session(user_id)
        _sessions_dict[session_id].expires = datetime.now() - timedelta(seconds=1)

        session = get_valid_session(session_id)

        assert session is None
        assert session_id not in _sessions_dict

    finally:
        _clear_sessions()


# get_valid_session セッションなし
def test_get_valid_session_no_sessions():
    try:
        _clear_sessions()
        session_id = "0123456789012345678901234567890123456789014"

        session = get_valid_session(session_id)

        assert session is None

    finally:
        _clear_sessions()


# extend_session 成功
def test_extend_session():
    try:
        _clear_sessions()
        # 適度に古いが期限切れではないセッションを作成
        user_id = "01234567890123456789012345"
        session_id = create_session(user_id)
        _sessions_dict[session_id].expires = datetime.now() + timedelta(
            seconds=SESSION_EXPIRE_SEC / 2
        )

        session = extend_session(session_id)

        assert session.session_id == session_id
        assert session.user_id == user_id
        # expiresはユニットテストでは完全には確認できない。F2T等で確認すること。
        assert (
            timedelta(seconds=0)
            <= (
                (datetime.now() + timedelta(seconds=SESSION_EXPIRE_SEC))
                - session.expires
            )
            <= timedelta(seconds=10)
        )
        assert len(_sessions_dict) == 1
        assert session.session_id == _sessions_dict[session_id].session_id
        assert session.user_id == _sessions_dict[session_id].user_id
        assert session.expires == _sessions_dict[session_id].expires

    finally:
        _clear_sessions()


# extend_session 該当セッションidなし
def test_extend_session_id_not_exists(monkeypatch):
    try:
        _clear_sessions()
        mg = MockGenerateSessionId()
        monkeypatch.setattr(
            mbmmi.user.session_manage, "generate_sessionid", mg.mock_generate_sessionid
        )
        # 適度に古いが期限切れではないセッションを作成
        user_id = "01234567890123456789012345"
        session_id = create_session(user_id)
        _sessions_dict[session_id].expires = datetime.now() + timedelta(
            seconds=SESSION_EXPIRE_SEC / 2
        )
        fake_session_id = (
            "0123456789012345678901234567890123456789014"  # 存在しないセッションID
        )

        session = extend_session(fake_session_id)

        assert session is None

    finally:
        _clear_sessions()


# extend_session セッションなし
def test_extend_session_no_sessions(monkeypatch):
    try:
        _clear_sessions()
        fake_session_id = (
            "0123456789012345678901234567890123456789014"  # 存在しないセッションID
        )

        session = extend_session(fake_session_id)

        assert session is None

    finally:
        _clear_sessions()


# remove_session 成功
def test_remove_session():
    try:
        _clear_sessions()
        user_id = "01234567890123456789012345"
        session_id_1 = create_session(user_id)
        session_id_2 = create_session(user_id)
        session_id_3 = create_session(user_id)

        remove_session(session_id_2)

        assert len(_sessions_dict) == 2
        assert session_id_1 in _sessions_dict
        assert session_id_2 not in _sessions_dict
        assert session_id_3 in _sessions_dict

    finally:
        _clear_sessions()


# remove_session 該当セッションidなし
def test_remove_session_id_not_exists(monkeypatch):
    try:
        _clear_sessions()
        mg = MockGenerateSessionId()
        monkeypatch.setattr(
            mbmmi.user.session_manage, "generate_sessionid", mg.mock_generate_sessionid
        )
        user_id = "01234567890123456789012345"
        session_id = create_session(user_id)
        fake_session_id = (
            "0123456789012345678901234567890123456789014"  # 存在しないセッションID
        )

        remove_session(fake_session_id)

        assert len(_sessions_dict) == 1
        assert session_id in _sessions_dict

    finally:
        _clear_sessions()


# remove_session セッションなし
def test_remove_session_no_sessions(monkeypatch):
    try:
        _clear_sessions()
        fake_session_id = (
            "0123456789012345678901234567890123456789014"  # 存在しないセッションID
        )

        remove_session(fake_session_id)

        assert len(_sessions_dict) == 0

    finally:
        _clear_sessions()


# gc_sessions 期限切れのセッションだけ削除されること
def test_gc_sessions():
    try:
        _clear_sessions()
        # 期限切れのセッションを作成
        user_id = "01234567890123456789012345"
        session_id_old = create_session(user_id)
        _sessions_dict[session_id_old].expires = datetime.now() - timedelta(seconds=1)
        # 期限切れでないセッションを作成
        session_id_new = create_session(user_id)

        gc_sessions()

        assert len(_sessions_dict) == 1
        assert session_id_old not in _sessions_dict
        assert session_id_new in _sessions_dict

    finally:
        _clear_sessions()


# gc_sessions 全て期限切れでない
def test_gc_sessions_all_new():
    try:
        _clear_sessions()
        user_id = "01234567890123456789012345"
        create_session(user_id)
        create_session(user_id)
        create_session(user_id)

        gc_sessions()

        assert len(_sessions_dict) == 3

    finally:
        _clear_sessions()


# gc_sessions セッションなし
def test_gc_sessions_no_sessions():
    try:
        _clear_sessions()

        gc_sessions()

        assert len(_sessions_dict) == 0

    finally:
        _clear_sessions()
