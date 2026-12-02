import logging

from fastapi import APIRouter, BackgroundTasks, HTTPException, status
from fastapi.responses import ORJSONResponse

from mbmmi.analysis_viewer_histogram.models import (
    AnalysisViewerHistogramRequest,
    HistogramSnapshotCreatingResponse,
    HistogramSnapshotGetResponse,
    HistogramSnapshotJobProgressResponse,
    HistogramSnapshotPreparationRequest,
    HistogramSnapshotPreparationResponse,
    HistogramSnapshotReadyResponse,
    HistogramSnapshotReference,
)
from mbmmi.analysis_viewer_histogram.service import AnalysisViewerHistogramService
from mbmmi.analysis_viewer_histogram.snapshot import (
    HistogramSnapshotManager,
    HistogramSnapshotNotFoundError,
    HistogramSnapshotNotReadyError,
    InvalidResultNameError,
    get_histogram_snapshot_manager,
)
from mbmmi.histogram.models import DefectHistogramResponse

router = APIRouter()
logger = logging.getLogger(__name__)


def _snapshot_manager() -> HistogramSnapshotManager:
    return get_histogram_snapshot_manager()


@router.post(
    "/histogram-snapshots",
    response_model=HistogramSnapshotPreparationResponse,
    responses={404: {"description": "Result not found"}},
)
async def prepare_histogram_snapshot(
    request: HistogramSnapshotPreparationRequest,
    background_tasks: BackgroundTasks,
):
    manager = _snapshot_manager()
    try:
        preparation, _snapshot_set_id = manager.prepare(
            request.resultName, request.forceRefresh
        )
    except InvalidResultNameError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)
        ) from exc
    except HistogramSnapshotNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc

    if preparation.kind == "ready":
        if preparation.snapshot_id is None:
            raise RuntimeError(
                "Ready snapshot preparation did not return a snapshotId."
            )
        return HistogramSnapshotReadyResponse(
            kind="ready",
            snapshot=HistogramSnapshotReference(
                snapshotSetId=_snapshot_set_id,
                snapshotId=preparation.snapshot_id,
            ),
        )
    if preparation.job_id is None:
        raise RuntimeError("Creating snapshot preparation did not return a jobId.")
    background_tasks.add_task(manager.run_job, preparation.job_id)
    return HistogramSnapshotCreatingResponse(
        kind="creating", jobId=preparation.job_id
    )


@router.get(
    "/histogram-snapshots/{job_id}/progress",
    response_model=HistogramSnapshotJobProgressResponse,
)
async def get_histogram_snapshot_progress(job_id: str):
    progress = _snapshot_manager().get_job_progress(job_id)
    if progress is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Snapshot job was not found."
        )
    return progress


@router.get(
    "/histogram-snapshots/jobs/{job_id}/snapshot",
    response_model=HistogramSnapshotGetResponse,
)
async def get_histogram_snapshot(job_id: str):
    try:
        snapshot_set_id, snapshot_id = _snapshot_manager().get_snapshot_for_job(job_id)
    except HistogramSnapshotNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc
    except HistogramSnapshotNotReadyError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail=str(exc)
        ) from exc
    return HistogramSnapshotGetResponse(
        snapshot=HistogramSnapshotReference(
            snapshotSetId=snapshot_set_id, snapshotId=snapshot_id
        )
    )


@router.post("/histogram-snapshots/{job_id}/cancel")
async def cancel_histogram_snapshot(job_id: str):
    if not _snapshot_manager().cancel_job(job_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Snapshot job was not found or is not processing.",
        )
    return ORJSONResponse("", status_code=status.HTTP_200_OK)


@router.post(
    "/histogram-snapshots/{snapshot_id}/histogram",
    response_model=DefectHistogramResponse,
    responses={
        404: {"description": "Snapshot not found or expired"},
        409: {"description": "Snapshot is not available"},
    },
)
async def get_analysis_viewer_histogram(
    snapshot_id: str, request: AnalysisViewerHistogramRequest
):
    try:
        result = AnalysisViewerHistogramService(_snapshot_manager()).calculate(
            snapshot_id, request
        )
        logger.info(
            "Analysis Viewer histogram snapshotId=%s field=%s matchedCount=%d "
            "numericValueCount=%d",
            snapshot_id,
            request.field,
            result.matchedCount,
            result.numericValueCount,
        )
        return result
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)
        ) from exc
    except HistogramSnapshotNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc
    except HistogramSnapshotNotReadyError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail=str(exc)
        ) from exc
    except Exception as exc:
        logger.exception(
            "Analysis Viewer histogram failed snapshotId=%s field=%s",
            snapshot_id,
            request.field,
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Histogram calculation failed.",
        ) from exc
