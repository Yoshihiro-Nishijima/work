from fastapi import FastAPI
from fastapi.testclient import TestClient

from mbmmi.analysis_viewer_histogram.snapshot import HistogramSnapshotManager
from webapp.routers.api import analysis_viewer_histogram


def _client(manager, monkeypatch):
    monkeypatch.setattr(
        analysis_viewer_histogram, "_snapshot_manager", lambda: manager
    )
    app = FastAPI()
    app.include_router(
        analysis_viewer_histogram.router,
        prefix="/api/analysis-viewer",
    )
    return TestClient(app)


def test_snapshot_prepare_progress_reference_and_histogram_query(
    snapshot_settings, histogram_result_factory, monkeypatch
):
    settings = snapshot_settings
    histogram_result_factory(settings)
    manager = HistogramSnapshotManager(lambda: settings)
    with _client(manager, monkeypatch) as client:
        prepared = client.post(
            "/api/analysis-viewer/histogram-snapshots",
            json={"resultName": "result-a"},
        )
        assert prepared.status_code == 200
        creating = prepared.json()
        assert set(creating) == {"kind", "jobId"}
        assert creating["kind"] == "creating"

        progress = client.get(
            f"/api/analysis-viewer/histogram-snapshots/{creating['jobId']}/progress"
        )
        assert progress.status_code == 200
        assert progress.json() == {
            "jobId": creating["jobId"],
            "status": "COMPLETED",
            "stage": "FINALIZING",
            "progress": 100,
            "error": None,
        }

        snapshot_job_api = (
            "/api/analysis-viewer/histogram-snapshots/jobs/"
            f"{creating['jobId']}/snapshot"
        )
        snapshot_response = client.get(snapshot_job_api)
        assert snapshot_response.status_code == 200
        snapshot = snapshot_response.json()["snapshot"]
        assert set(snapshot) == {"snapshotSetId", "snapshotId"}
        snapshot_api = (
            "/api/analysis-viewer/histogram-snapshots/"
            f"{snapshot['snapshotId']}/histogram"
        )

        ready = client.post(
            "/api/analysis-viewer/histogram-snapshots",
            json={"resultName": "result-a"},
        )
        assert ready.status_code == 200
        assert ready.json() == {
            "kind": "ready",
            "snapshot": {
                "snapshotSetId": snapshot["snapshotSetId"],
                "snapshotId": snapshot["snapshotId"],
            },
        }

        histogram = client.post(
            snapshot_api,
            json={
                "snapshotSetId": snapshot["snapshotSetId"],
                "snapshotId": snapshot["snapshotId"],
                "field": "width",
                "filterConditions": [],
                "categoryConditions": None,
                "sliderConditions": [],
            },
        )
        assert histogram.status_code == 200
        assert histogram.json()["matchedCount"] == 2

        no_categories = client.post(
            snapshot_api,
            json={
                "snapshotSetId": snapshot["snapshotSetId"],
                "snapshotId": snapshot["snapshotId"],
                "field": "width",
                "categoryConditions": [],
            },
        )
        assert no_categories.status_code == 200
        assert no_categories.json()["matchedCount"] == 0

        mismatched_snapshot_id = client.post(
            snapshot_api,
            json={
                "snapshotSetId": snapshot["snapshotSetId"],
                "snapshotId": "different-snapshot",
                "field": "width",
            },
        )
        assert mismatched_snapshot_id.status_code == 422


def test_snapshot_api_maps_invalid_and_missing_inputs(
    snapshot_settings, monkeypatch
):
    settings = snapshot_settings
    manager = HistogramSnapshotManager(lambda: settings)
    with _client(manager, monkeypatch) as client:
        invalid_name = client.post(
            "/api/analysis-viewer/histogram-snapshots",
            json={"resultName": "../outside"},
        )
        missing_result = client.post(
            "/api/analysis-viewer/histogram-snapshots",
            json={"resultName": "not-found"},
        )
        missing_job = client.get(
            "/api/analysis-viewer/histogram-snapshots/unknown/progress"
        )
        missing_snapshot = client.post(
            "/api/analysis-viewer/histogram-snapshots/unknown/histogram",
            json={
                "snapshotSetId": "unknown",
                "snapshotId": "unknown",
                "field": "width",
            },
        )
        invalid_query = client.post(
            "/api/analysis-viewer/histogram-snapshots/unknown/histogram",
            json={
                "snapshotSetId": "unknown",
                "snapshotId": "unknown",
                "field": "not-a-field",
            },
        )

    assert invalid_name.status_code == 422
    assert missing_result.status_code == 404
    assert missing_job.status_code == 404
    assert missing_snapshot.status_code == 404
    assert invalid_query.status_code == 422


def test_snapshot_api_returns_conflict_until_job_completes_and_supports_cancel(
    snapshot_settings, histogram_result_factory, monkeypatch
):
    settings = snapshot_settings
    histogram_result_factory(settings)
    manager = HistogramSnapshotManager(lambda: settings)
    preparation, _ = manager.prepare("result-a")
    assert preparation.job_id is not None

    with _client(manager, monkeypatch) as client:
        not_ready = client.get(
            "/api/analysis-viewer/histogram-snapshots/jobs/"
            f"{preparation.job_id}/snapshot"
        )
        canceled = client.post(
            "/api/analysis-viewer/histogram-snapshots/"
            f"{preparation.job_id}/cancel"
        )

    manager._run_job_sync(preparation.job_id)
    progress = manager.get_job_progress(preparation.job_id)

    assert not_ready.status_code == 409
    assert canceled.status_code == 200
    assert progress is not None
    assert progress["status"] == "CANCELED"
    with _client(manager, monkeypatch) as client:
        canceled_progress = client.get(
            "/api/analysis-viewer/histogram-snapshots/"
            f"{preparation.job_id}/progress"
        )
    assert canceled_progress.json() == {
        "jobId": preparation.job_id,
        "status": "CANCELED",
        "stage": None,
        "progress": None,
        "error": None,
    }


def test_snapshot_progress_contract_for_processing_and_failed_jobs(
    snapshot_settings, histogram_result_factory, monkeypatch
):
    settings = snapshot_settings
    histogram_result_factory(settings)
    manager = HistogramSnapshotManager(lambda: settings)
    preparation, _ = manager.prepare("result-a")
    assert preparation.kind == "creating"

    with _client(manager, monkeypatch) as client:
        processing = client.get(
            "/api/analysis-viewer/histogram-snapshots/"
            f"{preparation.job_id}/progress"
        )
    assert processing.json() == {
        "jobId": preparation.job_id,
        "status": "PROCESSING",
        "stage": "VALIDATION",
        "progress": 0,
        "error": None,
    }

    def fail_copy(_job, _destination_path):
        raise OSError("private failure detail")

    monkeypatch.setattr(manager, "_copy_source_database", fail_copy)
    manager._run_job_sync(preparation.job_id)
    with _client(manager, monkeypatch) as client:
        failed = client.get(
            "/api/analysis-viewer/histogram-snapshots/"
            f"{preparation.job_id}/progress"
        )
    assert failed.json() == {
        "jobId": preparation.job_id,
        "status": "FAILED",
        "stage": None,
        "progress": None,
        "error": {
            "code": "SNAPSHOT_CREATION_FAILED",
            "message": "Histogram snapshot creation failed.",
        },
    }
