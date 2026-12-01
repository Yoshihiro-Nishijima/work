from unittest.mock import Mock

import orjson
import pytest
from fastapi.testclient import TestClient
from httpx import Cookies

from mbmmi.env import Settings
from mbmmi.user.session_manage import (
    _clear_sessions,
    _sessions_dict,
    create_session,
    get_valid_session,
)
from webapp.main import app

client = TestClient(app)


@pytest.fixture
def mock_user_functions(monkeypatch):
    """ユーザー管理関連の関数をモック化。

    - authenticate_user: ログイン認証をモック
    - mk_tmpdir: 一時ディレクトリ作成をモック
    - rm_tmpdir: 一時ディレクトリ削除をモック
    """
    # テストユーザーのモック
    mock_user = Mock()
    mock_user.userId = "01J3CCQA5TJAWPSJCTDSX51NAN"
    mock_user.loginId = "test1"

    # authenticate_userをモック化
    def mock_authenticate(login_id: str, password: str):
        if login_id == "test1" and password == "1111":
            return mock_user
        return None

    monkeypatch.setattr("webapp.routers.api.auth.authenticate_user", mock_authenticate)
    monkeypatch.setattr("webapp.routers.api.auth.mk_tmpdir", lambda session_id: None)
    monkeypatch.setattr("webapp.routers.api.auth.rm_tmpdir", lambda session_id: None)
    return mock_user


# login 成功
def test_login(tmp_path, monkeypatch, mock_user_functions):
    try:
        # 一時ディレクトリは作成しない（モック化されているため）
        tmp_target_dir = tmp_path / "tmp"
        monkeypatch.setattr(Settings, "tmp_path", tmp_target_dir)

        post_info = {"login_id": "test1", "password": "1111"}
        response = client.post("/api/auth/login", json=post_info)

        # 正常応答すること
        assert response.status_code == 200
        # CookieにセッションIDがセットされること
        text_json = orjson.loads(response.text)
        sc_list = response.headers["set-cookie"].split(";")
        assert sc_list[0].strip() == f"session_id={text_json['session_id']}"
        assert sc_list[1].strip() == "HttpOnly"
        assert sc_list[2].strip() == "Path=/"
        assert text_json["message"] == "ログインに成功しました。"

    finally:
        _clear_sessions()


# login 失敗
def test_login_fail(tmp_path, monkeypatch, mock_user_functions):
    try:
        post_info = {"login_id": "test1", "password": "1112"}
        response = client.post("/api/auth/login", json=post_info)

        # 認証エラー応答
        assert response.status_code == 401
        # CookieにセッションIDがセットされていないこと
        text_json = orjson.loads(response.text)
        assert "set-cookie" not in text_json

    finally:
        _clear_sessions()


# logout 成功
def test_logout(tmp_path, monkeypatch, mock_user_functions):
    try:
        # ログアウトするユーザのセッション
        user_id_1 = "01J3CCQA5TJAWPSJCTDSX51NAN"  # login_id:test1
        session_id_1 = create_session(user_id_1)

        # ログイン継続するユーザのセッション
        user_id_2 = "01J3CCQTDYYB1W3TCKZ8ZMKYZY"  # login_id:test2
        session_id_2 = create_session(user_id_2)

        session_cookie = Cookies()
        session_cookie.set("session_id", session_id_1)
        client.cookies = session_cookie
        response = client.post("/api/auth/logout")

        # 正常応答すること
        assert response.status_code == 200
        text_json = orjson.loads(response.text)
        assert text_json["message"] == "ログアウトしました。"

        # セッションが削除されること
        assert len(_sessions_dict) == 1
        assert get_valid_session(session_id_1) is None
        # ログアウト対象外のセッションは残ること
        assert get_valid_session(session_id_2) is not None

    finally:
        _clear_sessions()


# logout 未ログイン時
def test_logout_no_session(tmp_path, monkeypatch, mock_user_functions):
    try:
        # ログイン継続するユーザのセッション
        user_id_2 = "01J3CCQTDYYB1W3TCKZ8ZMKYZY"  # login_id:test2
        session_id_2 = create_session(user_id_2)

        session_id = "0123456789012345678901234567890123456789012"
        session_cookie = Cookies()
        session_cookie.set("session_id", session_id)
        client.cookies = session_cookie
        response = client.post("/api/auth/logout")

        # 正常応答すること
        assert response.status_code == 200
        text_json = orjson.loads(response.text)
        assert text_json["message"] == "ログアウトしました。"

        # 無関係のセッションが削除されないこと
        assert len(_sessions_dict) == 1
        assert get_valid_session(session_id_2) is not None

    finally:
        _clear_sessions()
