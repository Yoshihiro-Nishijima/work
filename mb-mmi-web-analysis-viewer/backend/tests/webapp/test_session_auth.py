from datetime import datetime, timedelta
from urllib.parse import quote

import pytest
from fastapi import HTTPException
from mbmmi.user.session_manage import (
    SESSION_EXPIRE_SEC,
    _clear_sessions,
    _sessions_dict,
    create_session,
)
from webapp.session_auth import (
    PAGE_URL_PREFIX_LIST,
    PRIVATE_URL_PREFIX_LIST,
    get_current_session,
    is_public,
)

pytestmark = pytest.mark.anyio


class MockClient:
    def __init__(self, host: str):
        self.host = host


class MockUrl:
    def __init__(self, path: str, query: str = ""):
        self.path = path
        self.query = query


class MockRequest:
    def __init__(self, host: str, path: str, session_id: str, query: str = ""):
        self.client = MockClient(host)
        self.url = MockUrl(path, query)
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


# Viewer URLはPrivateな画面prefixとして分類される
@pytest.mark.parametrize("path", ["/integrated-viewer/test", "/analysis-viewer/test"])
def test_viewer_urls_are_private_pages(path):
    assert any(path.startswith(prefix) for prefix in PRIVATE_URL_PREFIX_LIST)
    assert any(path.startswith(prefix) for prefix in PAGE_URL_PREFIX_LIST)
    assert is_public(path) is False


async def test_get_current_session_page_raises_root_relative_redirect():
    try:
        _clear_sessions()

        for path in ("/integrated-viewer/test", "/analysis-viewer/test"):
            with pytest.raises(HTTPException) as exc_info:
                await get_current_session(MockRequest("1.2.3.4", path, None))

            assert exc_info.value.status_code == 303
            assert exc_info.value.headers["Location"] == (
                f"/login?returnUrl={quote(path, safe='')}"
            )

    finally:
        _clear_sessions()


async def test_get_current_session_page_redirect_preserves_query_string():
    try:
        _clear_sessions()

        with pytest.raises(HTTPException) as exc_info:
            await get_current_session(
                MockRequest(
                    "1.2.3.4",
                    "/analysis-viewer/result",
                    None,
                    "tab=defects",
                )
            )

        assert exc_info.value.headers["Location"] == (
            "/login?returnUrl=%2Fanalysis-viewer%2Fresult%3Ftab%3Ddefects"
        )
    finally:
        _clear_sessions()


@pytest.mark.parametrize(
    "path", ["/integrated-viewer/test", "/analysis-viewer/test"]
)
async def test_get_current_session_authenticated_viewer(path):
    try:
        _clear_sessions()
        user_id = "01234567890123456789012345"
        session_id = create_session(user_id)
        request = MockRequest("1.2.3.4", path, session_id)

        session = await get_current_session(request)

        assert session.session_id == session_id
        assert session.user_id == user_id

    finally:
        _clear_sessions()
