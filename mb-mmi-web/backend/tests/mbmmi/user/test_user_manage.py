from datetime import datetime

import pytest
from sqlalchemy import create_engine, delete
from sqlalchemy.exc import OperationalError
from sqlalchemy.pool import StaticPool

from mbmmi.user.table import Base, Status, User
from mbmmi.user.user_manage import (
    InvalidLoginIdError,
    InvalidPasswordError,
    _verify_password,
    authenticate_user,
    create_user,
    get,
    list_users,
    remove_user,
    update_user_password,
    validate_login_id,
    validate_password,
)


def _insert_test_users(engine):
    """テストユーザデータを挿入する(テーブルは作成済み前提)"""
    from datetime import datetime

    from sqlalchemy import insert

    with engine.connect() as conn:
        conn.execute(
            insert(User).values(
                userId="01J3CCQA5TJAWPSJCTDSX51NAN",
                loginId="test1",
                digest="U+hkUSSBD4G1MVladHic8n4+HOuiULnI4GCk9iYY0sE",
                salt="rNW6dy5FCOEcIwSAUErJmQ",
                status=Status.ENABLE.value,
                startAt=datetime.min,
                endAt=datetime.max,
                createAt=datetime(2024, 7, 22, 13, 55, 30, 136026),
            )
        )
        conn.execute(
            insert(User).values(
                userId="01J3CCQTDYYB1W3TCKZ8ZMKYZY",
                loginId="test2",
                digest="gmMstVWg+BkI6Jaoum32HV1i2LRaHIez1Gil9eq0gwA",
                salt="z5mztnbunRMiBOD8H+Nciw",
                status=Status.DISABLE.value,
                startAt=datetime.min,
                endAt=datetime.max,
                createAt=datetime(2024, 7, 22, 13, 55, 51, 182717),
            )
        )
        conn.execute(
            insert(User).values(
                userId="01J3CCR5JZAKN4B7XKFWWNJYPJ",
                loginId="test3",
                digest="PbcXyDWvkrz9POcwimk2JscPw1mbz/QGmP/C+hO9ZZs",
                salt="y9n7H+PcGyOEUCoFwPi/lw",
                status=Status.ENABLE.value,
                startAt=datetime.min,
                endAt=datetime.max,
                createAt=datetime(2024, 7, 22, 13, 56, 2, 146498),
            )
        )
        conn.commit()


@pytest.fixture
def users_db_engine(monkeypatch):
    """ユーザ管理用のインメモリDBエンジンを提供するフィクスチャ"""
    # インメモリDBエンジンを作成
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    # テーブル作成
    Base.metadata.create_all(bind=engine)

    # _get_db_engineをモックしてインメモリエンジンを返す
    def mock_get_db_engine(read_only=False, create_if_not_exists=False):
        return engine

    monkeypatch.setattr("mbmmi.user.user_manage._get_db_engine", mock_get_db_engine)

    yield engine

    # テスト後のクリーンアップ
    with engine.connect() as conn:
        conn.execute(delete(User))
        conn.commit()


# create_user DBあり
def test_create_user(users_db_engine):
    _insert_test_users(users_db_engine)
    login_id = "test4"
    password = "444444"

    before_now = datetime.now().replace(microsecond=0)
    user_id = create_user(login_id, password)
    after_now = datetime.now().replace(microsecond=0)

    # DBからユーザ一覧を取得
    users = list_users()
    index = 3
    assert users[index].user_id == user_id
    assert users[index].login_id == login_id
    # digestとsaltは変化するため、パスワード検証関数で間接的にチェックする
    assert _verify_password(password, users[index])
    assert users[index].status == Status.ENABLE.value
    assert users[index].start_at == datetime.min
    assert users[index].end_at == datetime.max
    assert before_now <= users[index].create_at <= after_now


# create_user DBなし
def test_create_user_no_db(users_db_engine):
    login_id = "test4"
    password = "444444"

    before_now = datetime.now().replace(microsecond=0)
    user_id = create_user(login_id, password)
    after_now = datetime.now().replace(microsecond=0)

    # DBからユーザ一覧を取得
    users = list_users()
    assert len(users) == 1
    index = 0
    assert users[index].user_id == user_id
    assert users[index].login_id == login_id
    # digestとsaltは変化するため、パスワード検証関数で間接的にチェックする
    assert _verify_password(password, users[index])
    assert users[index].status == Status.ENABLE.value
    assert users[index].start_at == datetime.min
    assert users[index].end_at == datetime.max
    assert before_now <= users[index].create_at <= after_now


# create_user login_id重複
def test_create_user_duplication(users_db_engine):
    _insert_test_users(users_db_engine)
    login_id = "test1"
    password = "444444"

    user_id = create_user(login_id, password)
    assert user_id is None

    # ユーザ数が増えていないこと
    users = list_users()
    assert len(users) == 3


# create_user DB不良
def test_create_user_bad_db(monkeypatch):
    def mock_get_db_engine(read_only=False, create_if_not_exists=False):
        raise OperationalError("", None, None)

    monkeypatch.setattr("mbmmi.user.user_manage._get_db_engine", mock_get_db_engine)
    login_id = "test4"
    password = "444444"

    with pytest.raises(OperationalError):
        create_user(login_id, password)


# remove_user 削除できること
def test_remove_user(users_db_engine):
    _insert_test_users(users_db_engine)
    login_id = "test1"

    remove_user(login_id)

    # DBからユーザ一覧を取得
    users = list_users()
    assert len(users) == 2
    assert users[0].login_id == "test2"
    assert users[1].login_id == "test3"


# remove_user 存在しないユーザを削除してもエラーとならないこと
def test_remove_user_not_exists(users_db_engine):
    _insert_test_users(users_db_engine)
    login_id = "test4"

    remove_user(login_id)

    # DBからユーザ一覧を取得
    users = list_users()
    assert len(users) == 3
    assert users[0].login_id == "test1"
    assert users[1].login_id == "test2"
    assert users[2].login_id == "test3"


# remove_user DBなし
def test_remove_user_no_db(monkeypatch):
    def mock_get_db_engine(read_only=False, create_if_not_exists=False):
        raise FileNotFoundError

    monkeypatch.setattr("mbmmi.user.user_manage._get_db_engine", mock_get_db_engine)
    login_id = "test1"

    with pytest.raises(FileNotFoundError):
        remove_user(login_id)


# remove_user DB不良
def test_remove_user_bad_db(monkeypatch):
    def mock_get_db_engine(read_only=False, create_if_not_exists=False):
        raise OperationalError("", None, None)

    monkeypatch.setattr("mbmmi.user.user_manage._get_db_engine", mock_get_db_engine)
    login_id = "test1"

    with pytest.raises(OperationalError):
        remove_user(login_id)


# authenticate_user ログインID, パスワードが一致
def test_authenticate_user(users_db_engine):
    _insert_test_users(users_db_engine)
    login_id = "test1"
    password = "1111"

    user = authenticate_user(login_id, password)
    assert user.loginId == login_id


# authenticate_user 存在しないログインID
def test_authenticate_user_not_exists(users_db_engine):
    _insert_test_users(users_db_engine)
    login_id = "test4"
    password = "1111"

    user = authenticate_user(login_id, password)
    assert user is None


# authenticate_user パスワードが不一致
def test_authenticate_user_incorrect_password(users_db_engine):
    _insert_test_users(users_db_engine)
    login_id = "test1"
    password = "2222"

    user = authenticate_user(login_id, password)
    assert user is None


# authenticate_user 存在するが、無効なアカウント
def test_authenticate_user_disable_user(users_db_engine):
    _insert_test_users(users_db_engine)
    login_id = "test2"
    password = "2222"

    user = authenticate_user(login_id, password)
    assert user is None


# authenticate_user DBなし
def test_authenticate_user_no_db(monkeypatch):
    def mock_get_db_engine(read_only=False, create_if_not_exists=False):
        raise FileNotFoundError

    monkeypatch.setattr("mbmmi.user.user_manage._get_db_engine", mock_get_db_engine)
    login_id = "test1"
    password = "1111"

    with pytest.raises(FileNotFoundError):
        authenticate_user(login_id, password)


# authenticate_user DB不良
def test_authenticate_user_bad_db(monkeypatch):
    def mock_get_db_engine(read_only=False, create_if_not_exists=False):
        raise OperationalError("", None, None)

    monkeypatch.setattr("mbmmi.user.user_manage._get_db_engine", mock_get_db_engine)
    login_id = "test1"
    password = "1111"

    with pytest.raises(OperationalError):
        authenticate_user(login_id, password)


# update_user_password 成功
def test_update_user_password(users_db_engine):
    _insert_test_users(users_db_engine)
    login_id = "test1"
    password = "1111"
    new_password = "Abc123"

    success = update_user_password(login_id, password, new_password)
    assert success is True
    # パスワードが変更されていること
    user = authenticate_user(login_id, new_password)
    assert user.loginId == login_id


# update_user_password 存在しないログインID
def test_update_user_password_user_not_exists(users_db_engine):
    _insert_test_users(users_db_engine)
    login_id = "test4"
    password = "2222"
    new_password = "Abc123"

    success = update_user_password(login_id, password, new_password)
    assert success is False


# update_user_password パスワードが不一致
def test_update_user_password_incorrect_password(users_db_engine):
    _insert_test_users(users_db_engine)
    login_id = "test1"
    incorrect_password = "2222"
    correct_password = "1111"
    new_password = "Abc123"

    success = update_user_password(login_id, incorrect_password, new_password)
    assert success is False
    # パスワードが変更されていないこと
    user = authenticate_user(login_id, correct_password)
    assert user.loginId == login_id


# update_user_password DBなし
def test_update_user_password_no_db(monkeypatch):
    def mock_get_db_engine(read_only=False, create_if_not_exists=False):
        raise FileNotFoundError

    monkeypatch.setattr("mbmmi.user.user_manage._get_db_engine", mock_get_db_engine)
    login_id = "test1"
    password = "1111"
    new_password = "Abc123"

    with pytest.raises(FileNotFoundError):
        update_user_password(login_id, password, new_password)


# update_user_password DB不良
def test_update_user_password_bad_db(monkeypatch):
    def mock_get_db_engine(read_only=False, create_if_not_exists=False):
        raise OperationalError("", None, None)

    monkeypatch.setattr("mbmmi.user.user_manage._get_db_engine", mock_get_db_engine)
    login_id = "test1"
    password = "1111"
    new_password = "Abc123"

    with pytest.raises(OperationalError):
        update_user_password(login_id, password, new_password)


# list_users レコードあり
def test_list_users(users_db_engine):
    _insert_test_users(users_db_engine)

    users = list_users()

    # 全件取得できること
    assert len(users) == 3
    # login_idでソートされていること
    assert users[0].login_id == "test1"
    assert users[1].login_id == "test2"
    assert users[2].login_id == "test3"

    # test1
    assert users[0].user_id == "01J3CCQA5TJAWPSJCTDSX51NAN"
    assert users[0].login_id == "test1"
    assert users[0].digest == "U+hkUSSBD4G1MVladHic8n4+HOuiULnI4GCk9iYY0sE"
    assert users[0].salt == "rNW6dy5FCOEcIwSAUErJmQ"
    assert users[0].status == Status.ENABLE.value
    assert users[0].start_at == datetime.min
    assert users[0].end_at == datetime.max
    assert users[0].create_at == datetime(2024, 7, 22, 13, 55, 30, 136026)

    # test2
    assert users[1].user_id == "01J3CCQTDYYB1W3TCKZ8ZMKYZY"
    assert users[1].login_id == "test2"
    assert users[1].digest == "gmMstVWg+BkI6Jaoum32HV1i2LRaHIez1Gil9eq0gwA"
    assert users[1].salt == "z5mztnbunRMiBOD8H+Nciw"
    assert users[1].status == Status.DISABLE.value
    assert users[1].start_at == datetime.min
    assert users[1].end_at == datetime.max
    assert users[1].create_at == datetime(2024, 7, 22, 13, 55, 51, 182717)

    # test3
    assert users[2].user_id == "01J3CCR5JZAKN4B7XKFWWNJYPJ"
    assert users[2].login_id == "test3"
    assert users[2].digest == "PbcXyDWvkrz9POcwimk2JscPw1mbz/QGmP/C+hO9ZZs"
    assert users[2].salt == "y9n7H+PcGyOEUCoFwPi/lw"
    assert users[2].status == Status.ENABLE.value
    assert users[2].start_at == datetime.min
    assert users[2].end_at == datetime.max
    assert users[2].create_at == datetime(2024, 7, 22, 13, 56, 2, 146498)


# list_users レコードなし
def test_list_users_no_records(users_db_engine):
    _insert_test_users(users_db_engine)
    # レコード削除
    with users_db_engine.connect() as conn:
        conn.execute(delete(User))
        conn.commit()

    users = list_users()
    # 全件取得できること
    assert len(users) == 0


# list_users DBなし
def test_list_users_no_db(monkeypatch):
    def mock_get_db_engine(read_only=False, create_if_not_exists=False):
        raise FileNotFoundError

    monkeypatch.setattr("mbmmi.user.user_manage._get_db_engine", mock_get_db_engine)

    with pytest.raises(FileNotFoundError):
        list_users()


# list_users DB不良
def test_list_users_bad_db(monkeypatch):
    def mock_get_db_engine(read_only=False, create_if_not_exists=False):
        raise OperationalError("", None, None)

    monkeypatch.setattr("mbmmi.user.user_manage._get_db_engine", mock_get_db_engine)

    with pytest.raises(OperationalError):
        list_users()


# get ユーザあり
def test_get(users_db_engine):
    _insert_test_users(users_db_engine)

    user = get("01J3CCQA5TJAWPSJCTDSX51NAN")
    assert user.login_id == "test1"


# get ユーザなし
def test_get_no_user(users_db_engine):
    _insert_test_users(users_db_engine)

    user = get("hogehoge")
    assert user is None


# get DBなし
def test_get_no_db(monkeypatch):
    def mock_get_db_engine(read_only=False, create_if_not_exists=False):
        raise FileNotFoundError

    monkeypatch.setattr("mbmmi.user.user_manage._get_db_engine", mock_get_db_engine)

    with pytest.raises(FileNotFoundError):
        get("01J3CCQA5TJAWPSJCTDSX51NAN")


# get DB不良
def test_get_bad_db(monkeypatch):
    def mock_get_db_engine(read_only=False, create_if_not_exists=False):
        raise OperationalError("", None, None)

    monkeypatch.setattr("mbmmi.user.user_manage._get_db_engine", mock_get_db_engine)

    with pytest.raises(OperationalError):
        get("01J3CCQA5TJAWPSJCTDSX51NAN")


# validate_login_id
def test_validate_login_id(tmp_path, monkeypatch):
    # 文字数(4-16)
    with pytest.raises(InvalidLoginIdError):
        validate_login_id(None, None, "123")
    assert validate_login_id(None, None, "1234") == "1234"
    assert validate_login_id(None, None, "1234567890123456") == "1234567890123456"
    with pytest.raises(InvalidLoginIdError):
        validate_login_id(None, None, "12345678901234567")

    # 文字種
    assert validate_login_id(None, None, "1234567890") == "1234567890"
    assert validate_login_id(None, None, "abcdefghij") == "abcdefghij"
    assert validate_login_id(None, None, "klmnopqrst") == "klmnopqrst"
    assert validate_login_id(None, None, "uvwxyz_-") == "uvwxyz_-"
    assert validate_login_id(None, None, "ABCDEFGHIJ") == "ABCDEFGHIJ"
    assert validate_login_id(None, None, "ABCDEFGHIJ") == "ABCDEFGHIJ"
    assert validate_login_id(None, None, "KLMNOPQRST") == "KLMNOPQRST"
    assert validate_login_id(None, None, "UVWXYZ") == "UVWXYZ"

    bad_letters = r" !\"#$%&'()*+,./:;<=>?@[\\]^`{|}~" + "\r\n\t" + "　あ"
    for bad_letter in bad_letters:
        with pytest.raises(InvalidLoginIdError):
            validate_login_id(None, None, "aaa" + bad_letter)


# validate_password
def test_validate_password(tmp_path, monkeypatch):
    # 文字数(10-256)
    with pytest.raises(InvalidPasswordError):
        validate_password(None, None, "123456789")
    assert validate_password(None, None, "1234567890") == "1234567890"
    long_password = "1234567890" * 25 + "123456"
    assert validate_password(None, None, long_password) == long_password
    with pytest.raises(InvalidPasswordError):
        validate_password(None, None, long_password + "7")

    # 文字種
    assert validate_password(None, None, "1234567890") == "1234567890"
    assert validate_password(None, None, "abcdefghij") == "abcdefghij"
    assert validate_password(None, None, "klmnopqrst") == "klmnopqrst"
    assert validate_password(None, None, "uvwxyz_-90") == "uvwxyz_-90"
    assert validate_password(None, None, "ABCDEFGHIJ") == "ABCDEFGHIJ"
    assert validate_password(None, None, "ABCDEFGHIJ") == "ABCDEFGHIJ"
    assert validate_password(None, None, "KLMNOPQRST") == "KLMNOPQRST"
    assert validate_password(None, None, "UVWXYZ_-90") == "UVWXYZ_-90"
    assert (
        validate_password(None, None, r"!\"#$%&'()*+,./:;<=>?@[\\]^`{|}~ ")
        == r"!\"#$%&'()*+,./:;<=>?@[\\]^`{|}~ "
    )

    bad_letters = "\r\n\t" + "　あ"
    for bad_letter in bad_letters:
        with pytest.raises(InvalidPasswordError):
            validate_password(None, None, "123456789" + bad_letter)
