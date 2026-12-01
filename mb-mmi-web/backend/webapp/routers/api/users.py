"""ユーザAPI"""

# from typing import TypedDict

from fastapi import APIRouter, Cookie, HTTPException
from fastapi.responses import ORJSONResponse
from mbmmi.user import user_manage
from mbmmi.user.session_manage import get_valid_session
from pydantic import BaseModel, ConfigDict, Field
from starlette import status

from webapp.dependencies import TmpDirPathDep

router = APIRouter()


class LoginedUser(BaseModel):
    """フロントエンド用ユーザ情報"""

    login_id: str = Field(..., alias="loginId", description="ログインID")
    roles: list[str] = Field(..., description="roleリスト")

    # aliasを使用するために必要
    model_config = ConfigDict(populate_by_name=True)


@router.get(
    "/me",
    response_model=LoginedUser,
    responses={
        200: {"description": "リクエスト元ユーザ情報を返す"},
        401: {"description": "セッション不正"},
        404: {"description": "該当ユーザなし"},
    },
)
def get_logined_user(
    session_id: str | None = Cookie(
        default=None, description="リクエスト元のセッションID"
    ),
):
    """リクエスト元ユーザ取得

    **データソース**
        - `user.db/users`

    """
    if session_id is None:
        # API受付時点でsession_idはチェックしているので通常はここにこない
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unauthorized",
        )
    session = get_valid_session(session_id)
    if session is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Session",
        )
    user = user_manage.get(session.user_id)
    if user is None:
        # ログイン済みの時点でユーザが存在するはずなので通常はここに来ない
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User None. [{session.user_id}]",
        )
    return ORJSONResponse(
        LoginedUser(login_id=user.login_id, roles=["all"]).model_dump(by_alias=True)
    )


@router.get("/tmpdir", response_model=str)
def get_logined_user_tmpdir(tmpdir: TmpDirPathDep):
    """リクエスト元ユーザ作業ディレクトリパス取得(デバッグ用)"""
    if tmpdir is None:
        return ""
    return tmpdir
