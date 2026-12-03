"""Delete Queue API テスト用の専用ヘルパークラスと関数

このファイルはdelete_queueテスト専用です。
他のテストには影響しません。

内容:
    - DummyDeleteQueueService: テスト用の簡易DeleteQueueService
    - MixedDummyDeleteQueueService: ToolData重複もエラーとして扱うバリアント
    - setup_test_client: テストクライアントのセットアップヘルパー
    - cleanup_test_client: テストクライアントのクリーンアップヘルパー
    - create_file_manager_mocks: delete_file_manager関数のモック生成ヘルパー
"""

from pathlib import Path
from unittest.mock import MagicMock

from fastapi.testclient import TestClient
from mbmmi.util.queue_manager import DeleteJobOutcome, JobStatus, RetryJobOutcome
from webapp.dependencies import aget_settings, get_data_db, get_delete_queue_service
from webapp.main import app


class DummyDeleteQueueService:
    """テスト用の簡易DeleteQueueService"""

    def __init__(self):
        self.jobs = {}

    async def add(self, results, tool_datas):
        """削除キューにResultを追加する"""
        fail_names = []
        for result in results:
            if result["name"] in self.jobs:
                fail_names.append(result["name"])
            else:
                self.jobs[result["name"]] = {
                    "name": result["name"],
                    "tool_data": result["toolData"],
                    "status": JobStatus.QUEUED,
                }
        for tool_data in tool_datas:
            if tool_data["name"] not in self.jobs:
                self.jobs[tool_data["name"]] = {
                    "tool_data": tool_data["name"],
                    "status": JobStatus.QUEUED,
                }
        return fail_names

    async def list_jobs(self):
        """キュー内の全ジョブを一覧取得する"""
        return [
            type(
                "Job",
                (),
                {
                    "job_name": k,
                    "status": v["status"],
                    "resource_snapshot": v,
                },
            )
            for k, v in self.jobs.items()
        ]

    async def search(self, model):
        """削除キューを検索する"""
        return list(self.jobs.values())

    async def is_result(self, name):
        """指定名がResultかを確認する"""
        job = self.jobs.get(name, {})
        return "name" in job

    async def delete_result(self, name, conn=None, settings=None):
        """キューからResultを削除する"""
        if name not in self.jobs:
            return DeleteJobOutcome.NOT_FOUND, ""
        job = self.jobs[name]
        if job["status"] != JobStatus.QUEUED:
            return DeleteJobOutcome.INVALID_STATE, job.get("tool_data", "")
        tool_data_name = job.get("tool_data", "")
        del self.jobs[name]
        return DeleteJobOutcome.DELETED, tool_data_name

    async def delete_tooldata(self, name, conn=None, settings=None):
        """キューからToolDataを削除する"""
        if name not in self.jobs:
            return DeleteJobOutcome.NOT_FOUND
        if self.jobs[name]["status"] != JobStatus.QUEUED:
            return DeleteJobOutcome.INVALID_STATE
        del self.jobs[name]
        return DeleteJobOutcome.DELETED

    async def get_result_names(self, tool_data: str) -> set[str]:
        """指定ToolDataに紐づくResult名を取得する"""
        result_names = set()
        for _job_name, job_info in self.jobs.items():
            if (
                job_info.get("tool_data") == tool_data
                and job_info.get("name")
                and job_info.get("status") == JobStatus.QUEUED
            ):
                result_names.add(job_info["name"])
        return result_names

    async def get_job(self, name: str):
        """指定名のジョブを取得する"""
        if name not in self.jobs:
            return None
        job_info = self.jobs[name]
        return type(
            "Job",
            (),
            {
                "name": name,
                "status": job_info.get("status", JobStatus.QUEUED),
            },
        )

    async def retry(self, name: str):
        """失敗したジョブをリトライする"""
        if name not in self.jobs:
            return RetryJobOutcome.NOT_FOUND
        job = self.jobs[name]
        if job["status"] != JobStatus.FAILED:
            return RetryJobOutcome.INVALID_STATE
        # Reset status to QUEUED
        job["status"] = JobStatus.QUEUED
        return RetryJobOutcome.QUEUED


class MixedDummyDeleteQueueService(DummyDeleteQueueService):
    """ToolDataの重複もfail_namesに含めるDummyDeleteQueueService"""

    async def add(self, results, tool_datas):
        fail_names = []
        for result in results:
            if result["name"] in self.jobs:
                fail_names.append(result["name"])
            else:
                self.jobs[result["name"]] = {
                    "name": result["name"],
                    "tool_data": result["toolData"],
                    "status": JobStatus.QUEUED,
                }
        for tool_data in tool_datas:
            if tool_data["name"] in self.jobs:
                fail_names.append(tool_data["name"])
            else:
                self.jobs[tool_data["name"]] = {
                    "tool_data": tool_data["name"],
                    "status": JobStatus.QUEUED,
                }
        return fail_names


def setup_test_client(engine, dummy_dq, test_settings=None):
    """テストクライアントとdependency_overridesをセットアップする

    Args:
        engine: データベースエンジン
        dummy_dq: DummyDeleteQueueServiceインスタンス
        test_settings: テスト用の設定(オプション)

    Returns:
        TestClient: セットアップ済みのテストクライアント
    """

    def _get_test_data_db():
        with engine.connect() as conn:
            yield conn

    async def _get_test_delete_queue_service():
        return dummy_dq

    app.dependency_overrides[get_data_db] = _get_test_data_db
    app.dependency_overrides[get_delete_queue_service] = _get_test_delete_queue_service
    if test_settings:
        app.dependency_overrides[aget_settings] = lambda: test_settings

    return TestClient(app)


def cleanup_test_client():
    """テストクライアントのdependency_overridesをクリーンアップする"""
    app.dependency_overrides.clear()


def create_file_manager_mocks(base_path: Path, lock_fail_paths=None):
    """delete_file_manager関数のモックを生成する

    Args:
        base_path: テスト用のベースディレクトリパス
        lock_fail_paths: 排他ロック失敗させるパスのセット(オプショナル)

    Returns:
        dict: モック関数の辞書
            - 'move_result_trash': move_result_trash関数のモック
            - 'move_tooldata_trash': move_tooldata_trash関数のモック
            - 'restore_result_trash': restore_result_trash関数のモック
            - 'restore_tooldata_trash': restore_tooldata_trash関数のモック
    """
    lock_fail_paths = lock_fail_paths or set()

    async def mock_move_result(settings, path):
        """Resultファイルを実際にtrashに移動する"""
        # 排他ロック失敗をシミュレート
        if path in lock_fail_paths:
            return MagicMock(returncode=3, stderr=b"Lock failed")

        src = Path(path)
        if not src.exists():
            return MagicMock(returncode=1, stderr=b"Directory not found")

        dest = base_path / "Result" / "trash" / src.name
        dest.parent.mkdir(parents=True, exist_ok=True)
        src.rename(dest)
        return MagicMock(returncode=0)

    async def mock_move_tooldata(settings, path):
        """ToolDataファイルを実際にtrashに移動する"""
        # 排他ロック失敗をシミュレート
        if path in lock_fail_paths:
            return MagicMock(returncode=3, stderr=b"Lock failed")

        src = Path(path)
        if not src.exists():
            return MagicMock(returncode=1, stderr=b"Directory not found")

        dest = base_path / "Tool" / "trash" / src.name
        dest.parent.mkdir(parents=True, exist_ok=True)
        src.rename(dest)
        return MagicMock(returncode=0)

    async def mock_restore_result(settings, trash_path):
        """Resultファイルを実際にtrashから復元する"""
        src = Path(trash_path)
        if not src.exists():
            return MagicMock(returncode=1, stderr=b"Directory not found")

        dest = base_path / "Result" / src.name
        src.rename(dest)
        return MagicMock(returncode=0)

    async def mock_restore_tooldata(settings, trash_path):
        """ToolDataファイルを実際にtrashから復元する"""
        src = Path(trash_path)
        if not src.exists():
            return MagicMock(returncode=1, stderr=b"Directory not found")

        dest = base_path / "Tool" / src.name
        src.rename(dest)
        return MagicMock(returncode=0)

    return {
        "move_result_trash": mock_move_result,
        "move_tooldata_trash": mock_move_tooldata,
        "restore_result_trash": mock_restore_result,
        "restore_tooldata_trash": mock_restore_tooldata,
    }
