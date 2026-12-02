import hashlib
import logging
import sqlite3
import threading
import time
import uuid
from dataclasses import dataclass, field
from pathlib import Path
from typing import Literal

import anyio
from sqlalchemy import func, select
from sqlalchemy.engine import Engine
from sqlalchemy.pool import NullPool

from mbmmi.db import create_engine_readonly
from mbmmi.env import get_settings
from mbmmi.result.image import Defect

logger = logging.getLogger(__name__)

SNAPSHOT_SCHEMA_VERSION = "1"
FEATURE_TYPE = "histogram"
JOB_RETENTION_SEC = 3600
COPY_BATCH_SIZE = 20_000
SNAPSHOT_COLUMNS = (
    "defectId",
    "abnormality",
    "sizeX",
    "sizeY",
    "gray",
    "grayDiff",
    "area",
    "mFOVno",
    "sFOVno",
    "chipX",
    "chipY",
    "coordX",
    "coordY",
    "defectClass",
)


class InvalidResultNameError(ValueError):
    pass


class HistogramSnapshotNotFoundError(LookupError):
    pass


class HistogramSnapshotNotReadyError(RuntimeError):
    pass


class HistogramSnapshotExpiredError(HistogramSnapshotNotFoundError):
    pass


class HistogramSnapshotCancelledError(Exception):
    pass


@dataclass(frozen=True)
class ResultSource:
    result_name: str
    result_path: Path
    database_path: Path
    fingerprint: str


@dataclass
class SnapshotSet:
    snapshot_set_id: str
    result_path: Path
    fingerprint: str


@dataclass
class HistogramSnapshot:
    snapshot_id: str
    snapshot_set_id: str
    feature_type: str
    schema_version: str
    database_path: Path
    created_at: float
    last_accessed_at: float
    active_uses: set[str] = field(default_factory=set)


@dataclass
class HistogramSnapshotJob:
    job_id: str
    snapshot_set_id: str
    source: ResultSource
    status: Literal["PROCESSING", "COMPLETED", "FAILED", "CANCELED"] = "PROCESSING"
    stage: Literal["VALIDATION", "COPYING", "FINALIZING"] | None = "VALIDATION"
    progress: int | None = 0
    error: dict[str, str] | None = None
    snapshot_id: str | None = None
    cancel_requested: bool = False
    run_started: bool = False
    created_at: float = field(default_factory=time.time)
    completed_at: float | None = None


@dataclass(frozen=True)
class SnapshotReadyPreparation:
    snapshot_id: str
    kind: Literal["ready"] = "ready"


@dataclass(frozen=True)
class SnapshotCreatingPreparation:
    job_id: str
    kind: Literal["creating"] = "creating"


SnapshotPreparation = SnapshotReadyPreparation | SnapshotCreatingPreparation


@dataclass(frozen=True)
class SnapshotUseHandle:
    snapshot_id: str
    use_id: str
    database_path: Path


class HistogramSnapshotManager:
    def __init__(self, settings_factory=get_settings):
        self._settings_factory = settings_factory
        self._lock = threading.RLock()
        self._snapshot_sets: dict[str, SnapshotSet] = {}
        self._snapshot_set_keys: dict[tuple[str, str], str] = {}
        self._snapshots: dict[str, HistogramSnapshot] = {}
        self._jobs: dict[str, HistogramSnapshotJob] = {}
        self._job_snapshots: dict[str, tuple[str, str]] = {}
        self._pending_jobs: dict[tuple[str, str, str], str] = {}

    def resolve_result_source(self, result_name: str) -> ResultSource:
        if (
            not result_name
            or result_name in {".", ".."}
            or "/" in result_name
            or "\\" in result_name
            or "\x00" in result_name
        ):
            raise InvalidResultNameError("resultName must be a Result name.")

        settings = self._settings_factory()
        root = Path(settings.result_dir).resolve(strict=True)
        try:
            result_path = Path(settings.result_path(result_name)).resolve(strict=True)
        except FileNotFoundError as exc:
            raise HistogramSnapshotNotFoundError("Result was not found.") from exc

        if not result_path.is_relative_to(root) or result_path == root:
            raise InvalidResultNameError(
                "Resolved Result path is outside the Result root."
            )

        try:
            database_path = Path(
                settings.result_path(result_name).images_db()
            ).resolve(strict=True)
        except FileNotFoundError as exc:
            raise HistogramSnapshotNotFoundError(
                "Result images.db was not found."
            ) from exc

        if (
            not database_path.is_file()
            or not database_path.is_relative_to(result_path)
            or not database_path.is_relative_to(root)
        ):
            raise InvalidResultNameError(
                "Resolved images.db path is outside the Result directory."
            )

        stat = database_path.stat()
        fingerprint_source = (
            f"{result_path}\0{stat.st_dev}\0{stat.st_ino}\0"
            f"{stat.st_size}\0{stat.st_mtime_ns}"
        )
        fingerprint = hashlib.sha256(fingerprint_source.encode()).hexdigest()
        return ResultSource(result_name, result_path, database_path, fingerprint)

    def prepare(
        self, result_name: str, force_refresh: bool = False
    ) -> tuple[SnapshotPreparation, str]:
        source = self.resolve_result_source(result_name)
        now = time.time()
        set_key = (str(source.result_path), source.fingerprint)
        with self._lock:
            snapshot_set_id = self._snapshot_set_keys.get(set_key)
            if snapshot_set_id is None:
                snapshot_set_id = uuid.uuid4().hex
                self._snapshot_set_keys[set_key] = snapshot_set_id
                self._snapshot_sets[snapshot_set_id] = SnapshotSet(
                    snapshot_set_id, source.result_path, source.fingerprint
                )

            pending_key = (
                snapshot_set_id,
                FEATURE_TYPE,
                SNAPSHOT_SCHEMA_VERSION,
            )
            pending_job_id = self._pending_jobs.get(pending_key)
            if pending_job_id is not None:
                pending_job = self._jobs.get(pending_job_id)
                if pending_job is not None and pending_job.status == "PROCESSING":
                    return (
                        SnapshotCreatingPreparation(job_id=pending_job_id),
                        snapshot_set_id,
                    )
                self._pending_jobs.pop(pending_key, None)

            if not force_refresh:
                ttl_sec = (
                    self._settings_factory().analysis_viewer_snapshot_idle_ttl_sec
                )
                available = sorted(
                    (
                        snapshot
                        for snapshot in self._snapshots.values()
                        if snapshot.snapshot_set_id == snapshot_set_id
                        and snapshot.feature_type == FEATURE_TYPE
                        and snapshot.schema_version == SNAPSHOT_SCHEMA_VERSION
                    ),
                    key=lambda snapshot: snapshot.created_at,
                    reverse=True,
                )
                for snapshot in available:
                    if (
                        now - snapshot.last_accessed_at <= ttl_sec
                        and snapshot.database_path.is_file()
                    ):
                        snapshot.last_accessed_at = now
                        return (
                            SnapshotReadyPreparation(
                                snapshot_id=snapshot.snapshot_id
                            ),
                            snapshot_set_id,
                        )

            job_id = uuid.uuid4().hex
            job = HistogramSnapshotJob(job_id, snapshot_set_id, source)
            self._jobs[job_id] = job
            self._pending_jobs[pending_key] = job_id
            return SnapshotCreatingPreparation(job_id=job_id), snapshot_set_id

    async def run_job(self, job_id: str) -> None:
        await anyio.to_thread.run_sync(self._run_job_sync, job_id)

    def _run_job_sync(self, job_id: str) -> None:
        with self._lock:
            job = self._jobs.get(job_id)
            if (
                job is None
                or job.status != "PROCESSING"
                or job.run_started
            ):
                return
            job.run_started = True

        temporary_path: Path | None = None
        try:
            with self._lock:
                if job.cancel_requested:
                    self._finish_canceled(job)
                    return
                job.stage = "COPYING"
                job.progress = 0

            snapshot_dir = self._snapshot_dir()
            snapshot_dir.mkdir(parents=True, exist_ok=True)
            snapshot_id = uuid.uuid4().hex
            final_path = snapshot_dir / f"snapshot-{snapshot_id}.sqlite3"
            temporary_path = snapshot_dir / f"building-{job_id}.sqlite3"
            self._copy_source_database(job, temporary_path)
            if self._is_cancel_requested(job):
                raise HistogramSnapshotCancelledError

            current_source = self.resolve_result_source(job.source.result_name)
            if current_source.fingerprint != job.source.fingerprint:
                raise RuntimeError("Result source changed during snapshot creation.")

            with self._lock:
                job.stage = "FINALIZING"
                job.progress = 90
            temporary_path.replace(final_path)
            now = time.time()
            with self._lock:
                if job.cancel_requested:
                    final_path.unlink(missing_ok=True)
                    self._finish_canceled(job)
                    return
                snapshot = HistogramSnapshot(
                    snapshot_id=snapshot_id,
                    snapshot_set_id=job.snapshot_set_id,
                    feature_type=FEATURE_TYPE,
                    schema_version=SNAPSHOT_SCHEMA_VERSION,
                    database_path=final_path,
                    created_at=now,
                    last_accessed_at=now,
                )
                self._snapshots[snapshot_id] = snapshot
                job.snapshot_id = snapshot_id
                self._job_snapshots[job.job_id] = (
                    snapshot.snapshot_set_id,
                    snapshot.snapshot_id,
                )
                job.status = "COMPLETED"
                job.stage = "FINALIZING"
                job.progress = 100
                job.completed_at = now
                self._clear_pending(job)
        except HistogramSnapshotCancelledError:
            if temporary_path is not None:
                temporary_path.unlink(missing_ok=True)
            with self._lock:
                self._finish_canceled(job)
        except Exception:
            if temporary_path is not None:
                temporary_path.unlink(missing_ok=True)
            logger.exception(
                "Histogram snapshot creation failed resultName=%s jobId=%s",
                job.source.result_name,
                job_id,
            )
            with self._lock:
                job.status = "FAILED"
                job.stage = None
                job.progress = None
                job.error = {
                    "code": "SNAPSHOT_CREATION_FAILED",
                    "message": "Histogram snapshot creation failed.",
                }
                job.completed_at = time.time()
                self._clear_pending(job)

    def _copy_source_database(
        self, job: HistogramSnapshotJob, destination_path: Path
    ) -> None:
        source_engine: Engine = create_engine_readonly(
            job.source.database_path, poolclass=NullPool
        )
        columns = [Defect.__table__.c[column] for column in SNAPSHOT_COLUMNS]
        placeholders = ", ".join("?" for _ in SNAPSHOT_COLUMNS)
        quoted_columns = ", ".join(f'"{column}"' for column in SNAPSHOT_COLUMNS)
        table_name = Defect.__table__.name
        total_rows = 0
        try:
            with source_engine.connect() as source_connection:
                total_rows = source_connection.execute(
                    select(func.count()).select_from(Defect.__table__)
                ).scalar_one()
                result = source_connection.execution_options(
                    stream_results=True
                ).execute(select(*columns))
                with sqlite3.connect(destination_path) as destination:
                    destination.execute(
                        f"CREATE TABLE {table_name} "
                        f"({', '.join(self._sqlite_column_definitions())})"
                    )
                    insert_sql = (
                        f"INSERT INTO {table_name} ({quoted_columns}) "
                        f"VALUES ({placeholders})"
                    )
                    while True:
                        if self._is_cancel_requested(job):
                            raise HistogramSnapshotCancelledError
                        rows = result.fetchmany(COPY_BATCH_SIZE)
                        if not rows:
                            break
                        destination.executemany(insert_sql, rows)
                        copied = destination.total_changes
                        with self._lock:
                            job.progress = (
                                min(85, int(copied * 85 / total_rows))
                                if total_rows
                                else 85
                            )
                    destination.commit()
        finally:
            source_engine.dispose()

    @staticmethod
    def _sqlite_column_definitions() -> list[str]:
        integer_columns = {
            "defectId",
            "mFOVno",
            "sFOVno",
            "chipX",
            "chipY",
            "defectClass",
        }
        return [
            f'"{column}" {"INTEGER" if column in integer_columns else "REAL"}'
            for column in SNAPSHOT_COLUMNS
        ]

    def _is_cancel_requested(self, job: HistogramSnapshotJob) -> bool:
        with self._lock:
            return job.cancel_requested

    def _finish_canceled(self, job: HistogramSnapshotJob) -> None:
        job.status = "CANCELED"
        job.stage = None
        job.progress = None
        job.completed_at = time.time()
        self._clear_pending(job)

    def _clear_pending(self, job: HistogramSnapshotJob) -> None:
        key = (job.snapshot_set_id, FEATURE_TYPE, SNAPSHOT_SCHEMA_VERSION)
        if self._pending_jobs.get(key) == job.job_id:
            self._pending_jobs.pop(key, None)

    def get_job_progress(self, job_id: str) -> dict[str, object] | None:
        with self._lock:
            job = self._jobs.get(job_id)
            if job is None:
                return None
            return {
                "jobId": job.job_id,
                "status": job.status,
                "stage": job.stage,
                "progress": job.progress,
                "error": job.error,
            }

    def get_snapshot_for_job(self, job_id: str) -> tuple[str, str]:
        with self._lock:
            job = self._jobs.get(job_id)
            reference = self._job_snapshots.get(job_id)
            if job is None and reference is None:
                raise HistogramSnapshotNotFoundError("Snapshot job was not found.")
            if reference is None and job is not None and job.status != "COMPLETED":
                raise HistogramSnapshotNotReadyError("Snapshot job is not completed.")
            if reference is None:
                raise HistogramSnapshotNotFoundError("Snapshot job was not found.")
            snapshot = self._get_snapshot_locked(reference[1])
            snapshot.last_accessed_at = time.time()
            return reference

    def begin_snapshot_use(
        self, snapshot_set_id: str, snapshot_id: str
    ) -> SnapshotUseHandle:
        with self._lock:
            snapshot = self._get_snapshot_locked(snapshot_id)
            if snapshot.snapshot_set_id != snapshot_set_id:
                raise HistogramSnapshotNotFoundError(
                    "Histogram snapshot was not found."
                )
            use_id = uuid.uuid4().hex
            snapshot.active_uses.add(use_id)
            snapshot.last_accessed_at = time.time()
            return SnapshotUseHandle(snapshot_id, use_id, snapshot.database_path)

    def end_snapshot_use(self, handle: SnapshotUseHandle) -> None:
        with self._lock:
            snapshot = self._snapshots.get(handle.snapshot_id)
            if snapshot is not None:
                snapshot.active_uses.discard(handle.use_id)

    def cancel_job(self, job_id: str) -> bool:
        with self._lock:
            job = self._jobs.get(job_id)
            if job is None or job.status != "PROCESSING":
                return False
            job.cancel_requested = True
            return True

    def startup_cleanup(self) -> None:
        snapshot_dir = self._snapshot_dir()
        snapshot_dir.mkdir(parents=True, exist_ok=True)
        for path in snapshot_dir.iterdir():
            if path.is_file() and (
                path.name.startswith("snapshot-")
                or path.name.startswith("building-")
            ):
                path.unlink()

    def cleanup(self) -> None:
        now = time.time()
        ttl = self._settings_factory().analysis_viewer_snapshot_idle_ttl_sec
        with self._lock:
            expired = [
                snapshot_id
                for snapshot_id, snapshot in self._snapshots.items()
                if not snapshot.active_uses
                and snapshot.last_accessed_at + ttl < now
            ]
            for snapshot_id in expired:
                snapshot = self._snapshots.pop(snapshot_id)
                try:
                    snapshot.database_path.unlink(missing_ok=True)
                except OSError:
                    logger.exception(
                        "Histogram snapshot cleanup failed snapshotId=%s",
                        snapshot_id,
                    )
                    self._snapshots[snapshot_id] = snapshot
            existing_snapshot_ids = set(self._snapshots)
            for job_id, (_snapshot_set_id, snapshot_id) in list(
                self._job_snapshots.items()
            ):
                if snapshot_id not in existing_snapshot_ids:
                    self._job_snapshots.pop(job_id, None)

            active_sets = {
                snapshot.snapshot_set_id for snapshot in self._snapshots.values()
            }
            active_sets.update(
                job.snapshot_set_id
                for job in self._jobs.values()
                if job.status == "PROCESSING"
            )
            for snapshot_set_id, snapshot_set in list(self._snapshot_sets.items()):
                if snapshot_set_id not in active_sets:
                    self._snapshot_sets.pop(snapshot_set_id)
                    self._snapshot_set_keys.pop(
                        (str(snapshot_set.result_path), snapshot_set.fingerprint), None
                    )

            stale_jobs = [
                job_id
                for job_id, job in self._jobs.items()
                if job.status != "PROCESSING"
                and job.completed_at is not None
                and job.completed_at + JOB_RETENTION_SEC < now
            ]
            for job_id in stale_jobs:
                self._jobs.pop(job_id, None)

    def _get_snapshot_locked(self, snapshot_id: str) -> HistogramSnapshot:
        snapshot = self._snapshots.get(snapshot_id)
        if snapshot is None:
            raise HistogramSnapshotNotFoundError("Histogram snapshot was not found.")
        ttl = self._settings_factory().analysis_viewer_snapshot_idle_ttl_sec
        if snapshot.last_accessed_at + ttl < time.time():
            raise HistogramSnapshotExpiredError("Histogram snapshot has expired.")
        if not snapshot.database_path.is_file():
            self._snapshots.pop(snapshot_id, None)
            for job_id, (_snapshot_set_id, linked_snapshot_id) in list(
                self._job_snapshots.items()
            ):
                if linked_snapshot_id == snapshot_id:
                    self._job_snapshots.pop(job_id, None)
            raise HistogramSnapshotNotFoundError("Histogram snapshot was not found.")
        return snapshot

    def _snapshot_dir(self) -> Path:
        return Path(self._settings_factory().tmp_path) / "analysis-viewer-histogram"


_manager = HistogramSnapshotManager()


def get_histogram_snapshot_manager() -> HistogramSnapshotManager:
    return _manager
