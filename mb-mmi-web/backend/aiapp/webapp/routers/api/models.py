from http import HTTPStatus
from pathlib import Path, PurePath
from typing import Annotated, TypedDict

from fastapi import (
    APIRouter,
    Response,
)
from fastapi import (
    Path as PathParam,
)
from fastapi.responses import ORJSONResponse

import aiapp.model.cli_log as cli_log
from aiapp.model.file_manager import DeletedModelList, TargetList
from aiapp.model.table import (
    get_d2d_latest_generations,
    get_d2db_latest_generations,
    get_generations,
    lock_model,
    unlock_model,
)
from aiapp.path import AiAppPath
from aiapp.webapp.dependencies import ModelsDBDep
from aiapp.webapp.logging import logger
from aiapp.webapp.model import get_model_file_manager
from mbmmi.db.query import FilterItem, FilterModel, SearchModel
from mbmmi.env import get_settings
from mbmmi.training.parameter.image_id_list import read_image_id_list_json
from mbmmi.training.parameter.request_training import TrainingType
from mbmmi.training.parameter.user import read_user_parameter_json
from mbmmi.training.training_model import TrainingModelPage
from mbmmi.util.async_shutils import read_json

router = APIRouter()


class LockCountResult(TypedDict):
    count: int


@router.get("/{training_type}/{model_name}/selected-sfovs")
async def get_image_id_list(training_type: TrainingType, model_name: str):
    """Modelのimage_id_list取得

    Args:
        training_type (TrainingType): Trainingタイプ
        model_name (str): Model名

    Returns:
        List[int]: imageIdリスト
    """
    try:
        settings = get_settings()
        model_dir = (
            PurePath(settings.training_model_dir)
            / training_type
            / model_name
            / "latest"
        )
        image_id_list_json = await read_image_id_list_json(
            model_dir / "image_id_list.json"
        )
        return ORJSONResponse(image_id_list_json.image_id_list)
    except FileNotFoundError:
        logger.exception("Image id list file not found.")
        return Response(
            "Get image id list failed.",
            HTTPStatus.NOT_FOUND,
            media_type="text/plain",
        )
    except Exception:
        logger.exception("Get image id list failed.")
        return Response(
            "Get image id list failed.",
            HTTPStatus.INTERNAL_SERVER_ERROR,
            media_type="text/plain",
        )


@router.get("/params/{training_type}/{model_name}")
async def get_params(training_type: TrainingType, model_name: str):
    """Modelパラメータ取得

    Args:
        training_type (TrainingType): Trainingタイプ
        model_name (str): Model名

    Returns:
        Modelパラメータ
    """
    try:
        settings = get_settings()
        model_dir = (
            PurePath(settings.training_model_dir)
            / training_type
            / model_name
            / "latest"
        )
        # user_parameter_json
        user_parameter = await read_user_parameter_json(model_dir / "user_param.json")
        # record.json
        result_path = settings.result_path(user_parameter.result_name)
        record_json = await read_json(Path(result_path.record()))
        # imageNum は image_id_list.jsonから取得
        image_id_list_json = await read_image_id_list_json(
            model_dir / "image_id_list.json"
        )

        # cli.log
        execution_date, process_time, _, _ = await cli_log.read_cli_log(
            AiAppPath(model_dir).cli_log_path()
        )

        return ORJSONResponse(
            {
                "type": training_type,
                "modelName": model_name,
                "executionDate": execution_date,
                "jobType": record_json["jobType"],
                "processTime": process_time,
                "images": len(image_id_list_json.image_id_list),
                "class": record_json["class"],
                "idw": record_json["idw"],
                "idp": record_json["idp"],
                "recipe": record_json["recipe"],
                "comment": record_json["comment"],
                "resultName": user_parameter.result_name,
                "trainingCountType": user_parameter.training_count_type,
                "segmentsTrainingCountType": (
                    user_parameter.segments_training_count_type
                ),
                "trainingCount": user_parameter.training_count,
                "segmentsTrainingCount": user_parameter.segments_training_count,
                "clipLimit": user_parameter.clip_limit,
                "blockSize": user_parameter.block_size,
                "sigmaColor": user_parameter.sigma_color,
                "sigmaSpace": user_parameter.sigma_space,
                "ratio": user_parameter.ratio,
                "numberOfSegments": user_parameter.number_of_segments,
                "dummyRatio": user_parameter.dummy_ratio,
                "brightness": user_parameter.brightness,
                "blur": user_parameter.blur,
                "zoom": user_parameter.zoom,
                "segmentation": user_parameter.segmentation,
                "iteration": user_parameter.iteration,
                "shadingCorrection": user_parameter.shading_correction,
                "shadingLevel": user_parameter.shading_level,
                "gaussFilter": user_parameter.gauss_filter,
                "gaussFilterLevel": user_parameter.gauss_filter_level,
                "dyadic": user_parameter.dyadic,
            }
        )
    except FileNotFoundError:
        logger.exception("Model parameter file not found.")
        return Response(
            "Get model details failed.",
            HTTPStatus.NOT_FOUND,
            media_type="text/plain",
        )
    except Exception:
        logger.exception("Get model details failed.")
        return Response(
            "Get model details failed.",
            HTTPStatus.INTERNAL_SERVER_ERROR,
            media_type="text/plain",
        )


@router.post(
    "/{training_type}/search",
    response_model=TrainingModelPage,
    responses={
        200: {"description": "検索条件に合致したモデルの最新世代のリストを返す"},
        500: {"description": "検索失敗"},
    },
)
def search(
    training_type: Annotated[
        TrainingType, PathParam(..., description="トレーニングタイプ")
    ],
    search_model: SearchModel,
    *,
    conn: ModelsDBDep,
):
    """モデルリスト取得

    **データソース**
        - `model.db/ModelView`

    """
    try:
        get_latest_generation = None
        match training_type:
            case "D2D":
                get_latest_generation = get_d2d_latest_generations
            case "D2DB":
                get_latest_generation = get_d2db_latest_generations
        return get_latest_generation(conn, search_model)

    except Exception:
        logger.exception("Searching models failed.")
        return Response(
            "Searching models failed.",
            HTTPStatus.INTERNAL_SERVER_ERROR,
            media_type="text/plain",
        )


@router.delete("", summary="Delete Models", response_model=DeletedModelList)
async def delete(
    model_name_list: TargetList,
    *,
    conn: ModelsDBDep,
):
    """モデル削除
    Args:
        model_name_list (ModelNameList): モデル名リスト
        conn (ModelsDbDep): モデルDBへの接続

    Returns:
        Response: 実行結果
    """
    try:
        model_file_manager = get_model_file_manager()
        result = await model_file_manager.register_deleting_targets(model_name_list)
        return ORJSONResponse(
            content=result.model_dump(),
            status_code=(
                HTTPStatus.OK
                if len(result.deleted.items) > 0
                else (
                    HTTPStatus.FORBIDDEN
                    if len(result.locked.items) > 0
                    else HTTPStatus.NOT_FOUND
                )
            ),
            media_type="application/json",
        )
    except Exception:
        logger.exception("Deleting models failed.")
        return Response(
            "Deleting models failed.",
            HTTPStatus.INTERNAL_SERVER_ERROR,
            media_type="text/plain",
        )


@router.post(
    "/{model_name}/lock",
    summary="Lock Model",
)
def lock(
    model_name: str,
    *,
    conn: ModelsDBDep,
):
    """モデルロック
    Args:
        model_name (SearchModel): モデル名
        conn (ModelsDbDep): モデルDBへの接続

    Returns:
        Response: 実行結果
    """
    try:
        model = get_generations(
            conn,
            SearchModel(
                start=0,
                limit=1,
                filter=FilterModel(
                    items=[
                        FilterItem(field="modelName", operator="=", value=model_name)
                    ]
                ),
            ),
        )
        if model.total == 0:
            return Response(
                "Model not found.",
                HTTPStatus.NOT_FOUND,
                media_type="text/plain",
            )

        lock_model(conn, model_name)
        return Response(
            "Locking model successfull.",
            HTTPStatus.OK,
            media_type="text/plain",
        )
    except Exception:
        logger.exception("Locking model failed.")
        return Response(
            "Locking model failed.",
            HTTPStatus.INTERNAL_SERVER_ERROR,
            media_type="text/plain",
        )


@router.delete(
    "/{model_name}/lock",
    summary="Unlock Model",
)
def unlock(
    model_name: str,
    *,
    conn: ModelsDBDep,
):
    """モデルロックを解除
    Args:
        model_name (SearchModel): モデル名
        conn (ModelsDbDep): モデルDBへの接続

    Returns:
        Response: 実行結果
    """
    try:
        model = get_generations(
            conn,
            SearchModel(
                start=0,
                limit=1,
                filter=FilterModel(
                    items=[
                        FilterItem(field="modelName", operator="=", value=model_name)
                    ]
                ),
            ),
        )
        if model.total == 0:
            return Response(
                "Model not found.",
                HTTPStatus.NOT_FOUND,
                media_type="text/plain",
            )

        unlock_model(conn, model_name)
        return Response(
            "Unocking model successfull.",
            HTTPStatus.OK,
            media_type="text/plain",
        )
    except Exception:
        logger.exception("Unlocking model failed.")
        return Response(
            "Unlocking model failed.",
            HTTPStatus.INTERNAL_SERVER_ERROR,
            media_type="text/plain",
        )


@router.get(
    "/{model_name}/lock", summary="Get Lock Count", response_model=LockCountResult
)
def get_lock_count(
    model_name: str,
    *,
    conn: ModelsDBDep,
):
    """モデルロック数を取得
    Args:
        model_name (SearchModel): モデル名
        conn (ModelsDbDep): モデルDBへの接続

    Returns:
        Response: 実行結果
    """
    try:
        model = get_generations(
            conn,
            SearchModel(
                start=0,
                limit=1,
                filter=FilterModel(
                    items=[
                        FilterItem(field="modelName", operator="=", value=model_name)
                    ]
                ),
            ),
        )
        if model.total == 0:
            return Response(
                "Model not found.",
                HTTPStatus.NOT_FOUND,
                media_type="text/plain",
            )
        return ORJSONResponse(LockCountResult(count=model.trainings[0].lock))

    except Exception:
        logger.exception("Counting model lock failed.")
        return Response(
            "Counting model lock failed.",
            HTTPStatus.INTERNAL_SERVER_ERROR,
            media_type="text/plain",
        )
