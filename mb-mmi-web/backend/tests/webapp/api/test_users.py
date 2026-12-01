from unittest.mock import Mock

import orjson
import pytest
from fastapi.testclient import TestClient
from httpx import Cookies
from mbmmi.env import Settings
from mbmmi.user.session_manage import _clear_sessions, create_session
from webapp.main import app

client = TestClient(app)


@pytest.fixture
def mock_user_get(monkeypatch):
    """user_manage.get関数をモック化してDBアクセスを回避。

    - ユーザーID "01J3CCQA5TJAWPSJCTDSX51NAN" に対してtest1ユーザーを返す
    - ユーザーID "01J3CCQTDYYB1W3TCKZ8ZMKYZY" に対してtest2ユーザーを返す
    - その他のユーザーIDに対してはNoneを返す
    """

    def mock_get_user(user_id: str):
        if user_id == "01J3CCQA5TJAWPSJCTDSX51NAN":
            mock_user = Mock()
            mock_user.user_id = "01J3CCQA5TJAWPSJCTDSX51NAN"
            mock_user.login_id = "test1"
            return mock_user
        elif user_id == "01J3CCQTDYYB1W3TCKZ8ZMKYZY":
            mock_user = Mock()
            mock_user.user_id = "01J3CCQTDYYB1W3TCKZ8ZMKYZY"
            mock_user.login_id = "test2"
            return mock_user
        return None

    monkeypatch.setattr("mbmmi.user.user_manage.get", mock_get_user)
    return mock_get_user


# get_logined_user 成功
def test_get_logined_user(tmp_path, monkeypatch, mock_user_get):
    try:
        expect_login_id = "test1"
        user_id = "01J3CCQA5TJAWPSJCTDSX51NAN"
        session_id = create_session(user_id)
        session_cookie = Cookies()
        session_cookie.set("session_id", session_id)
        client.cookies = session_cookie
        response = client.get("/api/users/me")

        # 正常応答
        assert response.status_code == 200
        # ログインユーザのログインIDが取得できること
        text_json = orjson.loads(response.text)
        assert text_json["loginId"] == expect_login_id

    finally:
        _clear_sessions()


# get_logined_user セッション未指定
def test_get_logined_user_no_session(tmp_path, monkeypatch, mock_user_get):
    try:
        response = client.get("/api/users/me")

        # 401応答
        assert response.status_code == 401

    finally:
        _clear_sessions()


# get_logined_user 不正セッション
def test_get_logined_user_invalid_session(tmp_path, monkeypatch, mock_user_get):
    try:
        session_id = "0123456789012345678901234567890123456789012"
        session_cookie = Cookies()
        session_cookie.set("session_id", session_id)
        client.cookies = session_cookie
        response = client.get("/api/users/me")

        # 401応答
        assert response.status_code == 401

    finally:
        _clear_sessions()


# get_logined_user 不正ユーザ
def test_get_logined_user_invalid_user(tmp_path, monkeypatch, mock_user_get):
    try:
        user_id = "hogehoge"
        session_id = create_session(user_id)
        session_cookie = Cookies()
        session_cookie.set("session_id", session_id)
        client.cookies = session_cookie
        response = client.get("/api/users/me")

        # 404応答
        assert response.status_code == 404

    finally:
        _clear_sessions()


# get_logined_user_tmpdir 成功
def test_get_logined_user_tmpdir(tmp_path, monkeypatch, mock_user_get):
    try:
        target_dir = tmp_path / "tmp"
        monkeypatch.setattr(Settings, "tmp_path", target_dir)

        user_id = "01J3CCQA5TJAWPSJCTDSX51NAN"
        session_id = create_session(user_id)
        session_cookie = Cookies()
        session_cookie.set("session_id", session_id)
        client.cookies = session_cookie
        response = client.get("/api/users/tmpdir")

        # 正常応答
        assert response.status_code == 200
        # ログインユーザのtmpdirが取得できること
        text_json = orjson.loads(response.text)
        assert text_json == f"{target_dir}/{session_id}"

    finally:
        _clear_sessions()


# get_logined_user_tmpdir セッション未指定
def test_get_logined_user_tmpdir_no_session(tmp_path, monkeypatch, mock_user_get):
    try:
        response = client.get("/api/users/tmpdir")

        # 200応答
        assert response.status_code == 200
        text_json = orjson.loads(response.text)
        assert text_json == ""

    finally:
        _clear_sessions()


# get_logined_user_tmpdir 不正セッション
def test_get_logined_user_tmpdir_invalid_session(tmp_path, monkeypatch, mock_user_get):
    try:
        session_id = "0123456789012345678901234567890123456789012"
        session_cookie = Cookies()
        session_cookie.set("session_id", session_id)
        client.cookies = session_cookie
        response = client.get("/api/users/tmpdir")

        # 200応答
        assert response.status_code == 200
        text_json = orjson.loads(response.text)
        assert text_json == ""

    finally:
        _clear_sessions()
