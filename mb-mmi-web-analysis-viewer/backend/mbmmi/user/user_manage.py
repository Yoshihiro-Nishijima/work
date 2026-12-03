"""ユーザ管理"""

import errno
import os
import pathlib
import re
import time

import click
from passlib.hash import argon2
from sqlalchemy import Connection, delete, insert, select, update
from sqlalchemy.orm import Session

from mbmmi.db import create_engine_readonly, create_engine_readwrite
from mbmmi.env import get_settings, init_settings

from .table import Base, Status, User

ARGON2_TYPE = "argon2id"
ARGON2_VERSION = 19

# Argon2 パラメータ
# 下記 RFC9106 4.Parameter Choice の推奨パターンから
# https://tex2e.github.io/rfc-translater/html/rfc9106.html#4--Parameter-Choice
ARGON2_TIME_COST = 1
ARGON2_MEM_COST = 2097152  # 2**21 = 2[GiB]
ARGON2_PARALLELISM = 4
# 省メモリ版
# ARGON2_TIME_COST = 3
# ARGON2_MEM_COST = 65536  # 2**16 = 64[MiB]
# ARGON2_PARALLELISM = 4


# Crockford's Base32用 文字列マップ
BASE32_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"


def _encode_base32(number: int, length: int) -> str:
    """Crockford's Base32文字列にエンコード(ULID生成用)

    Args:
        number (int): エンコード対象値
        length (int): エンコード文字数

    Returns:
        str: エンコード結果
    """

    encoded = ""
    while number > 0:
        number, remainder = divmod(number, 32)
        encoded = BASE32_ALPHABET[remainder] + encoded
    return encoded.rjust(length, BASE32_ALPHABET[0])


def _generate_ulid() -> str:
    """ULID生成
    https://github.com/ulid/spec

    Returns:
        str: ULID
    """
    # UNIX EPOCH ミリ秒(48bit)を10文字のbase32エンコード文字列に変換
    timestamp = int(time.time() * 1000)
    timestamp_encoded = _encode_base32(timestamp, 10)

    # ランダムバイト10文字(80bit)を16文字のbase32エンコード文字列に変換
    random_int = int.from_bytes(os.urandom(10), "big")
    random_encoded = _encode_base32(random_int, 16)

    return timestamp_encoded + random_encoded


def _hash_algon2(plain_text: str) -> tuple[str, str]:
    """algon2によるハッシュ化

    Args:
        plain_text (str): 対象文字列

    Returns:
        Tuple[str, str]: algon2idハッシュ化文字列の salt, digest
    """
    # argon2ハッシュ化文字列
    #  $argon2X$v=V$m=M,t=T,p=P$salt$digest
    # から salt と digest を抽出
    hashed_params = (
        argon2.using(
            time_cost=ARGON2_TIME_COST,
            memory_cost=ARGON2_MEM_COST,
            parallelism=ARGON2_PARALLELISM,
        )
        .hash(plain_text)
        .split("$")
    )
    return hashed_params[4], hashed_params[5]


def create_user(login_id: str, password: str) -> str | None:
    """ユーザ作成
    ログインIDが重複していた場合は作成不可

    Args:
        login_id (str): ログインID
        password (str): パスワード

    Returns:
        str | None: ユーザID. 作成失敗時はNone
    """
    with _get_db_engine(create_if_not_exists=True).connect() as conn:
        if (
            conn.execute(
                select(User.user_id).where(User.login_id == login_id)
            ).one_or_none()
            is not None
        ):
            return None
        salt, digest = _hash_algon2(password)
        user_id = _generate_ulid()

        conn.execute(
            insert(User).values(
                userId=user_id,
                loginId=login_id,
                digest=digest,
                salt=salt,
            )
        )
        conn.commit()
    return user_id


def remove_user(login_id: str) -> None:
    """ユーザ削除

    Args:
        login_id (str): ログインID
    """
    with _get_db_engine().connect() as conn:
        conn.execute(delete(User).where(User.login_id == login_id))
        conn.commit()
    return


def authenticate_user(login_id: str, password: str) -> User | None:
    """ユーザ認証

    Args:
        login_id (str): ログインID
        password (str): パスワード

    Returns:
        User | None: 認証ユーザ. 認証失敗時はNone
    """
    with _get_db_engine().connect() as conn:
        return _authenticate_user(conn, login_id, password)


def _authenticate_user(conn: Connection, login_id: str, password: str) -> User | None:
    """ユーザ認証(内部用)

    Args:
        conn (Connection): DB接続
        login_id (str): ログインID
        password (str): パスワード

    Returns:
        User | None: 認証ユーザ. 認証失敗時はNone
    """
    user = conn.execute(
        select(User).where(User.login_id == login_id, User.status == Status.ENABLE)
    ).one_or_none()
    if user is not None and _verify_password(password, user):
        return user

    return None


def update_user_password(login_id: str, password: str, new_password) -> bool:
    """パスワード更新

    Args:
        login_id (str): ログインID
        password (str): 現行パスワード
        new_password (_type_): 新パスワード

    Returns:
        bool: 更新成否
    """
    with _get_db_engine().connect() as conn:
        user = _authenticate_user(conn, login_id, password)
        if user is None:
            return False
        salt, digest = _hash_algon2(new_password)
        conn.execute(
            update(User)
            .values(
                digest=digest,
                salt=salt,
            )
            .where(
                User.user_id == user.userId,
            )
        )
        conn.commit()

    return True


def _verify_password(plain_password: str, user: User) -> bool:
    """パスワード検証

    Args:
        plain_password (str): パスワード
        user (User): ユーザ

    Returns:
        bool: 検証成否
    """
    hash = "$".join(
        [
            "",
            ARGON2_TYPE,
            f"v={ARGON2_VERSION}",
            f"m={ARGON2_MEM_COST},t={ARGON2_TIME_COST},p={ARGON2_PARALLELISM}",
            user.salt,
            user.digest,
        ]
    )
    return argon2.verify(plain_password, hash)


def list_users() -> list[User]:
    """ユーザ一覧取得

    Returns:
        list[User]: ユーザ一覧
    """
    users = []

    engine = _get_db_engine(read_only=True)
    session = Session(engine)
    users = session.query(User).order_by(User.login_id).all()

    return users


def _get_db_engine(read_only=False, create_if_not_exists=False) -> Connection:
    """データベースエンジン取得(内部用)

    Args:
        read_only: Trueならば、読み込み専用
        create_if_not_exists: True時、DBファイルがなければ作成する。

    Returns:
        Connection: DB接続
    """
    init_settings()
    settings = get_settings()

    # DBエンジン作成
    if read_only:
        db = create_engine_readonly(settings.user_db)
    else:
        db = create_engine_readwrite(settings.user_db)

    # DBファイルがなければ
    if not pathlib.Path(settings.user_db).exists():
        if create_if_not_exists:
            Base.metadata.create_all(bind=db)
        else:
            raise FileNotFoundError(
                errno.ENOENT, os.strerror(errno.ENOENT), settings.user_db
            )

    return db


def get(user_id: str) -> User:
    """ユーザ取得

    Args:
        user_id: ユーザID

    Returns:
        User: 取得ユーザ or None

    """
    engine = _get_db_engine(read_only=True)
    with Session(engine) as session:
        return session.query(User).filter(User.user_id == user_id).one_or_none()


LOGIN_RESTRICTION = (
    "Allowed characters are A-Z, a-z, 0-9, -(hyphen), _(underscore). "
    "Allowed length is 4-16."
)


class InvalidLoginIdError(click.BadParameter):
    """不正なログインID"""

    def __init__(self):
        super().__init__("Invalid login_id.")


def validate_login_id(_, __, value) -> bool:
    """ログインID検証関数
    Args:
        ctx:
        param:
        value: ログインID

    Returns:
        ログインID
    """
    pattern = r"[\w-]{4,16}"
    match = re.fullmatch(pattern, value, flags=re.ASCII)
    if match is None:
        print(f"Invalid login_id. {LOGIN_RESTRICTION}\n")
        raise InvalidLoginIdError
    return value


PASSWORD_RESTRICTION = (
    "Allowed characters are all half-width characters (including space). "
    "Allowed length is 10-256."
)


class InvalidPasswordError(click.BadParameter):
    """不正なパスワード"""

    def __init__(self):
        super().__init__("Invalid password.")


def validate_password(_, __, value) -> bool:
    """パスワード検証関数
    Args:
        ctx:
        param:
        value: パスワード

    Returns:
        パスワード
    """
    pattern = r"[\w\-!\"#$%&'\(\)*+,./:;<=>?@\[\\\]^`{|}~ ]{10,256}"
    match = re.fullmatch(pattern, value, flags=re.ASCII)

    if match is None:
        print(f"Invalid password. {PASSWORD_RESTRICTION}\n")
        raise InvalidPasswordError
    return value
