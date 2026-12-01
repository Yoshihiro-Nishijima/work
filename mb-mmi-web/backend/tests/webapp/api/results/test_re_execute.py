"""re_execute APIのテスト

re-executeエンドポイントのテストケース。
"""

import os
import pathlib
from datetime import datetime
from http import HTTPStatus
from pathlib import Path

import orjson
import pytest
from fastapi import FastAPI
from fastapi.responses import ORJSONResponse
from fastapi.testclient import TestClient
from mbmmi.env import Settings
from mbmmi.recipe.merge import RecipeMergeError
from mbmmi.result import ResultPath
from pydantic import ValidationError
from pydantic_core import InitErrorDetails
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from webapp.dependencies import (
    aget_settings,
    get_tool_data_name_from_result_name,
)
from webapp.main import app
from webapp.routers import api

pytestmark = pytest.mark.anyio

# テスト用グローバル変数
make_datetime_dir_args = []
should_raise_make_datetime_dir = False
make_datetime_dir_result_path = None
make_mode_dirs_args = []
merge_args = []
should_raise_merge = False
re_execute_args = []
should_raise_re_execute = False
should_raise_validationerror = False
re_execute_returncode = 0

# テスト用のupdaterデータ
updater = {
    "common": {
        "design": {
            "designLayer": [
                {
                    "layerID": 10,
                    "type": "Target",
                    "tone": "Clear",
                    "process": "Normal",
                    "layers": [
                        {
                            "layerNo": 1,
                            "dataType": 1,
                            "filterDilationX": 0,
                            "filterDilationY": 0,
                        }
                    ],
                }
            ]
        }
    },
    "modes": [
        {
            "no": 1,
            "mode": {
                "comment": "new_comment",
            },
        }
    ],
}

# ValidationError用のエラーデータ
errors = [
    InitErrorDetails(
        type="value_error",
        loc=("upload", 0),
        input={},
        ctx={"error": "invalid Server"},
    )
]
validation_error = ValidationError.from_exception_data("upload", errors)


def make_datetime_dir_mock(
    parent: Path, base_date: datetime, format: str = "%Y%m%d%H%M%S"
):
    """make_datetime_directoryのモック"""
    global make_datetime_dir_args, should_raise_make_datetime_dir
    global make_datetime_dir_result_path
    if should_raise_make_datetime_dir:
        raise FileExistsError
    make_datetime_dir_args = [parent, base_date, format]
    # グローバル変数で設定されたパスを返す
    result_path = (
        str(make_datetime_dir_result_path)
        if make_datetime_dir_result_path
        else "/path/to/20000102_030405_new_result"
    )
    return (None, result_path)


async def make_mode_dirs_mock(
    original_result_path: ResultPath, new_result_path: ResultPath
):
    """make_mode_dirsのモック"""
    global make_mode_dirs_args
    make_mode_dirs_args = [original_result_path, new_result_path]


async def merge_mock(
    src: str,
    dest: str,
    settings: Settings,
    update_str: str,
    model_lists: dict,
    *,
    is_design_imported,
):
    """mergeのモック"""
    global merge_args, should_raise_merge, should_raise_validationerror
    if should_raise_merge:
        raise RecipeMergeError(1)
    if should_raise_validationerror:
        raise validation_error
    merge_args = [src, dest, settings, update_str, model_lists]


class CompletedProcessMock:
    """CompletedProcessのモック"""

    called = False

    def __init__(self, returncode=0):
        self.returncode = returncode


async def re_execute_mock(
    tool_data: str, original_result_path: str, new_result_path: str, settings: Settings
):
    """re_executeのモック"""
    global re_execute_args, should_raise_re_execute, re_execute_returncode
    re_execute_args = [tool_data, original_result_path, new_result_path, settings]

    # re_execute_returncodeが設定されている場合はそれを使用
    if re_execute_returncode != 0:
        return CompletedProcessMock(returncode=re_execute_returncode)

    return CompletedProcessMock(returncode=(1 if should_raise_re_execute else 0))


@pytest.fixture
def use_re_execute_mock(monkeypatch):
    """re_execute関数のテスト用フィクスチャ

    このフィクスチャは、re_execute関数のテストに必要なモックとテスト用FastAPIアプリを提供します。

    主な機能:
    1. 外部依存関係のモック化:
       - make_datetime_directory: グローバル変数で指定されたパスを返す
       - make_mode_dirs: 引数をキャプチャ
       - merge: グローバルフラグでエラーを発生させることが可能
       - re_execute: グローバルフラグで失敗を模擬可能

    2. request.stateの設定:
       - 本番環境ではlifespanでrequest.stateに設定されるModelListを、
         テスト用middlewareで設定
       - d2db_model_list, d2d_model_list, adc_model_listをモックで注入

    3. テスト用FastAPIアプリの作成:
       - グローバルのappではなく、テスト専用の新しいFastAPIインスタンスを作成
       - これにより、各テストで独立した依存性オーバーライドが可能

    Returns:
        tuple[TestClient, FastAPI]: (テストクライアント, テスト用FastAPIアプリ)

    使用例:
        async def test_example(tmp_path, use_re_execute_mock):
            test_client, test_app = use_re_execute_mock

            # 依存性をオーバーライド
            test_app.dependency_overrides[get_settings] = lambda: Settings(...)

            # リクエスト実行
            response = test_client.post("/api/results/xxx/re-execute", json=data)
    """
    global \
        make_datetime_dir_args, \
        should_raise_make_datetime_dir, \
        make_datetime_dir_result_path, \
        make_mode_dirs_args, \
        merge_args, \
        should_raise_merge, \
        re_execute_args, \
        should_raise_re_execute, \
        should_raise_validationerror, \
        re_execute_returncode

    # グローバル変数の初期化
    make_datetime_dir_args = []
    should_raise_make_datetime_dir = False
    make_datetime_dir_result_path = None
    make_mode_dirs_args = []
    merge_args = []
    should_raise_merge = False
    re_execute_args = []
    should_raise_re_execute = False
    should_raise_validationerror = False
    re_execute_returncode = 0

    # ModelListをモック化: テスト用のモデル名リストを返す
    class MockModelList:
        def __init__(self, model_type):
            self.model_type = model_type

        def search(self):
            # テスト用のモデル名を返す(iterableである必要がある)
            return [
                f"model_{self.model_type}_001",
                f"model_{self.model_type}_002",
            ]

    # BaseMiddlewareでrequest.stateを設定
    # 本番環境では_lifespan関数でrequest.stateに設定されるが、
    # テスト環境ではlifespanを使用せずmiddlewareで設定
    class StateInjectionMiddleware(BaseHTTPMiddleware):
        """request.stateにModelListモックを注入するミドルウェア"""

        async def dispatch(self, request: Request, call_next):
            # 本番環境のlifespanと同じ構造でrequest.stateを設定
            request.state.d2db_model_list = MockModelList("d2db")
            request.state.d2d_model_list = MockModelList("d2d")
            request.state.adc_model_list = MockModelList("adc")
            return await call_next(request)

    # 新しいFastAPIアプリを作成
    # グローバルのappを使わない理由:
    # - 各テストで独立した依存性オーバーライドが必要
    # - 並列実行時の競合を避ける
    test_app = FastAPI(default_response_class=ORJSONResponse)
    test_app.add_middleware(StateInjectionMiddleware)
    test_app.include_router(api.router, prefix="/api")

    # 外部依存関係をモック化
    # ModelListは実際には使用されないが、念のためモック化
    monkeypatch.setattr("mbmmi.model.ModelList", lambda path: MockModelList("unknown"))
    monkeypatch.setattr(
        "mbmmi.util.utils.make_datetime_directory", make_datetime_dir_mock
    )
    monkeypatch.setattr("mbmmi.result.re_execute.make_mode_dirs", make_mode_dirs_mock)
    monkeypatch.setattr("mbmmi.recipe.merge.merge", merge_mock)
    monkeypatch.setattr("mbmmi.result.re_execute.re_execute", re_execute_mock)

    # 新しいTestClientを作成
    new_client = TestClient(test_app)

    # (TestClient, FastAPI)のタプルを返す
    yield (new_client, test_app)

    # TestClientのクローズ
    new_client.close()

    # テスト後のクリーンアップ: グローバル変数をリセット
    make_datetime_dir_args = []
    should_raise_make_datetime_dir = False
    make_datetime_dir_result_path = None
    make_mode_dirs_args = []
    merge_args = []
    should_raise_merge = False
    re_execute_args = []
    should_raise_re_execute = False
    should_raise_validationerror = False
    re_execute_returncode = 0


async def test_re_execute_success(tmp_path, use_re_execute_mock, monkeypatch):
    """re_execute 成功"""
    global make_datetime_dir_result_path

    # フィクスチャからclientとtest_appを取得
    test_client, test_app = use_re_execute_mock

    data_path = tmp_path / "data"
    result_path = data_path / "Result"
    original_result_name = "result_test"
    original_result_path = ResultPath(result_path / original_result_name)
    os.makedirs(os.fspath(original_result_path), exist_ok=True)

    # 新しい結果ディレクトリをtmp_path内に作成
    new_result_dir = result_path / "20000102_030405_new_result"
    make_datetime_dir_result_path = new_result_dir
    os.makedirs(new_result_dir, exist_ok=True)
    new_result_path = ResultPath(new_result_dir)

    tool_name = "tool_data_test"

    # shutil.rmtreeをモック化
    rmtree_called = []

    def rmtree_mock(path):
        rmtree_called.append(path)

    monkeypatch.setattr("shutil.rmtree", rmtree_mock)

    # test_appに依存性をオーバーライド
    test_app.dependency_overrides[get_tool_data_name_from_result_name] = (
        lambda: tool_name
    )
    test_app.dependency_overrides[aget_settings] = lambda: Settings(
        data_dir=pathlib.Path(data_path)
    )

    try:
        before_now = datetime.now()
        # use_re_execute_mockフィクスチャから返されたclientを使用
        response = test_client.post(
            f"/api/results/{original_result_name}/re-execute",
            json=updater,
        )

        assert response.status_code == HTTPStatus.OK

        assert make_datetime_dir_args[0] == result_path
        assert before_now <= make_datetime_dir_args[1] <= datetime.now()
        assert make_datetime_dir_args[2] == f"%Y%m%d_%H%M%S_{tool_name}"

        assert os.fspath(make_mode_dirs_args[0]) == os.fspath(original_result_path)
        assert os.fspath(make_mode_dirs_args[1]) == os.fspath(new_result_path)

        assert merge_args[0] == os.fspath(original_result_path)
        assert merge_args[1] == str(new_result_dir)
        assert isinstance(merge_args[2], Settings) is True
        assert orjson.loads(merge_args[3].decode()) == updater
        # model_listsの検証
        model_lists = merge_args[4]
        assert model_lists.adc == {"model_adc_001", "model_adc_002"}
        assert model_lists.d2d == {"model_d2d_001", "model_d2d_002"}
        assert model_lists.d2db == {"model_d2db_001", "model_d2db_002"}

        assert re_execute_args[0] == tool_name
        assert re_execute_args[1] == os.path.basename(original_result_path)
        assert re_execute_args[2] == os.path.basename(new_result_dir)
        assert isinstance(re_execute_args[3], Settings) is True

        # 成功時はrmtreeが呼ばれないことを確認
        assert rmtree_called == []

    finally:
        app.dependency_overrides = {}


async def test_re_execute_not_d2d_available(tmp_path, use_re_execute_mock):
    """re_execute 失敗(d2dAvailable=False)"""
    # フィクスチャからclientとtest_appを取得
    test_client, test_app = use_re_execute_mock

    data_path = tmp_path / "data"
    result_path = data_path / "Result"
    original_result_name = "result_test"
    original_result_path = ResultPath(result_path / original_result_name)
    os.makedirs(os.fspath(original_result_path), exist_ok=True)
    tool_name = "tool_data_test"

    test_app.dependency_overrides[get_tool_data_name_from_result_name] = (
        lambda: tool_name
    )
    test_app.dependency_overrides[aget_settings] = lambda: Settings(
        data_dir=pathlib.Path(data_path)
    )
    tool_data_path = data_path / "Tool" / tool_name / "record.json"
    os.makedirs(tool_data_path.parent, exist_ok=True)
    tool_data_path.write_text('{ "d2dAvailable": false }')
    invalid_updater = {
        "common": {
            "design": {
                "designLayer": [
                    {
                        "layerID": 10,
                        "type": "Target",
                        "tone": "Clear",
                        "process": "Normal",
                        "layers": [
                            {
                                "layerNo": 1,
                                "dataType": 1,
                                "filterDilationX": 0,
                                "filterDilationY": 0,
                            }
                        ],
                    }
                ]
            },
            "jobType": "D2D",
        },
        "modes": [
            {
                "no": 1,
                "mode": {
                    "comment": "new_comment",
                },
            }
        ],
    }

    try:
        # use_re_execute_mockフィクスチャから返されたclientを使用
        response = test_client.post(
            f"/api/results/{original_result_name}/re-execute", json=invalid_updater
        )
        assert response.status_code == HTTPStatus.BAD_REQUEST
        assert response.text == "No reference images"
    finally:
        test_app.dependency_overrides = {}


async def test_re_execute_mkdir_error(tmp_path, use_re_execute_mock, monkeypatch):
    """re_execute 失敗(ディレクトリ作成失敗)"""
    # フィクスチャからclientとtest_appを取得
    test_client, test_app = use_re_execute_mock

    data_path = tmp_path / "data"
    result_path = data_path / "Result"
    original_result_name = "result_test"
    original_result_path = ResultPath(result_path / original_result_name)
    os.makedirs(os.fspath(original_result_path), exist_ok=True)
    tool_name = "tool_data_test"

    # shutil.rmtreeをモック化(呼ばれないはずだが念のため)
    rmtree_called = []

    def rmtree_mock(path):
        rmtree_called.append(path)

    monkeypatch.setattr("shutil.rmtree", rmtree_mock)

    test_app.dependency_overrides[get_tool_data_name_from_result_name] = (
        lambda: tool_name
    )
    test_app.dependency_overrides[aget_settings] = lambda: Settings(
        data_dir=pathlib.Path(data_path)
    )

    global should_raise_make_datetime_dir
    should_raise_make_datetime_dir = True

    try:
        # use_re_execute_mockフィクスチャから返されたclientを使用
        response = test_client.post(
            f"/api/results/{original_result_name}/re-execute", json=updater
        )
        assert response.status_code == HTTPStatus.INTERNAL_SERVER_ERROR
        assert response.text == "Merging recipe failed"
        # ディレクトリ作成失敗時はrmtreeは呼ばれない
        assert len(rmtree_called) == 0
    finally:
        test_app.dependency_overrides = {}
        should_raise_make_datetime_dir = False


async def test_re_execute_merge_error(tmp_path, monkeypatch, use_re_execute_mock):
    """re_execute 失敗(マージ失敗)"""
    global make_datetime_dir_result_path, should_raise_merge

    # フィクスチャからclientとtest_appを取得
    test_client, test_app = use_re_execute_mock

    data_path = tmp_path / "data"
    result_path = data_path / "Result"
    original_result_name = "result_test"
    original_result_path = ResultPath(result_path / original_result_name)
    os.makedirs(os.fspath(original_result_path), exist_ok=True)

    # 新しい結果ディレクトリをtmp_path内に作成
    new_result_dir = result_path / "20000102_030405_new_result"
    make_datetime_dir_result_path = new_result_dir
    os.makedirs(new_result_dir, exist_ok=True)

    tool_name = "tool_data_test"

    test_app.dependency_overrides[get_tool_data_name_from_result_name] = (
        lambda: tool_name
    )
    test_app.dependency_overrides[aget_settings] = lambda: Settings(
        data_dir=pathlib.Path(data_path)
    )

    should_raise_merge = True

    rmtree_args = []

    def rmtree_mock(path):
        rmtree_args.append(path)

    monkeypatch.setattr("shutil.rmtree", rmtree_mock)

    try:
        # use_re_execute_mockフィクスチャから返されたclientを使用
        response = test_client.post(
            f"/api/results/{original_result_name}/re-execute", json=updater
        )
        assert response.status_code == HTTPStatus.INTERNAL_SERVER_ERROR
        assert response.text == "Merging recipe failed"
        assert str(new_result_dir) in rmtree_args
    finally:
        test_app.dependency_overrides = {}
        should_raise_merge = False


async def test_re_execute_validation_error(tmp_path, monkeypatch, use_re_execute_mock):
    """re_execute 失敗(バリデーションエラー)"""
    global make_datetime_dir_result_path, should_raise_validationerror

    # フィクスチャからclientとtest_appを取得
    test_client, test_app = use_re_execute_mock

    data_path = tmp_path / "data"
    result_path = data_path / "Result"
    original_result_name = "result_test"
    original_result_path = ResultPath(result_path / original_result_name)
    os.makedirs(os.fspath(original_result_path), exist_ok=True)

    # 新しい結果ディレクトリをtmp_path内に作成
    new_result_dir = result_path / "20000102_030405_new_result"
    make_datetime_dir_result_path = new_result_dir
    os.makedirs(new_result_dir, exist_ok=True)

    tool_name = "tool_data_test"

    test_app.dependency_overrides[get_tool_data_name_from_result_name] = (
        lambda: tool_name
    )
    test_app.dependency_overrides[aget_settings] = lambda: Settings(
        data_dir=pathlib.Path(data_path)
    )

    should_raise_validationerror = True

    rmtree_args = []

    def rmtree_mock(path):
        rmtree_args.append(path)

    monkeypatch.setattr("shutil.rmtree", rmtree_mock)

    try:
        # use_re_execute_mockフィクスチャから返されたclientを使用
        response = test_client.post(
            f"/api/results/{original_result_name}/re-execute", json=updater
        )
        assert response.status_code == HTTPStatus.UNPROCESSABLE_ENTITY
        json_response = response.json()
        assert json_response[0]["type"] == "value_error"
        assert json_response[0]["loc"] == ["upload", 0]
        assert str(new_result_dir) in rmtree_args
    finally:
        app.dependency_overrides = {}
        should_raise_validationerror = False


async def test_re_execute_rmtree_error(tmp_path, monkeypatch, use_re_execute_mock):
    """re_execute 失敗(マージ失敗, rmtree失敗)"""
    global make_datetime_dir_result_path, should_raise_merge

    # フィクスチャからclientとtest_appを取得
    test_client, test_app = use_re_execute_mock

    data_path = tmp_path / "data"
    result_path = data_path / "Result"
    original_result_name = "result_test"
    original_result_path = ResultPath(result_path / original_result_name)
    os.makedirs(os.fspath(original_result_path), exist_ok=True)

    # 新しい結果ディレクトリをtmp_path内に作成
    new_result_dir = result_path / "20000102_030405_new_result"
    make_datetime_dir_result_path = new_result_dir
    os.makedirs(new_result_dir, exist_ok=True)

    tool_name = "tool_data_test"

    test_app.dependency_overrides[get_tool_data_name_from_result_name] = (
        lambda: tool_name
    )
    test_app.dependency_overrides[aget_settings] = lambda: Settings(
        data_dir=pathlib.Path(data_path)
    )

    should_raise_merge = True

    def rmtree_mock(path):
        raise OSError

    monkeypatch.setattr("shutil.rmtree", rmtree_mock)

    try:
        # use_re_execute_mockフィクスチャから返されたclientを使用
        response = test_client.post(
            f"/api/results/{original_result_name}/re-execute", json=updater
        )
        # マージ失敗でエラーが返る(rmtree失敗はログに記録されるのみ)
        assert response.status_code == HTTPStatus.INTERNAL_SERVER_ERROR
        assert response.text == "Merging recipe failed"
    finally:
        test_app.dependency_overrides = {}
        should_raise_merge = False


async def test_re_execute_re_execution_error(
    tmp_path, monkeypatch, use_re_execute_mock
):
    """re_execute 失敗(再検査失敗)"""
    global make_datetime_dir_result_path, should_raise_re_execute

    # フィクスチャからclientとtest_appを取得
    test_client, test_app = use_re_execute_mock

    data_path = tmp_path / "data"
    result_path = data_path / "Result"
    original_result_name = "result_test"
    original_result_path = ResultPath(result_path / original_result_name)
    os.makedirs(os.fspath(original_result_path), exist_ok=True)

    # 新しい結果ディレクトリをtmp_path内に作成
    new_result_dir = result_path / "20000102_030405_new_result"
    make_datetime_dir_result_path = new_result_dir
    os.makedirs(new_result_dir, exist_ok=True)

    tool_name = "tool_data_test"

    # shutil.rmtreeをモック化
    rmtree_called = []

    def rmtree_mock(path):
        rmtree_called.append(path)

    monkeypatch.setattr("shutil.rmtree", rmtree_mock)

    test_app.dependency_overrides[get_tool_data_name_from_result_name] = (
        lambda: tool_name
    )
    test_app.dependency_overrides[aget_settings] = lambda: Settings(
        data_dir=pathlib.Path(data_path)
    )
    should_raise_re_execute = True

    try:
        # use_re_execute_mockフィクスチャから返されたclientを使用
        response = test_client.post(
            f"/api/results/{original_result_name}/re-execute", json=updater
        )

        assert response.status_code == HTTPStatus.INTERNAL_SERVER_ERROR
        assert response.text == "Re-Execution failed"
        # re_execute失敗後もrmtreeは呼ばれる
        assert str(new_result_dir) in rmtree_called

    finally:
        test_app.dependency_overrides = {}
        should_raise_re_execute = False


async def test_re_execute_lock_conflict(tmp_path, use_re_execute_mock, monkeypatch):
    """re_execute 失敗
    (ToolDataディレクトリが排他ロック中のため共有ロック取得失敗→409)

    ロック処理は re_exec.re_execute 側で実行されるため、
    モックがreturncode=3を返すことで共有ロック失敗をシミュレートする
    """
    # Arrange
    global make_datetime_dir_result_path, re_execute_returncode

    # フィクスチャからclientとtest_appを取得
    test_client, test_app = use_re_execute_mock

    data_path = tmp_path / "data"
    result_path = data_path / "Result"
    original_result_name = "result_test"
    original_result_path = ResultPath(result_path / original_result_name)
    os.makedirs(os.fspath(original_result_path), exist_ok=True)

    # 新しい結果ディレクトリをtmp_path内に作成
    new_result_dir = result_path / "20000102_030405_new_result"
    make_datetime_dir_result_path = new_result_dir
    os.makedirs(new_result_dir, exist_ok=True)

    tool_name = "tool_data_test"

    # shutil.rmtreeをモック化
    rmtree_called = []

    def rmtree_mock(path):
        rmtree_called.append(path)

    monkeypatch.setattr("shutil.rmtree", rmtree_mock)

    test_app.dependency_overrides[get_tool_data_name_from_result_name] = (
        lambda: tool_name
    )
    test_app.dependency_overrides[aget_settings] = lambda: Settings(
        data_dir=pathlib.Path(data_path)
    )

    # re_executeがreturncode=3を返すように設定(共有ロック失敗)
    re_execute_returncode = 3

    try:
        # Act
        response = test_client.post(
            f"/api/results/{original_result_name}/re-execute", json=updater
        )

        # Assert
        assert response.status_code == HTTPStatus.CONFLICT
        assert response.json() == {
            "error": "Data is in use. \r\nPlease try again later."
        }
        # ロック失敗(returncode=3)の場合は早期リターンするため、rmtreeは呼ばれない
        assert rmtree_called == []

    finally:
        # クリーンアップ
        test_app.dependency_overrides = {}
        re_execute_returncode = 0
