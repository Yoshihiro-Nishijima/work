import copy
from http import HTTPStatus
from logging import getLogger
from typing import Annotated, TypedDict

import httpx
from fastapi import APIRouter, Depends, Path, Response
from fastapi.responses import ORJSONResponse
from mbmmi.db.query import SearchModel
from mbmmi.env import Settings, aget_settings
from mbmmi.training.job_info import JobProcessState
from mbmmi.training.parameter.request_training import (
    CentralRequestTrainingParameter,
    TrainingType,
)
from mbmmi.training.training_model import TrainingModelRecord

logger = getLogger(__name__)

router = APIRouter()
SettingsDep = Annotated[Settings, Depends(aget_settings)]


class TrainingParameter(TypedDict):
    """TrainingData,TrainingParameter表示用"""

    type: TrainingType
    modelName: str

    # Training Data
    executionDate: str
    jobType: str
    processTime: str
    images: int
    class_: str
    idw: str
    idp: str
    recipe: str
    comment: str
    resultName: str

    # Training Parameter D2D
    trainingCountType: str
    segmentsTrainingCountType: str
    trainingCount: int
    segmentsTrainingCount: int
    clipLimit: int
    blockSize: int
    sigmaColor: int
    sigmaSpace: int
    ratio: float
    numberOfSegments: int
    dummyRatio: int
    brightness: bool
    blur: bool
    zoom: bool
    segmentation: bool

    # Training Parameter D2DB
    iteration: int
    shadingCorrection: bool
    shadingLevel: int
    gaussFilter: bool
    gaussFilterLevel: int
    dyadic: bool


class TrainingProcessMonitorInfo(TypedDict):
    """JobMonitor部"""

    id: int
    status: str
    processState: str
    jobType: str
    modelName: str
    submitDate: int
    progress: float
    executionDate: int | None
    finishProspectDate: int | None


TrainingProcessMonitorPage = TypedDict(
    "ResultPage", {"total": int, "results": list[TrainingProcessMonitorInfo]}
)


class TrainingResponseStatus(TypedDict):
    """Training実行要求の応答ステータス"""

    status: str
    """応答ステータス"""
    details: str
    """応答の詳細"""


status_text_dict = {
    JobProcessState.QUEUED: {"status": "Queued", "processState": ""},
    JobProcessState.CREATING_LEARNING_DATA: {
        "status": "Running",
        "processState": "Create Learning Data",
    },
    JobProcessState.LEARNING: {"status": "Running", "processState": "Learning"},
}


@router.post(
    "/models/{training_type}/search",
    response_model=TrainingModelRecord,
    responses={
        200: {"description": "検索条件に合致したモデルの最新世代のリストを返す"},
        500: {
            "description": "検索失敗(学習APIサーバから正常応答が得られない、"
            "もしくは、不正な応答だった)"
        },
    },
)
def search_trainings(
    training_type: Annotated[TrainingType, Path(..., description="トレーニングタイプ")],
    search_model: SearchModel,
    *,
    settings: SettingsDep,
):
    """Modelリスト取得API
    学習APIのラッパー(latestだけ取得)

    **データソース**
        - 学習APIサーバ モデル検索API(/api/model/{training_type}/search)
    """
    try:
        response = httpx.post(
            f"{settings.training_api_origin}/api/models/{training_type}/search",
            json=search_model.model_dump(by_alias=True),
        )
        if response.status_code != HTTPStatus.OK:
            return Response(
                "Searching models failed.",
                HTTPStatus.INTERNAL_SERVER_ERROR,
                media_type="text/plain",
            )
        return ORJSONResponse(response.json())

    except Exception:
        logger.exception("Search models failed.")
        return Response(
            "Searching models failed.",
            HTTPStatus.INTERNAL_SERVER_ERROR,
            media_type="text/plain",
        )


@router.post("/job/search", response_model=TrainingProcessMonitorPage)
def search_jobs(
    search_model: SearchModel,
    *,
    settings: SettingsDep,
):
    """トレーニングジョブ一覧取得API
    学習AI-APIのラッパー

    Args:
        search_model (SearchModel | None): 取得条件 (ソートのみ対応)
        settings (SettingsDep): APP設定

    Returns:
        TrainingProcessMonitorPage: トレーニングジョブリスト
    """
    try:
        response = httpx.get(f"{settings.training_api_origin}/api/trainings")
        if response.status_code != HTTPStatus.OK:
            return Response(
                "Searching training jobs failed.",
                HTTPStatus.INTERNAL_SERVER_ERROR,
                media_type="text/plain",
            )
        jobs = [
            TrainingProcessMonitorInfo(
                id=job["id"],
                status=status_text_dict[job["processState"]]["status"],
                processState=status_text_dict[job["processState"]]["processState"],
                jobType=job["jobType"],
                modelName=job["modelName"],
                submitDate=job["submitDate"],
                progress=job["progress"],
                executionDate=job["executionDate"],
                finishProspectDate=job["finishProspectDate"],
            )
            for job in response.json()["results"]
            if job["processState"] in status_text_dict.keys()
        ]

        if search_model.sort:
            sort_list = copy.deepcopy(search_model.sort)
            sort_list.reverse()
            [
                jobs.sort(
                    key=lambda e: 0 if e[s.field] is None else e[s.field],
                    reverse=True if s.direction == "desc" else False,
                )
                for s in sort_list
            ]
        return ORJSONResponse({"total": len(jobs), "results": jobs})
    except Exception:
        logger.exception("Search training job failed.")
        return Response(
            "Searching training jobs failed.",
            HTTPStatus.INTERNAL_SERVER_ERROR,
            media_type="text/plain",
        )


@router.get("/{training_type}/{model_name}", response_model=TrainingParameter)
def get_params(training_type: TrainingType, model_name: str, settings: SettingsDep):
    """Modelパラメータ取得API
    学習AI-APIのラッパー
    Args:
        training_type: Trainingタイプ
        model_name: Model名

    Returns:
        Model詳細
    """
    try:
        # 学習AI-API から取得
        response = httpx.get(
            f"{settings.training_api_origin}/api/models/params/{training_type}/{model_name}"
        )
        if response.status_code != HTTPStatus.OK:
            return Response(
                "Get model detail failed.",
                response.status_code,
                media_type="text/plain",
            )
        return ORJSONResponse(response.json())
    except Exception:
        logger.exception("Get model detail failed.")
        return Response(
            "Get model detail failed.",
            HTTPStatus.INTERNAL_SERVER_ERROR,
            media_type="text/plain",
        )


@router.get(
    "/{training_type}/{model_name}/selected-sfovs",
    response_model=list[int],
)
def get_selected_sfovs(
    training_type: TrainingType, model_name: str, settings: SettingsDep
):
    """TrainingModel選択中sFovのImageId取得API
    学習AI-APIのラッパー
    Args:
        training_type: Trainingタイプ
        model_name: Model名

    Returns:
        選択中sFovのimageIdのリスト
    """
    try:
        # 学習AI-API から取得
        response = httpx.get(
            f"{settings.training_api_origin}/api/models/{training_type}/{model_name}/selected-sfovs"
        )
        if response.status_code != HTTPStatus.OK:
            return Response(
                "Get image id list failed.",
                response.status_code,
                media_type="text/plain",
            )
        return ORJSONResponse(response.json())
    except Exception:
        logger.exception("Get image id list  failed.")
        return Response(
            "Searching training jobs failed.",
            HTTPStatus.INTERNAL_SERVER_ERROR,
            media_type="text/plain",
        )


@router.post("/{job_id}/cancel", response_model=TrainingResponseStatus)
def cancel_training_job(
    job_id: int,
    settings: SettingsDep,
):
    """トレーニングジョブキャンセルAPI
    学習AI-APIのラッパー
    Args:
        job_id (int): 学習ジョブid
        settings (SettingsDep): APP設定

    Returns:
        TrainingResponseStatus: レスポンスステータス
    """
    try:
        response = httpx.post(
            f"{settings.training_api_origin}/api/trainings/{job_id}/cancel"
        )
        if response.status_code != HTTPStatus.OK:
            return Response(
                "Canceling training jobs failed.",
                HTTPStatus.INTERNAL_SERVER_ERROR,
                media_type="text/plain",
            )
        record = {"status": "OK", "details": "Canceling Training successful."}
        return ORJSONResponse(record)
    except httpx.HTTPError:
        logger.exception("Canceling training job failed.")
        return Response(
            "Canceling training jobs failed.",
            HTTPStatus.INTERNAL_SERVER_ERROR,
            media_type="text/plain",
        )


@router.post(
    "/{training_type}/{model_name}",
    summary="Add Training",
    response_model=TrainingResponseStatus,
)
def add_training(
    training_type: TrainingType,
    model_name: str,
    post_param: CentralRequestTrainingParameter,
    settings: SettingsDep,
):
    """Training実行API
    学習AI-APIのラッパー
    Args:
        training_type: トレーニングタイプ
        model_name: モデル名
        post_param: Training実行パラメータ
        settings (SettingsDep): APP設定

    Returns:
        実行結果
    """
    try:
        param = post_param.copy()
        param["isSegmentationTraining"] = False
        response = httpx.post(
            f"{settings.training_api_origin}/api/trainings", json=param
        )
        if response.status_code == HTTPStatus.FORBIDDEN:
            return Response(
                "Adding training job failed because the model is deleting.",
                HTTPStatus.FORBIDDEN,
                media_type="text/plain",
            )
        elif response.status_code != HTTPStatus.OK:
            return Response(
                "Adding training job failed.",
                HTTPStatus.INTERNAL_SERVER_ERROR,
                media_type="text/plain",
            )
        record = {"status": "OK", "details": "Adding training job successful."}
        return ORJSONResponse(record)
    except httpx.HTTPError:
        logger.exception("Adding training job failed.")
        return Response(
            "Adding training job failed.",
            HTTPStatus.INTERNAL_SERVER_ERROR,
            media_type="text/plain",
        )


@router.post(
    "/{training_type}/{model_name}/segmentation",
    summary="Add Segmantation Training",
    response_model=TrainingResponseStatus,
)
def add_segmentation_training(
    training_type: TrainingType,
    model_name: str,
    post_param: CentralRequestTrainingParameter,
    settings: SettingsDep,
):
    """Segmentation実行API
    学習AI-APIのラッパー
    Args:
        training_type: トレーニングタイプ
        model_name: モデル名
        post_param: Training実行パラメータ
        settings (SettingsDep): APP設定

    Returns:
        実行結果
    """
    try:
        param = post_param.copy()
        param["isSegmentationTraining"] = True
        response = httpx.post(
            f"{settings.training_api_origin}/api/trainings", json=param
        )
        if response.status_code == HTTPStatus.FORBIDDEN:
            return Response(
                "Adding segmentation training job failed "
                "because the model is deleting.",
                HTTPStatus.FORBIDDEN,
                media_type="text/plain",
            )
        elif response.status_code != HTTPStatus.OK:
            return Response(
                "Adding segmentation training job failed.",
                HTTPStatus.INTERNAL_SERVER_ERROR,
                media_type="text/plain",
            )
        record = {
            "status": "OK",
            "details": "Adding segmentation training job successful.",
        }
        return ORJSONResponse(record)
    except httpx.HTTPError:
        logger.exception("Adding training job failed.")
        return Response(
            "Adding segmentation training job failed.",
            HTTPStatus.INTERNAL_SERVER_ERROR,
            media_type="text/plain",
        )


@router.delete("/{training_type}/{model_name}")
def delete_trainable_model(training_type: TrainingType, model_name: str):
    """trainableModel削除API
    学習AI-APIのラッパー
    Args:
        training_type: トレーニングタイプ
        model_name: Model名

    Returns:
        Model削除結果
    """
    # TODO 学習AI-API から取得
    # record = httpx.get(
    #     f"http://MMIA:4567/api/ai-models/{training_type}/{model_name}",
    # とりあえずダミーデータ
    return HTTPStatus.OK
