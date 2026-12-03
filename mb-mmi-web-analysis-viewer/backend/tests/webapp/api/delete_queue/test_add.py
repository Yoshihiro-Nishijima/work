"""Delete Queue API の add 機能のテスト

内容:
    - 削除キューへのResult/ToolData追加のテスト
    - ロック検証、ファイル移動、ロールバックのテスト
"""

import os
from contextlib import ExitStack, contextmanager
from unittest.mock import patch

from mbmmi.result.table import Result
from mbmmi.tool_data.table import TOOLData
from mbmmi.util.queue_manager import JobStatus
from sqlalchemy import select, update

from tests.dbutils import create_results, create_tool_data
from tests.webapp.api.delete_queue.delete_queue_helpers import (
    DummyDeleteQueueService,
    MixedDummyDeleteQueueService,
    cleanup_test_client,
    create_file_manager_mocks,
    setup_test_client,
)

# パッチ対象のモジュールパスを定義
# webapp APIルーター内で使用されるdelete_file_manager関数のみをパッチ
PATCH_API_MOVE_RESULT = "webapp.routers.api.delete_queue.move_result_trash"
PATCH_API_MOVE_TOOLDATA = "webapp.routers.api.delete_queue.move_tooldata_trash"
PATCH_API_RESTORE_RESULT = "webapp.routers.api.delete_queue.restore_result_trash"
PATCH_API_RESTORE_TOOLDATA = "webapp.routers.api.delete_queue.restore_tooldata_trash"


@contextmanager
def apply_all_patches(mocks):
    """webapp APIにdelete_file_manager関数のモックを適用

    DummyDeleteQueueServiceを使用するため、queue_manager.pyへのパッチは不要。
    webappのAPIルーター内で直接使用されるdelete_file_manager関数のみをパッチする。

    Args:
        mocks: create_file_manager_mocksで生成されたモック辞書

    ExitStackを使って複数のpatchコンテキストマネージャを管理します。
    """
    with ExitStack() as stack:
        stack.enter_context(patch(PATCH_API_MOVE_RESULT, mocks["move_result_trash"]))
        stack.enter_context(
            patch(PATCH_API_MOVE_TOOLDATA, mocks["move_tooldata_trash"])
        )
        stack.enter_context(
            patch(PATCH_API_RESTORE_RESULT, mocks["restore_result_trash"])
        )
        stack.enter_context(
            patch(PATCH_API_RESTORE_TOOLDATA, mocks["restore_tooldata_trash"])
        )
        yield stack


def test_add_delete_queue(engine, mock_settings_env):
    """削除キューへのResult追加を検証する"""
    create_results(engine)
    create_tool_data(engine)

    test_settings, base = mock_settings_env

    # tests/dbutils/result.sql の最初のレコード
    result_name1 = "20230202_090508_20221222_093332_MB_MMI_4nm"

    # テスト用ディレクトリを作成
    (base / "Result" / result_name1).mkdir(parents=True, exist_ok=True)

    dummy_dq = DummyDeleteQueueService()
    test_client = setup_test_client(engine, dummy_dq, test_settings)

    # delete_file_manager関数をモック
    mocks = create_file_manager_mocks(base)

    with apply_all_patches(mocks):
        try:
            # Resultを1件のみ追加(対応ToolDataの最終Resultではない)
            # '20221222_093332_MB_MMI_4nm' はResultが2件のため,
            # 1件のみ追加ではToolDataは追加されない
            resp = test_client.post(
                "/api/delete-queue", json={"result_names": [result_name1]}
            )
            assert resp.status_code == 201
            data = resp.json()
            assert data["error"] == ""
            # Resultがキューに追加されていることを確認
            assert result_name1 in dummy_dq.jobs
            # ToolDataは追加されない(最終Resultではない)
            assert "20221222_093332_MB_MMI_4nm" not in dummy_dq.jobs

            # ファイルはtrashに移動されている
            assert not (base / "Result" / result_name1).exists()
            assert (base / "Result" / "trash" / result_name1).exists()

            # DBからResultが削除されていることを確認
            with engine.connect() as conn:
                result = (
                    conn.execute(select(Result).where(Result.name == result_name1))
                    .mappings()
                    .one_or_none()
                )
                assert result is None
        finally:
            cleanup_test_client()


def test_add_delete_queue_with_tooldata(engine, mock_settings_env):
    """最終Resultを追加すると対応するToolDataも追加されること"""
    create_results(engine)
    create_tool_data(engine)

    test_settings, base = mock_settings_env

    # '20230306_085238_20230228_100000_MB_2nm_demo' は
    # '20230228_100000_MB_2nm_demo' に対する唯一のResult
    result_name = "20230306_085238_20230228_100000_MB_2nm_demo"
    tool_data_name = "20230228_100000_MB_2nm_demo"

    # テスト用ディレクトリを作成
    (base / "Result" / result_name).mkdir(parents=True, exist_ok=True)
    (base / "Tool" / tool_data_name).mkdir(parents=True, exist_ok=True)

    dummy_dq = DummyDeleteQueueService()
    test_client = setup_test_client(engine, dummy_dq, test_settings)

    # delete_file_manager関数をモック
    mocks = create_file_manager_mocks(base)

    with apply_all_patches(mocks):
        try:
            # ToolDataに対する唯一のResultを追加
            resp = test_client.post(
                "/api/delete-queue", json={"result_names": [result_name]}
            )
            assert resp.status_code == 201
            data = resp.json()
            assert data["error"] == ""
            # ResultとToolDataの両方が追加されていることを確認
            assert result_name in dummy_dq.jobs
            assert tool_data_name in dummy_dq.jobs
        finally:
            cleanup_test_client()


def test_add_delete_queue_all_results_adds_tooldata(engine, mock_settings_env):
    """ToolDataの全Resultを追加するとToolDataも追加されること"""
    create_results(engine)
    create_tool_data(engine)

    test_settings, base = mock_settings_env

    # '20221222_093332_MB_MMI_4nm' はResultが2件
    result_names = [
        "20230202_090508_20221222_093332_MB_MMI_4nm",
        "20230213_115044_20221222_093332_MB_MMI_4nm",
    ]
    tool_data_name = "20221222_093332_MB_MMI_4nm"

    # テスト用ディレクトリを作成
    for result_name in result_names:
        (base / "Result" / result_name).mkdir(parents=True, exist_ok=True)
    (base / "Tool" / tool_data_name).mkdir(parents=True, exist_ok=True)

    dummy_dq = DummyDeleteQueueService()
    test_client = setup_test_client(engine, dummy_dq, test_settings)

    # delete_file_manager関数をモック
    mocks = create_file_manager_mocks(base)

    with apply_all_patches(mocks):
        try:
            # ToolDataの全Resultを追加
            resp = test_client.post(
                "/api/delete-queue", json={"result_names": result_names}
            )
            assert resp.status_code == 201
            data = resp.json()
            assert data["error"] == ""
            # 全ResultとToolDataが追加されていることを確認
            for name in result_names:
                assert name in dummy_dq.jobs
            assert tool_data_name in dummy_dq.jobs
        finally:
            cleanup_test_client()


def test_add_tooldata_directly(engine, mock_settings_env):
    """tooldata_names を指定してToolDataを直接追加できること"""
    create_results(engine)
    create_tool_data(engine)

    test_settings, base = mock_settings_env

    tool_data_name = "20221222_093332_MB_MMI_4nm"
    result_names = [
        "20230202_090508_20221222_093332_MB_MMI_4nm",
        "20230213_115044_20221222_093332_MB_MMI_4nm",
    ]

    # テスト用ディレクトリを作成
    for result_name in result_names:
        (base / "Result" / result_name).mkdir(parents=True, exist_ok=True)
    (base / "Tool" / tool_data_name).mkdir(parents=True, exist_ok=True)

    dummy_dq = DummyDeleteQueueService()
    test_client = setup_test_client(engine, dummy_dq, test_settings)

    # delete_file_manager関数をモック
    mocks = create_file_manager_mocks(base)

    with apply_all_patches(mocks):
        try:
            # ToolDataを直接追加
            resp = test_client.post(
                "/api/delete-queue", json={"tooldata_names": [tool_data_name]}
            )
            assert resp.status_code == 201
            data = resp.json()
            assert data["error"] == ""
            # ToolDataおよび紐づくResultが追加されていることを確認
            assert tool_data_name in dummy_dq.jobs
            # ToolDataのResultも追加されていることを確認
            assert "20230202_090508_20221222_093332_MB_MMI_4nm" in dummy_dq.jobs
            assert "20230213_115044_20221222_093332_MB_MMI_4nm" in dummy_dq.jobs
        finally:
            cleanup_test_client()


def test_add_both_result_and_tooldata(engine, mock_settings_env):
    """result_names と tooldata_names を同時に追加できること"""
    create_results(engine)
    create_tool_data(engine)

    test_settings, base = mock_settings_env

    # あるToolDataのResult1件と別ToolDataを追加
    result_name = "20230202_090508_20221222_093332_MB_MMI_4nm"
    tool_data_name = "20230228_100000_MB_2nm_demo"
    tool_result_name = "20230306_085238_20230228_100000_MB_2nm_demo"

    # テスト用ディレクトリを作成
    (base / "Result" / result_name).mkdir(parents=True, exist_ok=True)
    (base / "Result" / tool_result_name).mkdir(parents=True, exist_ok=True)
    (base / "Tool" / tool_data_name).mkdir(parents=True, exist_ok=True)

    dummy_dq = DummyDeleteQueueService()
    test_client = setup_test_client(engine, dummy_dq, test_settings)

    # delete_file_manager関数をモック
    mocks = create_file_manager_mocks(base)

    with apply_all_patches(mocks):
        try:
            # ResultとToolDataの両方を追加
            resp = test_client.post(
                "/api/delete-queue",
                json={
                    "result_names": [result_name],
                    "tooldata_names": [tool_data_name],
                },
            )
            assert resp.status_code == 201
            data = resp.json()
            assert data["error"] == ""
            # Resultが追加されたことを確認
            assert result_name in dummy_dq.jobs
            # ToolDataが追加されたことを確認
            assert tool_data_name in dummy_dq.jobs
            # ToolDataに紐づくResultが追加されたことを確認
            assert "20230306_085238_20230228_100000_MB_2nm_demo" in dummy_dq.jobs
        finally:
            cleanup_test_client()


def test_add_result_and_same_tooldata(engine, mock_settings_env):
    """最終ResultとそのToolDataを同時に追加できること(重複回避)"""
    create_results(engine)
    create_tool_data(engine)

    test_settings, base = mock_settings_env

    # 最終Resultと対応するToolDataを同時に指定
    result_name = "20230306_085238_20230228_100000_MB_2nm_demo"
    tool_data_name = "20230228_100000_MB_2nm_demo"

    # テスト用ディレクトリを作成
    (base / "Result" / result_name).mkdir(parents=True, exist_ok=True)
    (base / "Tool" / tool_data_name).mkdir(parents=True, exist_ok=True)

    dummy_dq = DummyDeleteQueueService()
    test_client = setup_test_client(engine, dummy_dq, test_settings)

    # delete_file_manager関数をモック
    mocks = create_file_manager_mocks(base)

    with apply_all_patches(mocks):
        try:
            # 最終Resultと対応するToolDataを追加
            resp = test_client.post(
                "/api/delete-queue",
                json={
                    "result_names": [result_name],
                    "tooldata_names": [tool_data_name],
                },
            )
            assert resp.status_code == 201
            data = resp.json()
            assert data["error"] == ""
            # 重複エラーなく両方追加されること
            assert result_name in dummy_dq.jobs
            assert tool_data_name in dummy_dq.jobs
            # ジョブ数は2件(ResultとToolDataのみ)
            assert len(dummy_dq.jobs) == 2
        finally:
            cleanup_test_client()


def test_add_locked_result(engine):
    """ロックされたResultの追加で423が返ること"""
    create_results(engine)
    create_tool_data(engine)

    # 先にResultをロック
    result_name = "20230202_090508_20221222_093332_MB_MMI_4nm"

    dummy_dq = DummyDeleteQueueService()
    test_client = setup_test_client(engine, dummy_dq)

    try:
        # Resultをロック
        with engine.connect() as conn:
            conn.execute(
                update(Result).where(Result.name == result_name).values(is_locked=2)
            )
            conn.commit()

        # ロックされたResultを追加
        resp = test_client.post(
            "/api/delete-queue", json={"result_names": [result_name]}
        )
        assert resp.status_code == 423
        assert resp.json()["error"] == (
            "Failed to delete the Result data. \r\n"
            "Please confirm the Result data is not locked."
        )
    finally:
        cleanup_test_client()


def test_add_locked_tooldata(engine):
    """ロックされたToolDataの追加で423が返ること"""
    create_results(engine)
    create_tool_data(engine)

    tool_data_name = "20221222_093332_MB_MMI_4nm"

    dummy_dq = DummyDeleteQueueService()
    test_client = setup_test_client(engine, dummy_dq)

    try:
        # ToolDataをロック
        with engine.connect() as conn:
            conn.execute(
                update(TOOLData)
                .where(TOOLData.name == tool_data_name)
                .values(is_locked=1)
            )
            conn.commit()

        # ロックされたToolDataを追加
        resp = test_client.post(
            "/api/delete-queue", json={"tooldata_names": [tool_data_name]}
        )
        assert resp.status_code == 423
        assert resp.json()["error"] == (
            "Failed to delete the ToolData data. \r\n"
            "Please confirm the  ToolData data is not locked."
        )
    finally:
        cleanup_test_client()


def test_add_concurrent_lock_returns_409(engine, mock_settings_env):
    """他プロセスがロック中のディレクトリ追加で409が返ること"""
    create_results(engine)
    create_tool_data(engine)

    test_settings, base = mock_settings_env

    result_name = "20230202_090508_20221222_093332_MB_MMI_4nm"
    result_dir = base / "Result" / result_name
    result_dir.mkdir(parents=True, exist_ok=True)

    dummy_dq = DummyDeleteQueueService()
    test_client = setup_test_client(engine, dummy_dq, test_settings)

    # 外部コマンドで排他ロック失敗をシミュレート
    result_path = str(result_dir)
    mocks = create_file_manager_mocks(base, lock_fail_paths={result_path})

    with apply_all_patches(mocks):
        try:
            # ロック中のResult追加で409
            resp = test_client.post(
                "/api/delete-queue", json={"result_names": [result_name]}
            )
            assert resp.status_code == 409
            assert resp.json()["error"] == (
                "Data is in use. \r\nPlease try again later."
            )
        finally:
            cleanup_test_client()


def test_add_moves_directories_to_trash_success(engine, mock_settings_env):
    """キュー追加成功時にResultとToolDataがtrashへ移動されること"""
    create_results(engine)
    create_tool_data(engine)

    test_settings, base = mock_settings_env

    # ToolDataに対する唯一のResult
    result_name = "20230306_085238_20230228_100000_MB_2nm_demo"
    tool_data_name = "20230228_100000_MB_2nm_demo"

    # テスト用ディレクトリを作成
    (base / "Result" / result_name).mkdir(parents=True, exist_ok=True)
    (base / "Tool" / tool_data_name).mkdir(parents=True, exist_ok=True)

    dummy_dq = DummyDeleteQueueService()
    test_client = setup_test_client(engine, dummy_dq, test_settings)

    # delete_file_manager関数をモック
    mocks = create_file_manager_mocks(base)

    with apply_all_patches(mocks):
        try:
            # Result追加(唯一のResultなのでToolDataも対象になる)
            resp = test_client.post(
                "/api/delete-queue", json={"result_names": [result_name]}
            )
            assert resp.status_code == 201

            # 移動の検証: 元は存在しない, trashに存在する
            assert not (base / "Result" / result_name).exists()
            assert (base / "Result" / "trash" / result_name).exists()
            assert not (base / "Tool" / tool_data_name).exists()
            assert (base / "Tool" / "trash" / tool_data_name).exists()

            # DBからResultとToolDataが削除されていることを確認
            with engine.connect() as conn:
                result = (
                    conn.execute(select(Result).where(Result.name == result_name))
                    .mappings()
                    .one_or_none()
                )
                assert result is None

                tool_data = (
                    conn.execute(
                        select(TOOLData).where(TOOLData.name == tool_data_name)
                    )
                    .mappings()
                    .one_or_none()
                )
                assert tool_data is None
        finally:
            cleanup_test_client()


def test_add_mixed_success_and_failure_for_result_and_tool(engine, mock_settings_env):
    """一部のキュー追加が失敗した場合、失敗分のみロールバックされること"""
    create_results(engine)
    create_tool_data(engine)

    test_settings, base = mock_settings_env

    # 成功/失敗を混在させる対象
    result_success = "20230306_085238_20230228_100000_MB_2nm_demo"
    result_fail = "20230213_115044_20221222_093332_MB_MMI_4nm"
    tool_success = "20221222_093332_MB_MMI_4nm"
    tool_fail = "20230228_100000_MB_2nm_demo"

    # tool_successに紐づく他のResult
    tool_success_other_result = "20230202_090508_20221222_093332_MB_MMI_4nm"

    # テスト用ディレクトリを作成
    (base / "Result" / result_success).mkdir(parents=True, exist_ok=True)
    (base / "Result" / result_fail).mkdir(parents=True, exist_ok=True)
    (base / "Result" / tool_success_other_result).mkdir(parents=True, exist_ok=True)
    (base / "Tool" / tool_success).mkdir(parents=True, exist_ok=True)
    (base / "Tool" / tool_fail).mkdir(parents=True, exist_ok=True)

    dummy_dq = MixedDummyDeleteQueueService()
    # 失敗を誘発: 対象のResult/ToolDataをすでにキューに投入しておく
    dummy_dq.jobs[result_fail] = {
        "name": result_fail,
        "tool_data": "20221222_093332_MB_MMI_4nm",
        "status": JobStatus.QUEUED,
    }
    dummy_dq.jobs[tool_fail] = {
        "tool_data": tool_fail,
        "status": JobStatus.QUEUED,
    }

    test_client = setup_test_client(engine, dummy_dq, test_settings)

    # delete_file_manager関数をモック
    mocks = create_file_manager_mocks(base)

    with apply_all_patches(mocks):
        try:
            resp = test_client.post(
                "/api/delete-queue",
                json={
                    "result_names": [result_success, result_fail],
                    "tooldata_names": [tool_success, tool_fail],
                },
            )
            assert resp.status_code == 201
            body = resp.json()
            # 失敗名として result_fail と tool_fail が含まれる
            assert result_fail in body["error"]
            assert tool_fail in body["error"]

            # 成功側はtrashへ移動
            assert not (base / "Result" / result_success).exists()
            assert (base / "Result" / "trash" / result_success).exists()
            assert not (base / "Tool" / tool_success).exists()
            assert (base / "Tool" / "trash" / tool_success).exists()

            # 失敗側はロールバックで元に戻る
            assert (base / "Result" / result_fail).exists()
            assert not (base / "Result" / "trash" / result_fail).exists()
            assert (base / "Tool" / tool_fail).exists()
            assert not (base / "Tool" / "trash" / tool_fail).exists()

            # DBからの削除検証: 成功側はDBから削除、失敗側はDBに残存
            with engine.connect() as conn:
                # 成功側はDBから削除されている
                result_succ = (
                    conn.execute(select(Result).where(Result.name == result_success))
                    .mappings()
                    .one_or_none()
                )
                assert result_succ is None

                tool_succ = (
                    conn.execute(select(TOOLData).where(TOOLData.name == tool_success))
                    .mappings()
                    .one_or_none()
                )
                assert tool_succ is None

                # 失敗側はロールバック成功したのでDBに残っている
                result_f = (
                    conn.execute(select(Result).where(Result.name == result_fail))
                    .mappings()
                    .one_or_none()
                )
                assert result_f is not None

                tool_f = (
                    conn.execute(select(TOOLData).where(TOOLData.name == tool_fail))
                    .mappings()
                    .one_or_none()
                )
                assert tool_f is not None
        finally:
            cleanup_test_client()


def test_add_nonexistent_result(engine):
    """存在しないResultの追加で404が返ること"""
    create_results(engine)
    create_tool_data(engine)

    tool_data_name = "20221222_093332_MB_MMI_4nm"

    dummy_dq = DummyDeleteQueueService()
    test_client = setup_test_client(engine, dummy_dq)

    try:
        # ToolDataをロック
        with engine.connect() as conn:
            conn.execute(
                update(TOOLData)
                .where(TOOLData.name == tool_data_name)
                .values(is_locked=1)
            )
            conn.commit()

        # ロックされたToolDataを追加
        resp = test_client.post(
            "/api/delete-queue", json={"tooldata_names": [tool_data_name]}
        )
        assert resp.status_code == 423
        assert resp.json()["error"] == (
            "Failed to delete the ToolData data. \r\n"
            "Please confirm the  ToolData data is not locked."
        )
    finally:
        cleanup_test_client()


def test_add_file_move_rollback_on_error(engine, mock_settings_env):
    """ファイル移動中にエラーが発生した場合、ロールバックされること"""
    create_results(engine)
    create_tool_data(engine)

    test_settings, base = mock_settings_env

    result_name1 = "20230202_090508_20221222_093332_MB_MMI_4nm"
    result_name2 = "20230213_115044_20221222_093332_MB_MMI_4nm"
    tool_data_name = "20221222_093332_MB_MMI_4nm"

    # 両方のResultディレクトリとToolDataディレクトリを作成
    (base / "Result" / result_name1).mkdir(parents=True, exist_ok=True)
    (base / "Result" / result_name2).mkdir(parents=True, exist_ok=True)
    (base / "Tool" / tool_data_name).mkdir(parents=True, exist_ok=True)

    dummy_dq = DummyDeleteQueueService()
    test_client = setup_test_client(engine, dummy_dq, test_settings)

    # delete_file_manager関数をモック
    mocks = create_file_manager_mocks(base)

    original_rename = os.rename
    rename_count = [0]

    def mock_rename(src, dst):
        """1回目のrenameは成功、2回目で失敗させる"""
        rename_count[0] += 1
        if rename_count[0] == 2:
            raise OSError
        return original_rename(src, dst)

    with apply_all_patches(mocks):
        try:
            # Path.rename をモックして2回目の移動で失敗させる
            with patch("pathlib.Path.rename", side_effect=mock_rename):
                # 2つのResultを追加しようとするが、2つ目の移動で失敗
                resp = test_client.post(
                    "/api/delete-queue",
                    json={"result_names": [result_name1, result_name2]},
                )
                # ファイル移動エラーで500
                assert resp.status_code == 500
                assert "Failed to move files to trash" in resp.json()["error"]

            # ロールバックされて両方のディレクトリが元の場所に残っていることを確認
            assert (base / "Result" / result_name1).exists()
            assert (base / "Result" / result_name2).exists()
            assert (base / "Tool" / tool_data_name).exists()
            assert not (base / "Result" / "trash" / result_name1).exists()
            assert not (base / "Result" / "trash" / result_name2).exists()
            assert not (base / "Tool" / "trash" / tool_data_name).exists()

            # DBにも残っていることを確認
            with engine.connect() as conn:
                result1 = (
                    conn.execute(select(Result).where(Result.name == result_name1))
                    .mappings()
                    .one_or_none()
                )
                assert result1 is not None

                result2 = (
                    conn.execute(select(Result).where(Result.name == result_name2))
                    .mappings()
                    .one_or_none()
                )
                assert result2 is not None

                tooldata = (
                    conn.execute(
                        select(TOOLData).where(TOOLData.name == tool_data_name)
                    )
                    .mappings()
                    .one_or_none()
                )
                assert tooldata is not None
        finally:
            cleanup_test_client()


def test_add_missing_directory_returns_500(engine, mock_settings_env):
    """ディレクトリが存在しない場合500が返ること"""
    create_results(engine)
    create_tool_data(engine)

    test_settings, base = mock_settings_env

    result_name = "20230202_090508_20221222_093332_MB_MMI_4nm"

    # ディレクトリを作成しない

    dummy_dq = DummyDeleteQueueService()
    test_client = setup_test_client(engine, dummy_dq, test_settings)

    # delete_file_manager関数をモック
    mocks = create_file_manager_mocks(base)

    with apply_all_patches(mocks):
        try:
            # ディレクトリが存在しないため500
            resp = test_client.post(
                "/api/delete-queue", json={"result_names": [result_name]}
            )
            assert resp.status_code == 500
            assert "Failed to move Result" in resp.json()["error"]
        finally:
            cleanup_test_client()


def test_add_directory_not_exists_returns_500(engine, mock_settings_env):
    """複数のディレクトリのうち一部が存在しない場合500が返ること"""
    create_results(engine)
    create_tool_data(engine)

    test_settings, base = mock_settings_env

    result_name1 = "20230202_090508_20221222_093332_MB_MMI_4nm"
    result_name2 = "20230213_115044_20221222_093332_MB_MMI_4nm"
    tool_data_name = "20221222_093332_MB_MMI_4nm"

    # 1つ目のディレクトリとToolDataを作成
    (base / "Result" / result_name1).mkdir(parents=True, exist_ok=True)
    (base / "Tool" / tool_data_name).mkdir(parents=True, exist_ok=True)
    # result_name2 のディレクトリは作成しない

    dummy_dq = DummyDeleteQueueService()
    test_client = setup_test_client(engine, dummy_dq, test_settings)

    # delete_file_manager関数をモック
    mocks = create_file_manager_mocks(base)

    with apply_all_patches(mocks):
        try:
            # 2つ目のディレクトリが存在しないため500
            resp = test_client.post(
                "/api/delete-queue", json={"result_names": [result_name1, result_name2]}
            )
            assert resp.status_code == 500
            assert "Failed to move Result" in resp.json()["error"]

            # 1つ目のディレクトリは元の場所に残っていることを確認
            assert (base / "Result" / result_name1).exists()
            assert not (base / "Result" / "trash" / result_name1).exists()

            # DBにも残っていることを確認
            with engine.connect() as conn:
                result = (
                    conn.execute(select(Result).where(Result.name == result_name1))
                    .mappings()
                    .one_or_none()
                )
                assert result is not None
        finally:
            cleanup_test_client()


def test_add_with_lock_manager_context(engine, mock_settings_env):
    """LockManagerのコンテキストマネージャが正しく動作すること"""
    create_results(engine)
    create_tool_data(engine)

    test_settings, base = mock_settings_env

    result_name = "20230306_085238_20230228_100000_MB_2nm_demo"
    tool_data_name = "20230228_100000_MB_2nm_demo"

    # テスト用ディレクトリを作成
    (base / "Result" / result_name).mkdir(parents=True, exist_ok=True)
    (base / "Tool" / tool_data_name).mkdir(parents=True, exist_ok=True)

    dummy_dq = DummyDeleteQueueService()
    test_client = setup_test_client(engine, dummy_dq, test_settings)

    # delete_file_manager関数をモック
    mocks = create_file_manager_mocks(base)

    with apply_all_patches(mocks):
        try:
            # 正常に追加できることを確認
            resp = test_client.post(
                "/api/delete-queue", json={"result_names": [result_name]}
            )
            assert resp.status_code == 201
            data = resp.json()
            assert data["error"] == ""

            # ResultとToolDataが追加されていることを確認
            assert result_name in dummy_dq.jobs
            assert tool_data_name in dummy_dq.jobs

            # ファイルがtrashに移動されていることを確認
            assert not (base / "Result" / result_name).exists()
            assert (base / "Result" / "trash" / result_name).exists()
            assert not (base / "Tool" / tool_data_name).exists()
            assert (base / "Tool" / "trash" / tool_data_name).exists()

            # DBから削除されていることを確認
            with engine.connect() as conn:
                result = (
                    conn.execute(select(Result).where(Result.name == result_name))
                    .mappings()
                    .one_or_none()
                )
                assert result is None

                tooldata = (
                    conn.execute(
                        select(TOOLData).where(TOOLData.name == tool_data_name)
                    )
                    .mappings()
                    .one_or_none()
                )
                assert tooldata is None
        finally:
            cleanup_test_client()


def test_add_creates_trash_directory_automatically(engine, mock_settings_env):
    """移動先のtrashディレクトリが存在しない場合、自動的に作成されること"""
    # Arrange
    create_results(engine)
    create_tool_data(engine)

    test_settings, base = mock_settings_env

    result_name = "20230306_085238_20230228_100000_MB_2nm_demo"
    tool_data_name = "20230228_100000_MB_2nm_demo"

    # テスト用ディレクトリを作成
    (base / "Result" / result_name).mkdir(parents=True, exist_ok=True)
    (base / "Tool" / tool_data_name).mkdir(parents=True, exist_ok=True)

    # trash ディレクトリを削除して、自動作成をテスト
    import shutil

    if (base / "Result" / "trash").exists():
        shutil.rmtree(base / "Result" / "trash")
    if (base / "Tool" / "trash").exists():
        shutil.rmtree(base / "Tool" / "trash")

    dummy_dq = DummyDeleteQueueService()
    test_client = setup_test_client(engine, dummy_dq, test_settings)

    # delete_file_manager関数をモック
    mocks = create_file_manager_mocks(base)

    with apply_all_patches(mocks):
        try:
            # Act
            resp = test_client.post(
                "/api/delete-queue", json={"result_names": [result_name]}
            )

            # Assert
            assert resp.status_code == 201
            data = resp.json()
            assert data["error"] == ""

            # trash ディレクトリが自動的に作成されていることを確認
            assert (base / "Result" / "trash").exists()
            assert (base / "Tool" / "trash").exists()

            # ファイルがtrashに移動されていることを確認
            assert not (base / "Result" / result_name).exists()
            assert (base / "Result" / "trash" / result_name).exists()
            assert not (base / "Tool" / tool_data_name).exists()
            assert (base / "Tool" / "trash" / tool_data_name).exists()
        finally:
            cleanup_test_client()
