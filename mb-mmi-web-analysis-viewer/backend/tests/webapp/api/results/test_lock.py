"""lock/unlock APIのテスト

Resultロック/アンロックAPIのテストケース。
"""

import anyio
import pytest
from sqlalchemy import select, update
from sqlalchemy.exc import SQLAlchemyError

from mbmmi.result.table import Result
from tests.dbutils import create_results
from tests.webapp.api.results.results_helper import (
    cleanup_results_test_client,
    setup_results_test_client,
)
from webapp.dependencies import get_data_db
from webapp.main import app

pytestmark = pytest.mark.anyio


class CommitFailingConnection:
    """commit失敗を再現するConnectionラッパー"""

    def __init__(self, conn):
        self._conn = conn

    def execute(self, *args, **kwargs):
        return self._conn.execute(*args, **kwargs)

    def commit(self):
        raise SQLAlchemyError("commit failed for test")

    def rollback(self):
        return self._conn.rollback()

    def __getattr__(self, name):
        return getattr(self._conn, name)


def test_lock_result_success(engine, mock_settings_env):
    """ロック成功時にロックファイルが作成されることを検証"""
    create_results(engine)

    test_settings, base = mock_settings_env
    # tests/dbutils/result.sql の1レコード目
    result_name = "20230202_090508_20221222_093332_MB_MMI_4nm"

    # テスト用ディレクトリの設定
    result_dir = test_settings.result_path(result_name).as_path()
    result_dir.mkdir(parents=True, exist_ok=True)
    lock_file_path = result_dir / "delete.lock"

    client = setup_results_test_client(
        data_engine=engine,
        settings=test_settings,
    )

    try:
        with engine.connect() as conn:
            # Arrange: ロックファイルが存在しないことを確認
            assert not lock_file_path.exists()

            # Act: ロック
            resp = client.post(f"/api/results/{result_name}/lock")

            # Assert: ステータスコードとDB更新を検証
            assert resp.status_code == 200
            result = (
                conn.execute(select(Result).where(Result.name == result_name))
                .mappings()
                .one_or_none()
            )
            assert result
            assert result.get("isLocked") == 1
            # ロックファイルが作成されていることを検証
            assert lock_file_path.exists()

            # Act: 再度ロック(冪等)
            resp = client.post(f"/api/results/{result_name}/lock")

            # Assert
            assert resp.status_code == 200
            result = (
                conn.execute(select(Result).where(Result.name == result_name))
                .mappings()
                .one_or_none()
            )
            assert result
            assert result.get("isLocked") == 1
            # ロックファイルが引き続き存在することを検証
            assert lock_file_path.exists()
    finally:
        cleanup_results_test_client()


def test_lock_result_not_found(engine, mock_settings_env):
    """存在しない Result ロックで 404"""
    create_results(engine)

    test_settings, base = mock_settings_env

    client = setup_results_test_client(
        data_engine=engine,
        settings=test_settings,
    )

    try:
        resp = client.post("/api/results/NO_RESULT/lock")
        assert resp.status_code == 404
    finally:
        cleanup_results_test_client()


def test_unlock_result_success(engine, mock_settings_env):
    """アンロック成功時にロックファイルが削除されることを検証"""
    create_results(engine)

    test_settings, base = mock_settings_env
    # tests/dbutils/result.sql の1レコード目
    result_name = "20230202_090508_20221222_093332_MB_MMI_4nm"

    # テスト用データディレクトリの設定
    result_dir = test_settings.result_path(result_name).as_path()
    result_dir.mkdir(parents=True, exist_ok=True)
    lock_file_path = result_dir / "delete.lock"

    client = setup_results_test_client(
        data_engine=engine,
        settings=test_settings,
    )

    try:
        with engine.connect() as conn:
            # Arrange: まずロック
            resp = client.post(f"/api/results/{result_name}/lock")
            assert resp.status_code == 200
            result = (
                conn.execute(select(Result).where(Result.name == result_name))
                .mappings()
                .one_or_none()
            )
            assert result.get("isLocked") == 1
            # ロックファイルが作成されていることを確認
            assert lock_file_path.exists()

            # Act: アンロック
            resp = client.delete(f"/api/results/{result_name}/lock")

            # Assert: ステータスコードとDB更新を検証
            assert resp.status_code == 200
            result = (
                conn.execute(select(Result).where(Result.name == result_name))
                .mappings()
                .one_or_none()
            )
            assert result.get("isLocked") == 0
            # ロックファイルが削除されていることを検証
            assert not lock_file_path.exists()

            # Act: 再度アンロック(冪等)
            resp = client.delete(f"/api/results/{result_name}/lock")

            # Assert
            assert resp.status_code == 200
            result = (
                conn.execute(select(Result).where(Result.name == result_name))
                .mappings()
                .one_or_none()
            )
            assert result.get("isLocked") == 0
            # ロックファイルが存在しないことを検証
            assert not lock_file_path.exists()
    finally:
        cleanup_results_test_client()


def test_lock_result_missing_dir_rolls_back(engine, mock_settings_env):
    """ディレクトリ未作成時にロックが失敗"""
    create_results(engine)

    test_settings, base = mock_settings_env
    result_name = "20230202_090508_20221222_093332_MB_MMI_4nm"
    result_dir = test_settings.result_path(result_name).as_path()
    lock_file_path = result_dir / "delete.lock"

    client = setup_results_test_client(
        data_engine=engine,
        settings=test_settings,
    )

    try:
        resp = client.post(f"/api/results/{result_name}/lock")

        assert resp.status_code == 500
        assert not lock_file_path.exists()

        with engine.connect() as conn:
            result = (
                conn.execute(select(Result).where(Result.name == result_name))
                .mappings()
                .one_or_none()
            )
            assert result
            assert result.get("isLocked") == 0
    finally:
        cleanup_results_test_client()


def test_lock_result_commit_failure_reverts_lock_file(engine, mock_settings_env):
    """commit失敗時にロックが失敗"""
    create_results(engine)

    test_settings, base = mock_settings_env
    result_name = "20230202_090508_20221222_093332_MB_MMI_4nm"

    result_dir = test_settings.result_path(result_name).as_path()
    result_dir.mkdir(parents=True, exist_ok=True)
    lock_file_path = result_dir / "delete.lock"

    client = setup_results_test_client(
        settings=test_settings,
    )

    def _get_test_data_db():
        with engine.connect() as conn:
            yield CommitFailingConnection(conn)

    app.dependency_overrides[get_data_db] = _get_test_data_db

    try:
        resp = client.post(f"/api/results/{result_name}/lock")

        assert resp.status_code == 500
        assert not lock_file_path.exists()

        with engine.connect() as conn:
            result = (
                conn.execute(select(Result).where(Result.name == result_name))
                .mappings()
                .one_or_none()
            )
            assert result
            assert result.get("isLocked") == 0
    finally:
        cleanup_results_test_client()


def test_unlock_result_commit_failure_restores_lock_file(engine, mock_settings_env):
    """commit失敗時にアンロックが失敗"""
    create_results(engine)

    test_settings, base = mock_settings_env
    result_name = "20230202_090508_20221222_093332_MB_MMI_4nm"

    result_dir = test_settings.result_path(result_name).as_path()
    result_dir.mkdir(parents=True, exist_ok=True)
    lock_file_path = result_dir / "delete.lock"
    lock_file_path.touch()

    with engine.connect() as conn:
        conn.execute(
            update(Result).where(Result.name == result_name).values(is_locked=1)
        )
        conn.commit()

    client = setup_results_test_client(
        settings=test_settings,
    )

    def _get_test_data_db():
        with engine.connect() as conn:
            yield CommitFailingConnection(conn)

    app.dependency_overrides[get_data_db] = _get_test_data_db

    try:
        resp = client.delete(f"/api/results/{result_name}/lock")

        assert resp.status_code == 500
        assert lock_file_path.exists()

        with engine.connect() as conn:
            result = (
                conn.execute(select(Result).where(Result.name == result_name))
                .mappings()
                .one_or_none()
            )
            assert result
            assert result.get("isLocked") == 1
    finally:
        cleanup_results_test_client()


def test_unlock_result_missing_dir_rolls_back(engine, mock_settings_env, monkeypatch):
    """ディレクトリ未作成時にアンロックが失敗"""
    create_results(engine)

    test_settings, base = mock_settings_env
    result_name = "20230202_090508_20221222_093332_MB_MMI_4nm"

    result_dir = test_settings.result_path(result_name).as_path()
    lock_file_path = result_dir / "delete.lock"

    with engine.connect() as conn:
        conn.execute(
            update(Result).where(Result.name == result_name).values(is_locked=1)
        )
        conn.commit()

    async def _fail_unlink(self, *args, **kwargs):
        raise FileNotFoundError("missing dir for test")

    monkeypatch.setattr(anyio.Path, "unlink", _fail_unlink)

    client = setup_results_test_client(
        data_engine=engine,
        settings=test_settings,
    )

    try:
        resp = client.delete(f"/api/results/{result_name}/lock")

        assert resp.status_code == 500
        assert not lock_file_path.exists()

        with engine.connect() as conn:
            result = (
                conn.execute(select(Result).where(Result.name == result_name))
                .mappings()
                .one_or_none()
            )
            assert result
            assert result.get("isLocked") == 1
    finally:
        cleanup_results_test_client()


def test_unlock_result_not_found(engine, mock_settings_env):
    """存在しない Result アンロックで 404"""
    create_results(engine)

    test_settings, base = mock_settings_env

    client = setup_results_test_client(
        data_engine=engine,
        settings=test_settings,
    )

    try:
        resp = client.delete("/api/results/NO_RESULT/lock")
        assert resp.status_code == 404
    finally:
        cleanup_results_test_client()
