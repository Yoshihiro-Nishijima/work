from datetime import datetime
from pathlib import PurePath
from typing import TypedDict

from fastapi import APIRouter, Response, status
from fastapi.responses import ORJSONResponse

import aiapp.model.table as table
from aiapp.webapp.dependencies import (
    ModelsDBDep,
    SettingsDep,
)
from aiapp.webapp.job import get_job_manager
from aiapp.webapp.logging import logger
from aiapp.webapp.model import get_model_file_manager
from mbmmi.training.parameter.image_id_list import (
    compose_image_id_list_from_api_request,
    read_image_id_list_json,
    write_image_id_list_json,
)
from mbmmi.training.parameter.request_training import (
    RequestTrainingParameter,
)
from mbmmi.training.parameter.user import (
    compose_user_parameter_from_api_request,
    write_user_parameter_json,
)
from mbmmi.training.path import TrainingModelPath, WorkDirPath

router = APIRouter()


class TrainingResponseStatus(TypedDict):
    """学習ジョブ登録要求の応答ステータス"""

    status: str
    """応答ステータス"""
    details: str
    """応答の詳細"""


class TrainingJobInfo(TypedDict):
    """TrainingJob情報"""

    id: int
    processState: int
    jobType: str
    modelName: str
    submitDate: int
    progress: float
    executionDate: int | None
    finishProspectDate: int | None


TrainingJobInfoPage = TypedDict(
    "ResultPage", {"total": int, "results": list[TrainingJobInfo]}
)


@router.get("", response_model=TrainingJobInfoPage)
def search():
    """学習ジョブリスト取得

    Returns:
        学習ジョブリストリスト
    """
    job_manager = get_job_manager()
    trainings = [
        TrainingJobInfo(
            id=job.id,
            processState=job.process_state,
            jobType="Create Model",
            modelName=job.model_name,
            submitDate=int(job.submit_date.timestamp()) if job.submit_date else None,
            progress=job.progress,
            executionDate=(
                int(job.execution_date.timestamp()) if job.execution_date else None
            ),
            finishProspectDate=(
                int(job.finish_prospect_date.timestamp())
                if job.finish_prospect_date
                else None
            ),
        )
        for job in job_manager.get_all()
    ]
    return ORJSONResponse({"total": len(trainings), "results": trainings})


async def get_image_id_list(
    post_param: RequestTrainingParameter, settings: SettingsDep
) -> list[int]:
    """imageIdのリストを取得する
    Args:
        post_param: Training実行パラメータ
        settings: ディレクトリ設定

    Returns:
        ベースモデルがあればそのimageIdリスト、なければpostされたimageIdリスト
    """
    base_type = post_param.get("baseTrainingType", "")
    base_model_name = post_param.get("baseModelName", "")
    result_name = post_param.get("resultName", "")
    if base_type and base_model_name and result_name:
        image_id_list_path = WorkDirPath(
            PurePath(settings.training_model_dir)
            / base_type
            / base_model_name
            / "latest"
        ).image_id_list_path()
        return (await read_image_id_list_json(image_id_list_path)).image_id_list

    return post_param.get("imageIdList", [])


async def write_param_files(
    post_param: RequestTrainingParameter,
    generation_dir: str,
    settings: SettingsDep,
) -> list[str]:
    """Training実行API パラメータファイル書き込み

    Args:
        post_param(RequestTrainingParameter): Training実行パラメータ
        generation_dir(str): 世代ディレクトリ
        settings(SettingsDep): APP設定
    Returns:
        list[str]: [ユーザパラメータファイルパス, 画像IDリストパス]
    """
    model_path = TrainingModelPath(generation_dir)
    user_param = compose_user_parameter_from_api_request(post_param)
    user_parameter_json_path = model_path.user_parameter_path(
        user_param.training_type, user_param.model_name, generation_dir
    )
    await write_user_parameter_json(
        user_param,
        user_parameter_json_path,
    )

    image_id_list = compose_image_id_list_from_api_request(
        post_param, await get_image_id_list(post_param, settings)
    )

    image_id_list_json_path = model_path.image_id_list_path(
        user_param.training_type, user_param.model_name, generation_dir
    )
    await write_image_id_list_json(
        image_id_list,
        image_id_list_json_path,
    )

    return [user_parameter_json_path, image_id_list_json_path]


@router.post(
    "",
    summary="Add Training",
    response_model=TrainingResponseStatus,
)
async def add(
    post_param: RequestTrainingParameter,
    settings: SettingsDep,
    *,
    conn: ModelsDBDep,
):
    """学習ジョブ登録
    Args:
        post_param: Training実行パラメータ
        settings(SettingsDep): APP設定
        conn (ModelsDbDep): モデルDBへの接続

    Returns:
        実行結果
    """
    try:
        model_file_manager = get_model_file_manager()
        if (
            post_param["modelName"]
            in await model_file_manager.get_deleting_model_all_from_file()
        ):
            return ORJSONResponse(
                f"Adding Training Failed because the model is deleting. "
                f"[{post_param['modelName']}]",
                status_code=status.HTTP_403_FORBIDDEN,
            )

        submit_date = datetime.now()
        generation, generation_dir = await model_file_manager.make_generation_dir(
            post_param["trainingType"],
            post_param["modelName"],
            submit_date,
        )

        await write_param_files(post_param, generation_dir, settings)

        await table.add_model(conn, generation_dir)

        job_manager = get_job_manager()
        await job_manager.add(
            post_param["trainingType"],
            post_param["modelName"],
            generation,
            generation_dir,
            submit_date,
        )
        return ORJSONResponse(
            {
                "status": "OK",
                "details": f"Add Training Queue. [{post_param['modelName']}]",
            }
        )
    except Exception:
        logger.exception("Adding Training Failed.")
        return Response(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)


@router.post(
    "/{job_id}/cancel",
    summary="Cancel Training",
    response_model=TrainingResponseStatus,
)
async def cancel(
    job_id: int,
):
    """学習ジョブキャンセル

    Args:
        job_id (int): 学習ジョブid

    Returns:
        実行結果
    """
    try:
        job_manager = get_job_manager()
        model_name = ""
        if job := job_manager.job_dict.get(job_id):
            model_name = job.model_name
        job_manager.cancel(job_id)

        if job:
            model_file_manager = get_model_file_manager()
            await model_file_manager.set_to_cancel(
                job.model_name, job.generation_name, job.work_dir
            )
            try:
                await model_file_manager.upsert_latest_link(job.work_dir)
            except Exception:
                logger.exception(f"upsert latest link failed. target=[{job.work_dir}]")
                raise

        return ORJSONResponse(
            {"status": "OK", "details": f"Cancel Training Queue. [{model_name}]"}
        )
    except Exception:
        logger.exception("Canceling Training Failed.")
        return Response(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)
