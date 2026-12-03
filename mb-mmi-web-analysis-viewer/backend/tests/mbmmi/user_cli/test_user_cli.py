from unittest.mock import Mock

from mbmmi.user_cli.__main__ import (
    CommandStatus,
    _add,
    _delete,
    _list,
    _update_password,
)


# add 正常
def test_add_user(capsys, monkeypatch):
    login_id = "test0"
    password = "AbCdEfG4"
    user_id = "01J3CCQA5TJAWPSJCTDSX51NAN"

    # create_userをモック
    def mock_create_user(login_id, password):
        return user_id

    monkeypatch.setattr("mbmmi.user_cli.__main__.create_user", mock_create_user)

    code = _add(login_id, password)
    output = capsys.readouterr()
    assert code == CommandStatus.SUCCESS
    assert output.out == f"add user: [loginId:{login_id}] [userId:{user_id}]\n"


# add ログインID重複
def test_add_user_duplication(capsys, monkeypatch):
    login_id = "test1"
    password = "AbCdEfG4"

    # create_userがNoneを返す(重複)
    def mock_create_user(login_id, password):
        return None

    monkeypatch.setattr("mbmmi.user_cli.__main__.create_user", mock_create_user)

    code = _add(login_id, password)
    output = capsys.readouterr()
    assert code == CommandStatus.LOGIN_ID_DUPULICATE
    assert output.out == f"user already exists. [{login_id}]\nadd user fail.\n"


# add DB不良
def test_add_user_bad_db(capsys, monkeypatch):
    login_id = "test1"
    password = "AbCdEfG4"

    # create_userが例外を発生
    def mock_create_user(login_id, password):
        raise Exception  # noqa: TRY002

    monkeypatch.setattr("mbmmi.user_cli.__main__.create_user", mock_create_user)

    code = _add(login_id, password)
    assert code == CommandStatus.OTHER_ERROR


# delete 正常
def test_delete_user(capsys, monkeypatch):
    login_id = "test1"

    # remove_userをモック
    def mock_remove_user(login_id):
        pass

    monkeypatch.setattr("mbmmi.user_cli.__main__.remove_user", mock_remove_user)

    code = _delete(login_id)
    output = capsys.readouterr()
    assert code == CommandStatus.SUCCESS
    assert output.out == f"delete user: [{login_id}]\n"


# delete DBなし
def test_delete_user_no_db(capsys, monkeypatch):
    login_id = "test1"
    db_path = "/path/to/user.db"

    # remove_userがFileNotFoundErrorを発生
    def mock_remove_user(login_id):
        error = FileNotFoundError()
        error.filename = db_path
        raise error

    monkeypatch.setattr("mbmmi.user_cli.__main__.remove_user", mock_remove_user)

    code = _delete(login_id)
    output = capsys.readouterr()
    assert code == CommandStatus.DB_NOT_FOUND
    assert output.out == f"file not found: {db_path}\ndelete user fail. [{login_id}]\n"


# delete DB不良
def test_delete_user_bad_db(capsys, monkeypatch):
    login_id = "test1"

    # remove_userが例外を発生
    def mock_remove_user(login_id):
        raise Exception  # noqa: TRY002

    monkeypatch.setattr("mbmmi.user_cli.__main__.remove_user", mock_remove_user)

    code = _delete(login_id)
    assert code == CommandStatus.OTHER_ERROR


# update_password 正常
def test_update_password(capsys, monkeypatch):
    login_id = "test1"
    password = "1111"
    new_password = "Abc123"

    # update_user_passwordをモック
    def mock_update_user_password(login_id, password, new_password):
        return True

    monkeypatch.setattr(
        "mbmmi.user_cli.__main__.update_user_password", mock_update_user_password
    )

    code = _update_password(login_id, password, new_password)
    output = capsys.readouterr()
    assert code == CommandStatus.SUCCESS
    assert output.out == f"update password. [{login_id}]\n"


# update_password 存在しないログインID
def test_update_password_user_not_exists(capsys, monkeypatch):
    login_id = "test0"
    password = "1111"
    new_password = "Abc123"

    # update_user_passwordがFalseを返す
    def mock_update_user_password(login_id, password, new_password):
        return False

    monkeypatch.setattr(
        "mbmmi.user_cli.__main__.update_user_password", mock_update_user_password
    )

    code = _update_password(login_id, password, new_password)
    output = capsys.readouterr()
    assert code == CommandStatus.INCORRECT_PASSWORD
    assert (
        output.out == f"user not exists or password is incorrect. [{login_id}]\n"
        f"update password fail. [{login_id}]\n"
    )


# update_password パスワードが不一致
def test_update_password_incorrect_password(capsys, monkeypatch):
    login_id = "test1"
    incorrect_password = "111"
    new_password = "Abc123"

    # update_user_passwordがFalseを返す
    def mock_update_user_password(login_id, password, new_password):
        return False

    monkeypatch.setattr(
        "mbmmi.user_cli.__main__.update_user_password", mock_update_user_password
    )

    code = _update_password(login_id, incorrect_password, new_password)
    output = capsys.readouterr()
    assert code == CommandStatus.INCORRECT_PASSWORD
    assert (
        output.out == f"user not exists or password is incorrect. [{login_id}]\n"
        f"update password fail. [{login_id}]\n"
    )


# update_password DBなし
def test_update_password_no_db(capsys, monkeypatch):
    login_id = "test1"
    password = "1111"
    new_password = "Abc123"
    db_path = "/path/to/user.db"

    # update_user_passwordがFileNotFoundErrorを発生
    def mock_update_user_password(login_id, password, new_password):
        error = FileNotFoundError()
        error.filename = db_path
        raise error

    monkeypatch.setattr(
        "mbmmi.user_cli.__main__.update_user_password", mock_update_user_password
    )

    code = _update_password(login_id, password, new_password)
    output = capsys.readouterr()
    assert code == CommandStatus.DB_NOT_FOUND
    assert (
        output.out == f"file not found: {db_path}\nupdate password fail. [{login_id}]\n"
    )


# update_password DB不良
def test_update_password_bad_db(capsys, monkeypatch):
    login_id = "test1"
    password = "1111"
    new_password = "Abc123"

    # update_user_passwordが例外を発生
    def mock_update_user_password(login_id, password, new_password):
        raise Exception  # noqa: TRY002

    monkeypatch.setattr(
        "mbmmi.user_cli.__main__.update_user_password", mock_update_user_password
    )

    code = _update_password(login_id, password, new_password)
    assert code == CommandStatus.OTHER_ERROR


# list 3件取得
def test_list_users(capsys, monkeypatch):
    # list_usersをモック
    def mock_list_users():
        user1 = Mock()
        user1.__str__ = Mock(
            return_value="01J3CCQA5TJAWPSJCTDSX51NAN\ttest1\tENABLE\t"
            "1-01-01 00:00:00\t9999-12-31 23:59:59\t2024-07-22 13:55:30"
        )
        user2 = Mock()
        user2.__str__ = Mock(
            return_value="01J3CCQTDYYB1W3TCKZ8ZMKYZY\ttest2\tDISABLE\t"
            "1-01-01 00:00:00\t9999-12-31 23:59:59\t2024-07-22 13:55:51"
        )
        user3 = Mock()
        user3.__str__ = Mock(
            return_value="01J3CCR5JZAKN4B7XKFWWNJYPJ\ttest3\tENABLE\t"
            "1-01-01 00:00:00\t9999-12-31 23:59:59\t2024-07-22 13:56:02"
        )
        return [user1, user2, user3]

    monkeypatch.setattr("mbmmi.user_cli.__main__.list_users", mock_list_users)

    code = _list()
    output = capsys.readouterr()
    assert code == CommandStatus.SUCCESS
    assert output.out == (
        "user_id\tlogin_id\tstatus\t"
        "start_at\tend_at\tcreate_at\n"
        "01J3CCQA5TJAWPSJCTDSX51NAN\ttest1\tENABLE\t"
        "1-01-01 00:00:00\t9999-12-31 23:59:59\t2024-07-22 13:55:30\n"
        "01J3CCQTDYYB1W3TCKZ8ZMKYZY\ttest2\tDISABLE\t"
        "1-01-01 00:00:00\t9999-12-31 23:59:59\t2024-07-22 13:55:51\n"
        "01J3CCR5JZAKN4B7XKFWWNJYPJ\ttest3\tENABLE\t"
        "1-01-01 00:00:00\t9999-12-31 23:59:59\t2024-07-22 13:56:02\n"
    )


# list 0件取得
def test_list_users_no_records(capsys, monkeypatch):
    # list_usersが空リストを返す
    def mock_list_users():
        return []

    monkeypatch.setattr("mbmmi.user_cli.__main__.list_users", mock_list_users)

    code = _list()
    output = capsys.readouterr()
    assert code == CommandStatus.SUCCESS
    assert output.out == "no users found.\n"


# list DBなし
def test_list_users_no_db(capsys, monkeypatch):
    db_path = "/path/to/user.db"

    # list_usersがFileNotFoundErrorを発生
    def mock_list_users():
        error = FileNotFoundError()
        error.filename = db_path
        raise error

    monkeypatch.setattr("mbmmi.user_cli.__main__.list_users", mock_list_users)

    code = _list()
    output = capsys.readouterr()
    assert code == CommandStatus.DB_NOT_FOUND
    assert output.out == f"file not found: {db_path}\n"


# list DB不良
def test_list_users_bad_db(capsys, monkeypatch):
    # list_usersが例外を発生
    def mock_list_users():
        raise Exception  # noqa: TRY002

    monkeypatch.setattr("mbmmi.user_cli.__main__.list_users", mock_list_users)

    code = _list()
    assert code == CommandStatus.OTHER_ERROR
