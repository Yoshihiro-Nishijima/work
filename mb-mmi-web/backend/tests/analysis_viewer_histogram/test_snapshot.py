import sqlite3
import threading
from concurrent.futures import ThreadPoolExecutor

import pytest
from sqlalchemy import create_engine, select

from mbmmi.analysis_viewer_histogram.models import (
    AnalysisViewerHistogramRequest,
    HistogramSnapshotReadyResponse,
)
from mbmmi.analysis_viewer_histogram.service import AnalysisViewerHistogramService
from mbmmi.analysis_viewer_histogram.snapshot import (
    HistogramSnapshotManager,
    HistogramSnapshotNotFoundError,
    InvalidResultNameError,
)
from mbmmi.result.image import Defect

pytestmark = pytest.mark.anyio


async def test_prepare_job_builds_reusable_snapshot_and_reference(
    snapshot_settings, histogram_result_factory
):
    settings = snapshot_settings
    histogram_result_factory(settings)
    manager = HistogramSnapshotManager(lambda: settings)

    preparation, snapshot_set_id = manager.prepare("result-a")
    assert preparation.kind == "creating"
    assert preparation.job_id is not None
    await manager.run_job(preparation.job_id)

    reference = manager.get_snapshot_for_job(preparation.job_id)
    assert reference[0] == snapshot_set_id
    snapshot_path = manager._snapshots[reference[1]].database_path
    engine = create_engine(f"sqlite:///{snapshot_path}")
    with engine.connect() as connection:
        assert connection.execute(
            select(Defect.__table__.c.defectId).order_by(
                Defect.__table__.c.defectId
            )
        ).scalars().all() == [1, 2]
    engine.dispose()

    reused, reused_set_id = manager.prepare("result-a")
    assert reused.kind == "ready"
    assert reused.snapshot_id == reference[1]
    assert reused_set_id == snapshot_set_id
    assert HistogramSnapshotReadyResponse(
        kind="ready",
        snapshot={
            "snapshotSetId": reused_set_id,
            "snapshotId": reused.snapshot_id,
        },
    ).model_dump(mode="json") == {
        "kind": "ready",
        "snapshot": {
            "snapshotSetId": reused_set_id,
            "snapshotId": reused.snapshot_id,
        },
    }


async def test_same_source_joins_pending_job_even_when_force_refresh(
    snapshot_settings, histogram_result_factory
):
    settings = snapshot_settings
    histogram_result_factory(settings)
    manager = HistogramSnapshotManager(lambda: settings)

    first, _ = manager.prepare("result-a")
    second, _ = manager.prepare("result-a", force_refresh=True)

    assert first.job_id == second.job_id


def test_duplicate_background_tasks_run_snapshot_job_once(
    snapshot_settings, histogram_result_factory, monkeypatch
):
    settings = snapshot_settings
    histogram_result_factory(settings)
    manager = HistogramSnapshotManager(lambda: settings)
    preparation, _ = manager.prepare("result-a")
    assert preparation.job_id is not None
    copy_started = threading.Event()
    allow_copy_to_finish = threading.Event()
    copy_count = 0

    def copy_database(_job, destination_path):
        nonlocal copy_count
        copy_count += 1
        with sqlite3.connect(destination_path):
            pass
        copy_started.set()
        assert allow_copy_to_finish.wait(timeout=5)

    monkeypatch.setattr(manager, "_copy_source_database", copy_database)
    with ThreadPoolExecutor(max_workers=2) as executor:
        first = executor.submit(manager._run_job_sync, preparation.job_id)
        assert copy_started.wait(timeout=5)
        second = executor.submit(manager._run_job_sync, preparation.job_id)
        second.result(timeout=5)
        allow_copy_to_finish.set()
        first.result(timeout=5)

    assert copy_count == 1
    progress = manager.get_job_progress(preparation.job_id)
    assert progress is not None
    assert progress["status"] == "COMPLETED"


async def test_force_refresh_keeps_previous_snapshot_until_cleanup(
    snapshot_settings, histogram_result_factory
):
    settings = snapshot_settings
    histogram_result_factory(settings)
    manager = HistogramSnapshotManager(lambda: settings)

    initial, _ = manager.prepare("result-a")
    assert initial.job_id is not None
    await manager.run_job(initial.job_id)
    first_reference = manager.get_snapshot_for_job(initial.job_id)
    first_path = manager._snapshots[first_reference[1]].database_path

    refreshed, _ = manager.prepare("result-a", force_refresh=True)
    assert refreshed.kind == "creating"
    assert refreshed.job_id is not None
    assert first_path.is_file()
    await manager.run_job(refreshed.job_id)

    second_reference = manager.get_snapshot_for_job(refreshed.job_id)
    assert second_reference[1] != first_reference[1]
    assert first_path.is_file()


async def test_cancel_marks_job_canceled_without_creating_snapshot(
    snapshot_settings, histogram_result_factory
):
    settings = snapshot_settings
    histogram_result_factory(settings)
    manager = HistogramSnapshotManager(lambda: settings)
    preparation, _ = manager.prepare("result-a")
    assert preparation.job_id is not None

    assert manager.cancel_job(preparation.job_id)
    await manager.run_job(preparation.job_id)

    progress = manager.get_job_progress(preparation.job_id)
    assert progress is not None
    assert progress["status"] == "CANCELED"
    assert manager._snapshots == {}


async def test_job_snapshot_reference_survives_job_retention_until_snapshot_expiry(
    snapshot_settings, histogram_result_factory
):
    settings = snapshot_settings
    histogram_result_factory(settings)
    manager = HistogramSnapshotManager(lambda: settings)
    preparation, _ = manager.prepare("result-a")
    assert preparation.job_id is not None
    await manager.run_job(preparation.job_id)
    reference = manager.get_snapshot_for_job(preparation.job_id)

    manager._jobs[preparation.job_id].completed_at = 0
    manager.cleanup()

    assert preparation.job_id not in manager._jobs
    assert manager.get_snapshot_for_job(preparation.job_id) == reference


async def test_cleanup_waits_until_active_snapshot_use_ends(
    snapshot_settings, histogram_result_factory
):
    settings = snapshot_settings
    histogram_result_factory(settings)
    manager = HistogramSnapshotManager(lambda: settings)
    preparation, _ = manager.prepare("result-a")
    assert preparation.job_id is not None
    await manager.run_job(preparation.job_id)
    _snapshot_set_id, snapshot_id = manager.get_snapshot_for_job(
        preparation.job_id
    )
    snapshot = manager._snapshots[snapshot_id]
    handle = manager.begin_snapshot_use(snapshot.snapshot_set_id, snapshot_id)
    snapshot.last_accessed_at = 0

    manager.cleanup()
    assert snapshot.database_path.is_file()

    manager.end_snapshot_use(handle)
    manager.cleanup()
    assert not snapshot.database_path.exists()


async def test_result_name_rejects_traversal_and_symlink_escape(
    snapshot_settings, tmp_path
):
    settings = snapshot_settings
    outside = tmp_path / "outside"
    outside.mkdir()
    (settings.result_dir / "linked").symlink_to(outside, target_is_directory=True)
    manager = HistogramSnapshotManager(lambda: settings)

    with pytest.raises(InvalidResultNameError):
        manager.resolve_result_source("../outside")
    with pytest.raises(InvalidResultNameError):
        manager.resolve_result_source("linked")


async def test_query_preserves_null_and_empty_category_semantics(
    snapshot_settings, histogram_result_factory
):
    settings = snapshot_settings
    histogram_result_factory(settings)
    manager = HistogramSnapshotManager(lambda: settings)
    preparation, snapshot_set_id = manager.prepare("result-a")
    assert preparation.job_id is not None
    await manager.run_job(preparation.job_id)
    reference = manager.get_snapshot_for_job(preparation.job_id)
    service = AnalysisViewerHistogramService(manager)

    unrestricted = service.calculate(
        reference[1],
        AnalysisViewerHistogramRequest(
            snapshotSetId=snapshot_set_id,
            snapshotId=reference[1],
            field="width",
            categoryConditions=None,
        ),
    )
    empty_categories = service.calculate(
        reference[1],
        AnalysisViewerHistogramRequest(
            snapshotSetId=snapshot_set_id,
            snapshotId=reference[1],
            field="width",
            categoryConditions=[],
        ),
    )

    assert unrestricted.matchedCount == 2
    assert empty_categories.matchedCount == 0
    assert empty_categories.counts == []


async def test_unknown_snapshot_is_not_usable(snapshot_settings):
    settings = snapshot_settings
    manager = HistogramSnapshotManager(lambda: settings)

    with pytest.raises(HistogramSnapshotNotFoundError):
        manager.begin_snapshot_use("unknown-set", "unknown-snapshot")
