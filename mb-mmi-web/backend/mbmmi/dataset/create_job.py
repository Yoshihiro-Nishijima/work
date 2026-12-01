"""Dataset作成ジョブ管理モジュール"""

from __future__ import annotations

import logging
import time
import uuid
from enum import Enum, StrEnum
from typing import Callable

from anyio import Lock

from mbmmi.dataset.dataset_model import (
    AddDatasetSourceDataset,
    AddDatasetSourceResult,
)

logger = logging.getLogger(__name__)


class SourceNotFoundError(Exception):
    """ソースが見つからない例外"""

    def __init__(
        self,
        source_type: str,
        error_code: DatasetJobErrorCode,
        metadata: dict,
    ):
        """
        初期化

        Args:
            source_type: ソースタイプ (Result/Dataset)
            error_code: エラーコード
            metadata: エラーに関連するメタデータ
                - dataset_name: Dataset名 (Datasetの場合)
                - result_name: Result名 (Resultの場合)
                - recipe_name: レシピ名 (Resultの場合)
                - execution_date: 実行日時 (Resultの場合)
                - file_name: ファイル名 (ファイル欠落の場合)
        """
        self.source_type = source_type
        self.error_code = error_code
        self.metadata = metadata
        super().__init__(f"{error_code}: {metadata}")


class DatasetJobStatus(str, Enum):
    """Datasetジョブステータス"""

    PROCESSING = "PROCESSING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"
    CANCELED = "CANCELED"


class DatasetJobErrorCode(str, Enum):
    # ユーザが対処可能なエラー
    SOURCE_NOT_FOUND = "SOURCE_NOT_FOUND"
    SOURCE_IN_DELETION_QUEUE = "SOURCE_IN_DELETION_QUEUE"
    SOURCE_DELETED_DURING_CREATION = "SOURCE_DELETED_DURING_CREATION"
    SCHEMA_INCOMPATIBLE = "SCHEMA_INCOMPATIBLE"

    # システムエラー
    OTHER = "OTHER"


class JobType(StrEnum):
    """ジョブタイプ"""

    ADD = "ADD"
    COPY = "COPY"


class JobStage(StrEnum):
    """ジョブステージ"""

    VALIDATION = "VALIDATION"
    IMPORT = "IMPORT"
    INDEXING = "INDEXING"
    COPY = "COPY"
    DB_REGISTRATION = "DB_REGISTRATION"


class DatasetCreateJob:
    """
    Dataset作成ジョブ

    Attributes:
        job_id: ジョブID (dataset_id)
        job_type: ジョブタイプ (ADD/COPY)
        dataset_type: Datasetタイプ
        dataset_name: Dataset名
        status: ジョブステータス
        stage: 現在のステージ
        progress: 進捗率 (0-100)
        is_cancelled: キャンセルフラグ
        error: エラーメッセージ (失敗時)
        sources: ソース情報 (ADDジョブのみ)
        source_dataset_type: コピー元Datasetタイプ (COPYジョブのみ)
        source_dataset_name: コピー元Dataset名 (COPYジョブのみ)
        last_progress_check: 最終進捗確認時刻 (Unix timestamp)
        completed_at: ジョブ完了時刻 (Unix timestamp, 完了前はNone)
    """

    def __init__(
        self,
        job_type: JobType,
        dataset_type: str,
        dataset_name: str,
        sources: list[AddDatasetSourceResult | AddDatasetSourceDataset] | None = None,
        source_dataset_type: str | None = None,
        source_dataset_name: str | None = None,
        job_id: str | None = None,
    ):
        self.job_id = job_id or str(uuid.uuid4())
        self.job_type = job_type
        self.dataset_type = dataset_type
        self.dataset_name = dataset_name
        self.status = DatasetJobStatus.PROCESSING
        self.stage = JobStage.VALIDATION
        self.progress = 0
        self.is_cancelled = False
        self.error_code = None
        self.source_type: str | None = None
        self.metadata: dict | None = None
        self.sources = sources or []
        self.source_dataset_type = source_dataset_type
        self.source_dataset_name = source_dataset_name
        self.last_progress_check = time.time()
        self.completed_at: float | None = None


class JobRegistry:
    """
    ジョブレジストリ (インメモリ管理)

    スレッドセーフなジョブ状態管理
    """

    def __init__(self):
        self._jobs: dict[str, DatasetCreateJob] = {}
        self._lock = Lock()

    def _set_job_failed(self, job: DatasetCreateJob, error: str) -> None:
        """ジョブをFAILED状態に設定 (プライベートメソッド)"""
        job.status = DatasetJobStatus.FAILED
        job.error = error

    async def _with_lock(
        self, job_id: str, operation: Callable[[DatasetCreateJob], None]
    ) -> None:
        """ロックを取得して操作を実行 (プライベートメソッド)"""
        async with self._lock:
            job = self._jobs.get(job_id)
            if job is not None:
                try:
                    operation(job)
                except Exception as e:
                    logger.exception(f"Failed operation on job {job_id}")
                    self._set_job_failed(job, str(e))

    async def _get_job_locked(self, job_id: str) -> DatasetCreateJob | None:
        """ロックを取得してジョブを取得 (プライベートメソッド)"""
        async with self._lock:
            return self._jobs.get(job_id)

    async def register(self, job: DatasetCreateJob) -> None:
        """
        ジョブを登録

        Args:
            job: 登録するジョブ
        """
        try:
            async with self._lock:
                self._jobs[job.job_id] = job
        except Exception as e:
            logger.exception(f"Failed to register job {job.job_id}")
            self._set_job_failed(job, str(e))

    async def get(self, job_id: str) -> DatasetCreateJob | None:
        """
        ジョブを取得

        Args:
            job_id: ジョブID

        Returns:
            ジョブ情報 (存在しない場合はNone)
        """
        try:
            return await self._get_job_locked(job_id)
        except Exception:
            logger.exception(f"Failed to get job {job_id}")
            raise

    async def update_status(
        self,
        job_id: str,
        status: DatasetJobStatus,
        error_code: DatasetJobErrorCode | None = None,
        source_type: str | None = None,
        metadata: dict | None = None,
    ) -> None:
        """
        ジョブステータスを更新

        Args:
            job_id: ジョブID
            status: 新しいステータス
            error_code: エラーコード (失敗時)
            source_type: ソースタイプ (失敗時)
            metadata: エラーメタデータ (失敗時)
        """

        def operation(job):
            job.status = status
            if error_code:
                job.error_code = error_code
            if source_type:
                job.source_type = source_type
            if metadata:
                job.metadata = metadata
            # 終了状態になった場合、完了時刻を記録
            if status in (
                DatasetJobStatus.COMPLETED,
                DatasetJobStatus.FAILED,
                DatasetJobStatus.CANCELED,
            ):
                job.completed_at = time.time()

        await self._with_lock(job_id, operation)

    async def update_progress(
        self,
        job_id: str,
        stage: JobStage,
        progress: int,
    ) -> None:
        """
        ジョブ進捗を更新

        Args:
            job_id: ジョブID
            stage: 現在のステージ
            progress: 進捗率 (0-100)
        """

        def operation(job):
            job.stage = stage
            job.progress = progress

        await self._with_lock(job_id, operation)

    async def cancel(self, job_id: str) -> bool:
        """
        ジョブをキャンセル

        Args:
            job_id: ジョブID

        Returns:
            キャンセル成功したかどうか
        """
        async with self._lock:
            job = self._jobs.get(job_id)
            if not (job and job.status == DatasetJobStatus.PROCESSING):
                return False
            try:
                job.is_cancelled = True
            except Exception as e:
                logger.exception(f"Failed to cancel job {job_id}")
                self._set_job_failed(job, str(e))
                return False
            return True

    async def remove(self, job_id: str) -> None:
        """
        ジョブを削除

        Args:
            job_id: ジョブID
        """
        async with self._lock:
            self._jobs.pop(job_id, None)

    async def update_last_progress_check(self, job_id: str) -> None:
        """
        最終進捗確認時刻を更新

        Args:
            job_id: ジョブID
        """

        def operation(job):
            job.last_progress_check = time.time()

        await self._with_lock(job_id, operation)

    async def get_all_processing_jobs(self) -> list[DatasetCreateJob]:
        """
        全てのPROCESSING状態のジョブを取得

        Returns:
            PROCESSING状態のジョブリスト
        """
        async with self._lock:
            return [
                job
                for job in self._jobs.values()
                if job.status == DatasetJobStatus.PROCESSING
            ]

    async def is_dataset_processing(self, dataset_type: str, dataset_name: str) -> bool:
        """
        指定されたDatasetが実行中ジョブに含まれているかチェック

        Args:
            dataset_type: Datasetタイプ
            dataset_name: Dataset名

        Returns:
            実行中の場合True、それ以外False
        """
        async with self._lock:
            return any(
                job.dataset_type == dataset_type
                and job.dataset_name == dataset_name
                and job.status == DatasetJobStatus.PROCESSING
                for job in self._jobs.values()
            )

    async def get_all_completed_jobs(self) -> list[DatasetCreateJob]:
        """
        全ての完了状態 (COMPLETED/FAILED/CANCELED) のジョブを取得

        Returns:
            完了状態のジョブリスト
        """
        async with self._lock:
            return [
                job
                for job in self._jobs.values()
                if job.status
                in (
                    DatasetJobStatus.COMPLETED,
                    DatasetJobStatus.FAILED,
                    DatasetJobStatus.CANCELED,
                )
            ]


# グローバルジョブレジストリインスタンス
_job_registry: JobRegistry | None = None


def get_job_registry() -> JobRegistry:
    """
    ジョブレジストリのシングルトンインスタンスを取得

    Returns:
        ジョブレジストリ
    """
    global _job_registry
    if _job_registry is None:
        _job_registry = JobRegistry()
    return _job_registry


async def execute_add_job(job: DatasetCreateJob, registry: JobRegistry) -> None:
    """
    ADDジョブをバックグラウンドで実行

    Args:
        job: 実行するジョブ
        registry: ジョブレジストリ
    """
    from mbmmi.dataset.add_job_processor import AddJobProcessor

    processor = AddJobProcessor(job, registry)
    await processor.execute()


async def execute_copy_job(job: DatasetCreateJob, registry: JobRegistry) -> None:
    """
    COPYジョブをバックグラウンドで実行

    Args:
        job: 実行するジョブ
        registry: ジョブレジストリ
    """
    from mbmmi.dataset.copy_job_processor import CopyJobProcessor

    processor = CopyJobProcessor(job, registry)
    await processor.execute()
