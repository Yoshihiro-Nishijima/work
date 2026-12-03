from collections.abc import Sequence
from contextlib import suppress
from http import HTTPStatus
from os import PathLike, chmod, rename
from os.path import dirname
from shutil import copyfile, rmtree
from tempfile import NamedTemporaryFile
from typing import TypedDict

import anyio
from anyio import to_process, to_thread
from fastapi import (
    APIRouter,
    BackgroundTasks,
    Body,
    Request,
    Response,
    status,
)
from fastapi.responses import ORJSONResponse, PlainTextResponse
from pydantic import BaseModel, Field
from sqlalchemy import delete, insert, update
from sqlalchemy.exc import SQLAlchemyError

from mbmmi.adc import ADCPath, engine
from mbmmi.adc.workspace import (
    ADC_WORKSPACE_PREFIX,
    annotate_defects,
    cache_defect_features_file,
    create_adc_input_files,
    create_adc_workspace,
    save_annotation_csv,
    source_result_adc,
)
from mbmmi.config.dwa import loadfile
from mbmmi.dataset.path import DatasetPath
from mbmmi.db.query import SearchModel, searchAndCount
from mbmmi.model.record import ModelRecord
from mbmmi.model.table import Model, ModelType, Status
from mbmmi.util.utils import get_epoch_seconds

from ...dependencies import (
    ADCWorkspaceDep,
    ConfigPathDep,
    DatasetManagerDep,
    ModelsDBDep,
    SettingsDep,
)
from ...logging import logger

router = APIRouter()


@router.post("", response_class=PlainTextResponse)
async def create_workspace(
    settings: SettingsDep, background_tasks: BackgroundTasks, name: str = Body()
):
    adc_id = await to_thread.run_sync(
        create_adc_workspace, settings.tmp_dir, settings.result_path(name)
    )
    workspace = ADCPath(settings.tmp_dir / (ADC_WORKSPACE_PREFIX + adc_id))

    if await to_process.run_sync(create_adc_input_files, workspace):
        # noinspection PyTypeChecker
        background_tasks.add_task(
            to_process.run_sync, cache_defect_features_file, workspace
        )

    return adc_id


@router.put("/{adc_id}/categories")
def update_categories(
    categories: Sequence[tuple[int, int]], workspace: ADCWorkspaceDep
):
    annotate_defects(workspace, categories)

    with suppress(OSError):
        workspace.annotation_updated().open("xb", buffering=0).close()


@router.post("/{adc_id}/backup")
def backup_categories(workspace: ADCWorkspaceDep):
    save_annotation_csv(workspace, source_result_adc(workspace).annotation(".csv"))

    with suppress(OSError):
        workspace.annotation_updated().unlink()


@router.post("/{adc_id}/run")
async def run_training(
    workspace: ADCWorkspaceDep,
    config_path: ConfigPathDep,
    *,
    train_adc=engine.train_adc,
    validate_adc=engine.validate_adc,
):
    # 学習する
    defect_features_file = workspace.defect_features()
    annotation_file = workspace.annotation(".csv")
    model_file = workspace.model()

    await to_thread.run_sync(save_annotation_csv, workspace, annotation_file)
    await train_adc(defect_features_file, annotation_file, model_file)

    with suppress(OSError):
        await to_thread.run_sync(
            lambda: workspace.model_updated().open("xb", buffering=0).close()
        )

    # 学習が成功したら、Resultのannotationファイルを更新する
    result_adc_dir = source_result_adc(workspace)

    await to_thread.run_sync(
        _copyfile_atomically, annotation_file, result_adc_dir.annotation(".csv")
    )

    with suppress(OSError):
        await to_thread.run_sync(workspace.annotation_updated().unlink)

    # 検証する
    result_file = workspace.result()

    dwa = await to_thread.run_sync(loadfile, config_path.dwa())
    await validate_adc(defect_features_file, model_file, result_file, dwa)

    # 検証が成功したら、ResultのADCResultsファイルを更新する
    await to_thread.run_sync(_copyfile_atomically, result_file, result_adc_dir.result())


@router.post("/{adc_id}/save")
def save_model(
    workspace: ADCWorkspaceDep,
    settings: SettingsDep,
    name: str = Body(
        embed=True, min_length=1, max_length=40, pattern="^[-_a-zA-Z0-9]*$"
    ),
):
    source_file = workspace.model()
    destination_dir = settings.adc_model_path(name)

    destination_dir.mkdir()
    copyfile(source_file, destination_dir / source_file.name)

    with suppress(OSError):
        workspace.model_updated().unlink()


def _copyfile_atomically(src: PathLike[str], dest: PathLike[str]) -> None:
    temp = NamedTemporaryFile(dir=dirname(dest))

    try:
        copyfile(src, temp.name)
        chmod(temp.fileno(), 0o644)
        rename(temp.name, dest)
    finally:
        with suppress(FileNotFoundError):
            temp.close()


ModelRecordDict = TypedDict(
    "ModelRecordDict",
    {str(c.name): object for c in Model.__table__.columns},
)
ModelPage = TypedDict("ModelPage", {"total": int, "models": list[ModelRecordDict]})


@router.post(
    "/search",
    response_model=ModelPage,
    responses={
        200: {"description": "ADCのデータを返す"},
        500: {"description": "検索失敗"},
    },
)
async def search_adc(
    search_model: SearchModel,
    conn: ModelsDBDep,
):
    """ADCModelリスト取得API"""
    models = []

    search_stmt, count_stmt = searchAndCount(
        Model.__table__,
        SearchModel(
            filter=search_model.filter,
            sort=search_model.sort,
            start=search_model.offset,
            limit=search_model.limit,
        ),
    )
    models = [dict(row) for row in conn.execute(search_stmt).mappings()]
    total = conn.execute(count_stmt).scalar_one()
    return ORJSONResponse({"total": total, "models": models})


@router.delete("/{adc_name}")
async def delete_adc_model(
    adc_name: str,
    settings: SettingsDep,
    conn: ModelsDBDep,
):
    """ADC Model削除API
    対象Modelが存在しなかった場合は無視する

    Args:
        adc_name: Adc名

    Returns:
        Model削除結果
    """
    # モデルDBから削除(存在しない場合は無視)
    try:
        conn.execute(
            delete(Model).where(
                Model.model_name == adc_name, Model.type == ModelType.ADC
            )
        )
        conn.commit()
    except SQLAlchemyError:
        logger.exception("Deleting model '%s' from DB failed.", adc_name)
        return ORJSONResponse(
            {"error": "DB delete failed"},
            status_code=HTTPStatus.INTERNAL_SERVER_ERROR,
        )

    # モデルディレクトリ削除
    model_dir = settings.adc_model_path(adc_name)
    try:
        await anyio.to_thread.run_sync(lambda: rmtree(str(model_dir)))
    except FileNotFoundError:
        # 他プロセスにより削除された等、存在しない場合は成功扱い
        pass
    except OSError:
        logger.exception("I/O error removing model dir %s", model_dir)
        return ORJSONResponse(
            {"error": "Failed to remove model directory"},
            status_code=HTTPStatus.INTERNAL_SERVER_ERROR,
        )

    return Response("", HTTPStatus.OK, media_type="text/plain")


class AddADCModelRequest(BaseModel):
    model_name: str = Field(..., alias="modelName")


@router.post(
    "/datasets/{dataset_name}",
    responses={
        404: {"description": "該当Datasetなし"},
        409: {"description": "modelNameの重複"},
    },
)
async def save_adc_model_to_dataset(
    dataset_name: str,
    request: Request,
    req: AddADCModelRequest,
    manager: DatasetManagerDep,
    settings: SettingsDep,
    conn: ModelsDBDep,
):
    """ADCモデル保存API"""

    # Datasetの存在チェック
    if not await manager.exists("ADC", dataset_name):
        return ORJSONResponse(
            {"error": f"Dataset '{dataset_name}' not found"},
            status_code=status.HTTP_404_NOT_FOUND,
        )

    # modelNameの重複チェック
    model_list = request.state.adc_model_list.search().to_list()
    if req.model_name in model_list:
        return ORJSONResponse(
            {"error": f"Model '{req.model_name}' already exists"},
            status_code=status.HTTP_409_CONFLICT,
        )

    # モデルDBに処理中で追加
    new_model = ModelRecord(
        model_name=req.model_name,
        type=ModelType.ADC,
        created_date=get_epoch_seconds(),
        dataset_name=dataset_name,
        last_modified_date=0,
        status=Status.PROCESSING,
    )

    conn.execute(
        insert(Model).values(
            model_name=new_model.model_name,
            type=new_model.type,
            created_date=new_model.created_date,
            dataset_name=new_model.dataset_name,
            last_modified_date=new_model.last_modified_date,
            status=new_model.status,
        )
    )
    conn.commit()

    # モデル保存先ディレクトリ作成
    dst_dir = settings.adc_model_path(req.model_name)
    dst_dir.mkdir(parents=True, exist_ok=True)

    # Datasetからファイル(arrow)コピー
    src_files = manager.model_files_path("ADC", dataset_name)

    def _copy_all_files():
        lm = 0
        for src in src_files:
            dest_path = dst_dir / src.name
            # コピー元の最終更新日時を取得
            try:
                src_mtime = int(src.stat().st_mtime)
            except OSError:
                src_mtime = 0

            copyfile(src, dest_path)

            if src_mtime > lm:
                lm = src_mtime

        return lm

    last_modified_date = await to_thread.run_sync(_copy_all_files)
    # モデルDBの状態をSUCCESSに更新
    new_model.last_modified_date = last_modified_date
    new_model.status = Status.SUCCESS

    # record.json を作成
    await new_model.write_tmp(settings)

    try:
        # DBにレコードを更新
        conn.execute(
            update(Model)
            .where(
                Model.model_name == new_model.model_name, Model.type == new_model.type
            )
            .values(
                last_modified_date=last_modified_date,
                status=Status.SUCCESS,
            )
        )
        conn.commit()

        # DBコミット成功時のみ一時ファイルを正式なファイルに昇格
        await new_model.finalize_tmp(settings)
    except Exception:
        # ロールバック時は一時ファイルを削除
        await new_model.cleanup_tmp(settings)
        raise

    return ORJSONResponse("", status_code=status.HTTP_200_OK)


@router.post(
    "/datasets/{dataset_name}/run",
    responses={
        404: {"description": "該当Datasetなし"},
        500: {"description": "ADCモデル学習失敗. DB反映失敗"},
        503: {"description": "ADC学習用Datasetファイルなし"},
    },
)
async def train_adc_model(
    dataset_name: str,
    config_path: ConfigPathDep,
    manager: DatasetManagerDep,
    settings: SettingsDep,
    train_adc=engine.train_adc,
    validate_adc=engine.validate_adc,
):
    """ADCモデル新規学習API"""
    # Dataset存在確認
    if not await manager.exists(dataset_type="ADC", dataset_name=dataset_name):
        return ORJSONResponse(
            {"error": f"Dataset '{dataset_name}' not found"},
            status_code=HTTPStatus.NOT_FOUND,
        )

    #  学習用ファイル存在確認
    dataset_path = DatasetPath(settings.dataset_dir, "ADC", dataset_name)
    dataset_arrow_file = dataset_path.dataset_arrow()
    annotation_arrow_file = dataset_path.annotation_arrow()
    if (
        not await anyio.Path(dataset_arrow_file).exists()
        or not await anyio.Path(annotation_arrow_file).exists()
    ):
        return ORJSONResponse(
            {
                "error": (
                    "ADC training dataset files not found. "
                    f"{dataset_arrow_file=}, {annotation_arrow_file=}"
                )
            },
            status_code=HTTPStatus.SERVICE_UNAVAILABLE,
        )
    #  学習実行(model.pkl 生成)
    model_pkl_file = dataset_path.model_pkl()
    result = await train_adc(
        dataset_arrow_file, annotation_arrow_file, model_pkl_file, settings=settings
    )

    if result.returncode != 0:
        # train_adcプロセスがエラーで終了
        stderr = (
            result.stderr.decode("utf-8", errors="replace") if result.stderr else ""
        )
        logger.error(
            f"train_adc failed[{result.returncode}]. {dataset_name=}. {stderr=}"
        )
        return ORJSONResponse(
            {
                "error": (
                    f"TrainADC process failed[{result.returncode}]. {dataset_name=}"
                )
            },
            status_code=HTTPStatus.INTERNAL_SERVER_ERROR,
        )

    if not await anyio.Path(model_pkl_file).exists():
        # model.pkl生成失敗
        return ORJSONResponse(
            {
                "error": (
                    "TrainADC failed. model.pkl not created. "
                    f"{dataset_arrow_file=}, {annotation_arrow_file=}"
                )
            },
            status_code=HTTPStatus.INTERNAL_SERVER_ERROR,
        )

    # config_path.dwa()が存在しない場合はデフォルトdwaを使用するので確認不要
    dwa = await to_thread.run_sync(loadfile, config_path.dwa())
    # 検証実行(predicate.arrow 生成)
    predicate_arrow_file = dataset_path.predicted_arrow()
    result = await validate_adc(
        dataset_arrow_file, model_pkl_file, predicate_arrow_file, dwa, settings=settings
    )

    if result.returncode != 0:
        # validate_adcプロセスがエラーで終了
        stderr = (
            result.stderr.decode("utf-8", errors="replace") if result.stderr else ""
        )
        logger.error(
            f"validate_adc failed[{result.returncode}]. {dataset_name=}. {stderr=}"
        )
        return ORJSONResponse(
            {
                "error": (
                    f"ValidationADC process failed[{result.returncode}]. {dataset_name}"
                )
            },
            status_code=HTTPStatus.INTERNAL_SERVER_ERROR,
        )

    if not await anyio.Path(predicate_arrow_file).exists():
        # predicate.arrow 生成失敗
        return ORJSONResponse(
            {
                "error": (
                    "ADC validation prerequisite files not found. "
                    f"{dataset_arrow_file=}, {model_pkl_file=}"
                )
            },
            status_code=HTTPStatus.SERVICE_UNAVAILABLE,
        )

    return Response("", HTTPStatus.OK, media_type="text/plain")


@router.post(
    "/{adc_name}/datasets/{dataset_name}/run",
    responses={
        404: {"description": "該当Dataset/ADCモデルなし"},
        500: {"description": "ADCモデル学習失敗. DB反映失敗"},
        503: {"description": "ADC学習用Datasetファイルなし"},
    },
)
async def validate_adc_model(
    adc_name: str,
    dataset_name: str,
    config_path: ConfigPathDep,
    manager: DatasetManagerDep,
    settings: SettingsDep,
    validate_adc=engine.validate_adc,
):
    """既存ADCモデル学習API"""
    # Dataset存在確認
    if not await manager.exists(dataset_type="ADC", dataset_name=dataset_name):
        return ORJSONResponse(
            {"error": f"Dataset '{dataset_name}' not found"},
            status_code=HTTPStatus.NOT_FOUND,
        )

    #  学習用ファイル存在確認
    dataset_path = DatasetPath(settings.dataset_dir, "ADC", dataset_name)
    dataset_arrow_file = dataset_path.dataset_arrow()
    model_pkl_file = settings.adc_model_path(adc_name) / "model.pkl"
    if (
        not await anyio.Path(dataset_arrow_file).exists()
        or not await anyio.Path(model_pkl_file).exists()
    ):
        return ORJSONResponse(
            {
                "error": (
                    "ADC training dataset files not found. "
                    f"{dataset_arrow_file=}, {model_pkl_file=}"
                )
            },
            status_code=HTTPStatus.SERVICE_UNAVAILABLE,
        )

    # config_path.dwa()が存在しない場合はデフォルトdwaを使用するので確認不要
    dwa = await to_thread.run_sync(loadfile, config_path.dwa())

    # 検証実行(predicate.arrow 生成)
    predicate_arrow_file = dataset_path.predicted_arrow()
    validate_result = await validate_adc(
        dataset_arrow_file, model_pkl_file, predicate_arrow_file, dwa, settings=settings
    )

    if validate_result.returncode != 0:
        # validate_adcプロセスがエラーで終了
        stderr_output = (
            validate_result.stderr.decode("utf-8", errors="replace")
            if validate_result.stderr
            else ""
        )
        logger.error(
            (
                "validate_adc failed with return code %d for dataset %s "
                "with model %s. stderr: %s"
            ),
            validate_result.returncode,
            dataset_name,
            adc_name,
            stderr_output,
        )
        return ORJSONResponse(
            {
                "error": (
                    "ADC validation process failed with return code "
                    f"{validate_result.returncode}. "
                    f"Dataset: {dataset_name}, Model: {adc_name}"
                )
            },
            status_code=HTTPStatus.INTERNAL_SERVER_ERROR,
        )

    if not await anyio.Path(predicate_arrow_file).exists():
        # predicate.arrow 生成失敗
        return ORJSONResponse(
            {
                "error": (
                    "ADC validation prerequisite files not found. "
                    f"{dataset_arrow_file=}, {model_pkl_file=}"
                )
            },
            status_code=HTTPStatus.SERVICE_UNAVAILABLE,
        )

    return Response("", HTTPStatus.OK, media_type="text/plain")
