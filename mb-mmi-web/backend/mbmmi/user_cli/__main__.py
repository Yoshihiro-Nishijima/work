"""ユーザ管理CLI"""

import sys
from enum import IntEnum

import click
from click import Context

from mbmmi.user.user_manage import (
    LOGIN_RESTRICTION,
    PASSWORD_RESTRICTION,
    create_user,
    list_users,
    remove_user,
    update_user_password,
    validate_login_id,
    validate_password,
)


class CommandStatus(IntEnum):
    """コマンド実行結果Enum"""

    SUCCESS = 0
    """成功"""
    OTHER_ERROR = 1
    """その他のエラー"""
    DB_NOT_FOUND = 2
    """DBファイルが存在しない"""
    LOGIN_ID_DUPULICATE = 3
    """ログインID重複"""
    INCORRECT_PASSWORD = 4
    """パスワード不一致"""


@click.group()
def user_cli():
    """ユーザ管理CLI"""


@user_cli.command(help="add user")
@click.option(
    "--login_id", "-i", prompt=True, callback=validate_login_id, help=LOGIN_RESTRICTION
)
@click.option(
    "--password",
    "-p",
    prompt=True,
    hide_input=True,
    confirmation_prompt=True,
    callback=validate_password,
    help=PASSWORD_RESTRICTION,
)
def add(login_id: str, password: str):
    """ユーザ追加コマンド

    Args:
        login_id (str): ログインID
        password (str): パスワード
    Returns:
        int: 成功時は0、失敗時は1(追加操作失敗)、3(login_id重複)
    """
    code = _add(login_id, password)
    if code != CommandStatus.SUCCESS:
        sys.exit(code.value)
    return


def _add(login_id: str, password: str) -> CommandStatus:
    """ユーザ追加(内部) Args, Returnsはadd()と同じ"""
    try:
        user_id = create_user(login_id, password)
        if user_id is None:
            print(f"user already exists. [{login_id}]")
            print("add user fail.")
            return CommandStatus.LOGIN_ID_DUPULICATE
        print(f"add user: [loginId:{login_id}] [userId:{user_id}]")

    except Exception as e:
        print(f"{type(e)}: {e!s}")
        print("add user fail.")
        return CommandStatus.OTHER_ERROR

    return CommandStatus.SUCCESS


def exit_if_false(ctx: Context, _, value: bool):
    """コマンド実行キャンセル

    Args:
        ctx (Context): コマンドコンテキスト
        _ (_type_): (未使用)
        value (bool): 実行可否
    """
    if not value:
        ctx.exit()


@user_cli.command(help="delete user")
@click.option("--login_id", "-i", prompt=True)
@click.option(
    "--force",
    "-f",
    is_flag=True,
    callback=exit_if_false,
    expose_value=False,
    prompt="Are you sure you want delete user ?",
)
def delete(login_id: str):
    """ユーザ削除コマンド

    Args:
        login_id (str): ログインID
    Returns:
        int: 成功時は0、失敗時は1(削除操作失敗)、もしくは2(DBなし)
    """
    code = _delete(login_id)
    if code != CommandStatus.SUCCESS:
        sys.exit(code.value)
    return


def _delete(login_id: str) -> CommandStatus:
    """ユーザ削除(内部) Args, Returnsはdelete()と同じ"""
    try:
        remove_user(login_id)
        print(f"delete user: [{login_id}]")

    except FileNotFoundError as e:
        print(f"file not found: {e.filename!s}")
        print(f"delete user fail. [{login_id}]")
        return CommandStatus.DB_NOT_FOUND
    except Exception as e:
        print(f"{type(e)}: {e!s}")
        print(f"delete user fail. [{login_id}]")
        return CommandStatus.OTHER_ERROR

    return CommandStatus.SUCCESS


@user_cli.command(help="update password")
@click.option("--login_id", "-i", prompt=True)
@click.option("--password", "-p", prompt=True, hide_input=True)
@click.option(
    "--new_password",
    "-n",
    prompt=True,
    hide_input=True,
    confirmation_prompt=True,
    callback=validate_password,
    help=PASSWORD_RESTRICTION,
)
def update_password(login_id: str, password: str, new_password: str):
    """パスワード更新コマンド

    Args:
        login_id (str): ログインID
        password (str): 現パスワード
        new_password (str): 新パスワード
    Returns:
        int: 成功時は0、失敗時は1(更新操作失敗)、2(DBなし)、3(パスワード不一致)
    """
    code = _update_password(login_id, password, new_password)
    if code != CommandStatus.SUCCESS:
        sys.exit(code.value)
    return


def _update_password(login_id: str, password: str, new_password: str) -> CommandStatus:
    """パスワード更新(内部) Args, Returnsはpassword()と同じ"""
    try:
        if not update_user_password(login_id, password, new_password):
            print(f"user not exists or password is incorrect. [{login_id}]")
            print(f"update password fail. [{login_id}]")
            return CommandStatus.INCORRECT_PASSWORD
        print(f"update password. [{login_id}]")

    except FileNotFoundError as e:
        print(f"file not found: {e.filename!s}")
        print(f"update password fail. [{login_id}]")
        return CommandStatus.DB_NOT_FOUND
    except Exception as e:
        print(f"{type(e)}: {e!s}")
        print(f"update password fail. [{login_id}]")
        return CommandStatus.OTHER_ERROR

    return CommandStatus.SUCCESS


@user_cli.command(help="list user")
def list():
    """ユーザ表示コマンド

    Returns:
        int: 成功時は0、失敗時は1(取得操作失敗)、2(DBなし)
    """
    code = _list()
    if code != CommandStatus.SUCCESS:
        sys.exit(code.value)
    return


def _list() -> CommandStatus:
    """ユーザ表示(内部) Args, Returnsはlist()と同じ"""
    try:
        users = list_users()

        if len(users) == 0:
            print("no users found.")
            return CommandStatus.SUCCESS

        print("user_id\tlogin_id\tstatus\tstart_at\tend_at\tcreate_at")
        for user in users:
            print(f"{user!s}")

    except FileNotFoundError as e:
        print(f"file not found: {e.filename!s}")
        return CommandStatus.DB_NOT_FOUND
    except Exception as e:
        print(f"{type(e)}: {e!s}")
        return CommandStatus.OTHER_ERROR

    return CommandStatus.SUCCESS


if __name__ == "__main__":
    user_cli()
