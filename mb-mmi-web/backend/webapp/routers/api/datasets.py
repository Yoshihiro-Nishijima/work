import logging

from fastapi import APIRouter, BackgroundTasks, status
from fastapi.responses import ORJSONResponse

from mbmmi.dataset.create_job import (
    DatasetCreateJob,
    JobType,
    execute_add_job,
    execute_copy_job,
)
from mbmmi.dataset.dataset_model import (
    AddDatasetProgressResponse,
    AddDatasetRequest,
    AddDatasetResponse,
    CopyDatasetRequest,
    DatasetCategoryMappingRequest,
    DatasetCategoryUpdateRequest,
    DatasetCategoryUpdateResponse,
    DatasetSearchResponse,
    DefectSearchResponse,
    get_alias_to_arrow_map,
)
from mbmmi.dataset.table import Dataset
from mbmmi.db.query import SearchModel, replace_field_values, searchAndCount
from webapp.dependencies import DatasetJobRegistryDep, DatasetManagerDep, DatasetsDBDep

logger = logging.getLogger(__name__)

router = APIRouter()


@router.post(
    "",
    response_model=AddDatasetResponse,
    responses={409: {"description": "datasetNameの重複"}},
)
async def add_dataset(
    req: AddDatasetRequest,
    background_tasks: BackgroundTasks,
    registry: DatasetJobRegistryDep,
    manager: DatasetManagerDep,
):
    """Dataset追加"""
    # Dataset名称重複チェック
    if await manager.exists(
        req.dataset_type, req.dataset_name, include_processing_jobs=True
    ):
        return ORJSONResponse(
            {"error": f"Dataset '{req.dataset_name}' already exists"},
            status_code=status.HTTP_409_CONFLICT,
        )

    # ジョブを作成して登録
    job = DatasetCreateJob(
        job_type=JobType.ADD,
        dataset_type=req.dataset_type,
        dataset_name=req.dataset_name,
        sources=req.sources,
    )
    await registry.register(job)

    # バックグラウンドタスクでジョブを実行
    background_tasks.add_task(execute_add_job, job, registry)

    return ORJSONResponse({"datasetId": job.job_id}, status_code=status.HTTP_200_OK)


@router.post("/search", response_model=DatasetSearchResponse)
async def search_datasets(search_model: SearchModel, conn: DatasetsDBDep):
    """Dataset情報一覧取得"""
    search_stmt, count_stmt = searchAndCount(Dataset.__table__, search_model)
    datasets = [dict(row) for row in conn.execute(search_stmt).mappings()]
    total = conn.execute(count_stmt).scalar_one()
    return ORJSONResponse({"total": total, "results": datasets})


@router.post(
    "/{dataset_type}/{dataset_name}/defects/search",
    response_model=DefectSearchResponse,
    responses={404: {"description": "該当Datasetなし"}},
)
async def search_dataset_defects(
    dataset_type: str,
    dataset_name: str,
    search_model: SearchModel,
    manager: DatasetManagerDep,
):
    """DatasetDefect情報一覧取得"""
    # 対象Datasetの存在チェック
    if not await manager.exists(
        dataset_type, dataset_name, include_processing_jobs=False
    ):
        return ORJSONResponse(
            {"error": f"Dataset '{dataset_name}' not found"},
            status_code=status.HTTP_404_NOT_FOUND,
        )

    # alias → Arrowカラム名に変換
    map = get_alias_to_arrow_map()
    updated_search_model = search_model.model_copy(
        update={
            "filter": replace_field_values(search_model.filter, map),
            "sort": replace_field_values(search_model.sort, map),
        }
    )

    # Arrowファイルからdefect情報を取得
    try:
        response = await manager.search_defects(
            dataset_type, dataset_name, updated_search_model
        )
        # レスポンスを辞書化
        response_dict = response.model_dump(by_alias=True)
        return ORJSONResponse(response_dict, status_code=status.HTTP_200_OK)
    except FileNotFoundError as e:
        logger.warning(f"Arrow file not found: {e}")
        return ORJSONResponse(
            {"error": f"Dataset '{dataset_name}' not found"},
            status_code=status.HTTP_404_NOT_FOUND,
        )
    except Exception:
        logger.exception("Error searching defects")
        return ORJSONResponse(
            {"error": "Internal server error"},
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


@router.delete(
    "/{dataset_type}/{dataset_name}",
    responses={404: {"description": "該当Datasetなし"}},
)
async def delete_dataset(
    dataset_type: str, dataset_name: str, manager: DatasetManagerDep
):
    """Dataset削除"""
    # 既に削除済みも成功とする
    if not await manager.exists(dataset_type, dataset_name):
        return ORJSONResponse("", status_code=status.HTTP_200_OK)
    # Dataset削除
    await manager.delete(dataset_type, dataset_name)
    return ORJSONResponse("", status_code=status.HTTP_200_OK)


@router.put(
    "/{dataset_type}/{dataset_name}/categories/by-id",
    response_model=DatasetCategoryUpdateResponse,
    responses={404: {"description": "該当Datasetなし"}},
)
async def update_dataset_category_by_id(
    dataset_type: str,
    dataset_name: str,
    req: DatasetCategoryUpdateRequest,
    manager: DatasetManagerDep,
):
    """DatasetCategory更新"""
    # 対象Datasetの存在チェック
    if not await manager.exists(dataset_type, dataset_name):
        return ORJSONResponse(
            {"error": f"Dataset '{dataset_name}' not found"},
            status_code=status.HTTP_404_NOT_FOUND,
        )
    # arrowファイルのcategoryフィールドを更新する
    total = await manager.update_category(dataset_type, dataset_name, req.updates)
    return ORJSONResponse({"totalUpdated": total}, status_code=status.HTTP_200_OK)


@router.put(
    "/{dataset_type}/{dataset_name}/categories/mapping",
    response_model=DatasetCategoryUpdateResponse,
    responses={404: {"description": "該当Datasetなし"}},
)
async def reassign_dataset_category(
    dataset_type: str,
    dataset_name: str,
    req: DatasetCategoryMappingRequest,
    manager: DatasetManagerDep,
):
    """DatasetCategory再割り当て"""
    if not await manager.exists(dataset_type, dataset_name):
        return ORJSONResponse(
            {"error": f"Dataset '{dataset_name}' not found"},
            status_code=status.HTTP_404_NOT_FOUND,
        )
    # arrowファイルのcategoryフィールドをマッピングに従って一括更新する
    total = await manager.update_category_mapping(
        dataset_type, dataset_name, req.updates
    )
    return ORJSONResponse({"totalUpdated": total}, status_code=status.HTTP_200_OK)


@router.post(
    "/{dataset_type}/{dataset_name}/run",
    responses={404: {"description": "該当Datasetなし"}},
)
async def run_dataset(dataset_type: str, dataset_name: str, manager: DatasetManagerDep):
    """DatasetRUN"""
    # 対象Datasetの存在チェック
    if not await manager.exists(
        dataset_type, dataset_name, include_processing_jobs=True
    ):
        return ORJSONResponse(
            {"error": f"Dataset '{dataset_name}' not found"},
            status_code=status.HTTP_404_NOT_FOUND,
        )
    # TODO: Dataset実行処理を実装する
    return ORJSONResponse("", status_code=status.HTTP_200_OK)


@router.post("/{dataset_id}/cancel")
async def cancel_add_dataset(
    dataset_id: str,
    registry: DatasetJobRegistryDep,
):
    """Dataset追加キャンセル"""
    success = await registry.cancel(dataset_id)
    if not success:
        return ORJSONResponse(
            {"error": f"Job '{dataset_id}' not found or not processing"},
            status_code=status.HTTP_404_NOT_FOUND,
        )
    return ORJSONResponse("", status_code=status.HTTP_200_OK)


@router.get("/{dataset_id}/progress")
async def get_add_dataset_progress(
    dataset_id: str,
    registry: DatasetJobRegistryDep,
):
    """Dataset追加進捗情報取得"""
    job = await registry.get(dataset_id)
    if job is None:
        return ORJSONResponse(
            {"error": f"Job '{dataset_id}' not found"},
            status_code=status.HTTP_404_NOT_FOUND,
        )
    # 最終進捗確認時刻を更新
    await registry.update_last_progress_check(dataset_id)
    return ORJSONResponse(
        AddDatasetProgressResponse(
            progress=job.progress,
            status=job.status,
            error_code=job.error_code.value if job.error_code else None,
            source_type=job.source_type,
            metadata=job.metadata,
        ).model_dump(by_alias=True),
        status_code=status.HTTP_200_OK,
    )


@router.post(
    "/{dataset_type}/{dataset_name}/copies",
    response_model=AddDatasetResponse,
    responses={
        404: {"description": "該当Datasetなし"},
        409: {"description": "datasetNameの重複"},
    },
)
async def copy_dataset(
    dataset_type: str,
    dataset_name: str,
    req: CopyDatasetRequest,
    background_tasks: BackgroundTasks,
    registry: DatasetJobRegistryDep,
    manager: DatasetManagerDep,
):
    """Datasetコピー"""
    # コピー元Datasetの存在チェック
    if not await manager.exists(
        dataset_type, dataset_name, include_processing_jobs=True
    ):
        return ORJSONResponse(
            {"error": f"Dataset '{dataset_name}' not found"},
            status_code=status.HTTP_404_NOT_FOUND,
        )
    # コピー先のDataset名称重複チェック
    if await manager.exists(
        dataset_type, req.dataset_name, include_processing_jobs=True
    ):
        return ORJSONResponse(
            {"error": f"Dataset '{req.dataset_name}' already exists"},
            status_code=status.HTTP_409_CONFLICT,
        )

    # ジョブを作成して登録
    job = DatasetCreateJob(
        job_type=JobType.COPY,
        dataset_type=dataset_type,
        dataset_name=req.dataset_name,
        source_dataset_type=dataset_type,
        source_dataset_name=dataset_name,
    )
    await registry.register(job)

    # バックグラウンドタスクでジョブを実行
    background_tasks.add_task(execute_copy_job, job, registry)

    return ORJSONResponse({"datasetId": job.job_id}, status_code=status.HTTP_200_OK)
