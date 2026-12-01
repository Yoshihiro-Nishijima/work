from datetime import datetime, timedelta

import pytest
from fastapi import HTTPException
from mbmmi.user.session_manage import (
    SESSION_EXPIRE_SEC,
    _clear_sessions,
    _sessions_dict,
    create_session,
)
from webapp.session_auth import get_current_session

pytestmark = pytest.mark.anyio


class MockClient:
    def __init__(self, host: str):
        self.host = host


class MockUrl:
    def __init__(self, path: str):
        self.path = path


class MockRequest:
    def __init__(self, host: str, path: str, session_id: str):
        self.client = MockClient(host)
        self.url = MockUrl(path)
        self.cookies = {"session_id": session_id}


# 正常
async def test_get_current_session():
    try:
        _clear_sessions()
        # 適度に古いが期限切れではないセッションを作成
        user_id = "01234567890123456789012345"
        session_id = create_session(user_id)
        _sessions_dict[session_id].expires = datetime.now() + timedelta(
            seconds=SESSION_EXPIRE_SEC / 2
        )
        request = MockRequest("1.2.3.4", "/api/", session_id)

        session = await get_current_session(request)
        # セッションが取得できること、期限が延長されること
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

    finally:
        _clear_sessions()


# 学習GUIは除外
async def test_get_current_session_ignore_host():
    try:
        _clear_sessions()
        request = MockRequest("192.168.254.199", "/api/", None)

        session = await get_current_session(request)

        assert session is None

    finally:
        _clear_sessions()


# API以外は除外(フロントエンド側で認証チェックする)
async def test_get_current_session_no_api():
    try:
        _clear_sessions()
        request = MockRequest("1.2.3.4", "/login", None)

        session = await get_current_session(request)

        assert session is None

    finally:
        _clear_sessions()


# ログイン画面除外
async def test_get_current_session_login():
    try:
        _clear_sessions()
        request = MockRequest("1.2.3.4", "/api/auth/login", None)

        session = await get_current_session(request)

        assert session is None

    finally:
        _clear_sessions()


# ログアウトAPIは除外
async def test_get_current_session_logout():
    try:
        _clear_sessions()
        request = MockRequest("1.2.3.4", "/api/auth/logout", None)

        session = await get_current_session(request)

        assert session is None

    finally:
        _clear_sessions()


# セッションIDが空
async def test_get_current_session_no_session():
    try:
        _clear_sessions()
        request = MockRequest("1.2.3.4", "/api/", None)

        with pytest.raises(HTTPException) as e:
            await get_current_session(request)

        assert e.value.status_code == 401

    finally:
        _clear_sessions()


# 期限切れ
async def test_get_current_session_expired():
    try:
        _clear_sessions()
        # 期限切れセッションを作成
        user_id = "01234567890123456789012345"
        session_id = create_session(user_id)
        _sessions_dict[session_id].expires = datetime.now() - timedelta(seconds=1)
        request = MockRequest("1.2.3.4", "/api/", session_id)

        with pytest.raises(HTTPException) as e:
            await get_current_session(request)

        assert e.value.status_code == 401

    finally:
        _clear_sessions()


# リダイレクト
async def test_get_current_session_redirect():
    try:
        _clear_sessions()

        request = MockRequest("1.2.3.4", "/integrated-viewer/test", None)
        # リダイレクトするので例外にはならない
        await get_current_session(request)

        # TODO loginへのリダイレクトの確認

    finally:
        _clear_sessions()
