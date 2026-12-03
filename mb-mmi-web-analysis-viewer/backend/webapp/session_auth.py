from urllib.parse import urlencode

from fastapi import HTTPException
from mbmmi.user.session_manage import (
    Session,
    extend_session,
    get_valid_session,
)
from starlette import status
from starlette.requests import Request
from starlette.types import ASGIApp, Receive, Scope, Send

from webapp.dependencies import SettingsDep

# PrivateなURL Prefix(認証要)
PRIVATE_URL_PREFIX_LIST = [
    "/api",
    "/adc",
    "/capture-rate-calculator",
    "/jobs",
    "/integrated-viewer",
    "/analysis-viewer",
    "/models",
    "/progress-monitor",
    "/results",
    "/segmentation",
    "/SFovView",
    "/test-run",
    "/tool-data",
    "/ai-training",
    "/adc-annotation",
]
# PublicなAPIURL Prefix(認証不要)
PUBLIC_API_URL_PREFIX_LIST = [
    # ログイン
    "/api/auth/login",
    # ログアウト
    "/api/auth/logout",
]
# 各画面のルートURL(ログイン画面にリダイレクトする)
PAGE_URL_PREFIX_LIST = [
    "/capture-rate-calculator",
    "/integrated-viewer",
    "/analysis-viewer",
    "/progress-monitor",
    "/results",
    "/segmentation",
    "/SFovView",
    "/test-run",
    "/ai-training",
    "/adc-annotation",
]


def is_public(url: str) -> bool:
    """指定URLがPublicか否か(認証要否)を返す
     デフォルトは Public
     本来は Privateにするべきだが、publicとしたいフロントエンド用ファイルパスが
     不定となるため、Public にしている

    Args:
        url(str): URLパス文字列

    Returns:
        bool: Publicか否か
    """
    # Public 判定
    if any(url.startswith(s) for s in PUBLIC_API_URL_PREFIX_LIST):
        return True
    # Private 判定
    if any(url.startswith(s) for s in PRIVATE_URL_PREFIX_LIST):
        return False
    return True


async def get_current_session(request: Request) -> Session | None:
    """現在のセッションを取得する

    Args:
        request(Request): リクエスト

    Returns:
        Session | None: 現在のセッション、認証が不要の場合はNone
    """
    settings = SettingsDep()

    # 指定のクライアントからのアクセスは認証不要
    for ip in settings.no_auth_clients:
        if request.client.host == ip:
            return None

    # 指定URLは認証不要
    if is_public(request.url.path):
        return None

    # セッションチェック
    session_id = request.cookies.get("session_id")
    session = get_valid_session(session_id)

    if session is None:
        # 各画面のURLはログイン画面にリダイレクト
        if any(request.url.path.startswith(s) for s in PAGE_URL_PREFIX_LIST):
            return_url = request.url.path
            if request.url.query:
                return_url = f"{return_url}?{request.url.query}"
            raise HTTPException(
                status_code=status.HTTP_303_SEE_OTHER,
                headers={"Location": f"/login?{urlencode({'returnUrl': return_url})}"},
            )

        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="The authentication could not verified. Please log in again.",
        )
    extend_session(session_id)

    return session


class SessionAuth:
    def __init__(self, app: ASGIApp):
        self._app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        await get_current_session(Request(scope, receive, send))
        await self._app(scope, receive, send)
