"""認証API"""

from fastapi import APIRouter, Cookie, HTTPException, Response
from mbmmi.user.session_manage import create_session, get_valid_session, remove_session
from mbmmi.user.tmpdir_manage import mk_tmpdir, rm_tmpdir
from mbmmi.user.user_manage import authenticate_user
from pydantic import BaseModel, Field
from starlette import status

router = APIRouter()


class LoginUser(BaseModel):
    login_id: str = Field(..., description="ログインID")
    password: str = Field(..., description="パスワード")


class LoginResponse(BaseModel):
    message: str = Field(..., description="メッセージ")
    session_id: str = Field(..., description="生成したセッションID")


@router.post(
    "/login",
    response_model=LoginResponse,
    responses={
        200: {"description": "ログイン成功時のメッセージとセッションIDを返す"},
        401: {"description": "認証失敗(ログインIDまたはパスワードが無効)"},
    },
)
def login(res: Response, post_user: LoginUser):
    """ログイン

    **データソース**
        - `user.db/users`

    """
    user = authenticate_user(post_user.login_id, post_user.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid user",
        )
    session_id = create_session(user.userId)
    mk_tmpdir(session_id)
    res.set_cookie(key="session_id", value=session_id, httponly=True)
    return {"message": "ログインに成功しました。", "session_id": session_id}


class LogoutResponse(BaseModel):
    message: str = Field(..., description="メッセージ")


@router.post(
    "/logout",
    response_model=LogoutResponse,
)
def logout(
    res: Response,
    session_id: str | None = Cookie(
        default=None, description="ログアウト対象のセッションID"
    ),
):
    """ログアウト"""
    # 不正セッションIDでも特に何もしない
    if session_id is not None:
        session = get_valid_session(session_id)
        if session is not None:
            rm_tmpdir(session.session_id)
        remove_session(session_id)
    res.set_cookie(key="session_id", value="", httponly=True)
    return {"message": "ログアウトしました。"}
