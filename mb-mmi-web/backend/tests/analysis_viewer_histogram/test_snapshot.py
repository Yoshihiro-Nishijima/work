import pytest
from sqlalchemy import create_engine, insert, select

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
from mbmmi.result.path import ResultPath

pytestmark = pytest.mark.anyio


class TestSettings:
    def __init__(self, data_dir, tmp_dir):
        self.result_dir = data_dir / "Result"
        self.tmp_path = str(tmp_dir)
        self.analysis_viewer_snapshot_idle_ttl_sec = 21_600
        self.result_dir.mkdir(parents=True, exist_ok=True)
        tmp_dir.mkdir(parents=True, exist_ok=True)

    def result_path(self, name):
        return ResultPath(self.result_dir / name)


def _create_result(settings, name="result-a"):
    result_dir = settings.result_dir / name
    result_dir.mkdir(parents=True, exist_ok=True)
    engine = create_engine(f"sqlite:///{result_dir / 'images.db'}")
    Defect.__table__.create(engine)
    with engine.begin() as connection:
        connection.execute(
            insert(Defect.__table__),
            [
                {
                    "defectId": 1,
                    "chipX": 0,
                    "chipY": 0,
                    "coordX": 1.0,
                    "coordY": 2.0,
                    "abnormality": 1.0,
                    "defectClass": 1,
                    "mFOVno": 1,
                    "sFOVno": 1,
                    "defectNo": 1,
                    "sizeX": 10,
                    "sizeY": 20,
                    "area": 200,
                    "caughtBy": 0,
                    "topLeftX": 0,
                    "topLeftY": 0,
                    "bottomRightX": 10,
                    "bottomRightY": 20,
                    "gray": 30,
                    "grayDiff": 2,
                    "layers": [],
                },
                {
                    "defectId": 2,
                    "chipX": 0,
                    "chipY": 0,
                    "coordX": 3.0,
                    "coordY": 4.0,
                    "abnormality": 2.0,
                    "defectClass": 2,
                    "mFOVno": 1,
                    "sFOVno": 1,
                    "defectNo": 2,
                    "sizeX": 40,
                    "sizeY": 50,
                    "area": 2_000,
                    "caughtBy": 0,
                    "topLeftX": 0,
                    "topLeftY": 0,
                    "bottomRightX": 40,
                    "bottomRightY": 50,
                    "gray": 60,
                    "grayDiff": 3,
                    "layers": [],
                },
            ],
        )
    engine.dispose()
    return result_dir


async def test_prepare_job_builds_reusable_snapshot_and_reference(tmp_path):
    settings = TestSettings(tmp_path / "data", tmp_path / "tmp")
    _create_result(settings)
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


async def test_same_source_joins_pending_job_even_when_force_refresh(tmp_path):
    settings = TestSettings(tmp_path / "data", tmp_path / "tmp")
    _create_result(settings)
    manager = HistogramSnapshotManager(lambda: settings)

    first, _ = manager.prepare("result-a")
    second, _ = manager.prepare("result-a", force_refresh=True)

    assert first.job_id == second.job_id


async def test_job_snapshot_reference_survives_job_retention_until_snapshot_expiry(
    tmp_path,
):
    settings = TestSettings(tmp_path / "data", tmp_path / "tmp")
    _create_result(settings)
    manager = HistogramSnapshotManager(lambda: settings)
    preparation, _ = manager.prepare("result-a")
    assert preparation.job_id is not None
    await manager.run_job(preparation.job_id)
    reference = manager.get_snapshot_for_job(preparation.job_id)

    manager._jobs[preparation.job_id].completed_at = 0
    manager.cleanup()

    assert preparation.job_id not in manager._jobs
    assert manager.get_snapshot_for_job(preparation.job_id) == reference


async def test_result_name_rejects_traversal_and_symlink_escape(tmp_path):
    settings = TestSettings(tmp_path / "data", tmp_path / "tmp")
    outside = tmp_path / "outside"
    outside.mkdir()
    (settings.result_dir / "linked").symlink_to(outside, target_is_directory=True)
    manager = HistogramSnapshotManager(lambda: settings)

    with pytest.raises(InvalidResultNameError):
        manager.resolve_result_source("../outside")
    with pytest.raises(InvalidResultNameError):
        manager.resolve_result_source("linked")


async def test_query_preserves_null_and_empty_category_semantics(tmp_path):
    settings = TestSettings(tmp_path / "data", tmp_path / "tmp")
    _create_result(settings)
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
            field="width",
            categoryConditions=None,
        ),
    )
    empty_categories = service.calculate(
        reference[1],
        AnalysisViewerHistogramRequest(
            snapshotSetId=snapshot_set_id,
            field="width",
            categoryConditions=[],
        ),
    )

    assert unrestricted.matchedCount == 2
    assert empty_categories.matchedCount == 0
    assert empty_categories.counts == []


async def test_unknown_snapshot_is_not_usable(tmp_path):
    settings = TestSettings(tmp_path / "data", tmp_path / "tmp")
    manager = HistogramSnapshotManager(lambda: settings)

    with pytest.raises(HistogramSnapshotNotFoundError):
        manager.begin_snapshot_use("unknown-set", "unknown-snapshot")
