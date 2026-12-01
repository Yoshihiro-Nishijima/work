from fastapi import APIRouter
from fastapi.responses import FileResponse

from webapp.dependencies import D2DModelPathDep

router = APIRouter(default_response_class=FileResponse)


@router.get(
    "/{name}/{result_no}-{area_no}-{mfov_no}-{sfov_no}-segmentation.png",
    tags=["images"],
    summary="Segmentation image",
)
async def segmentation_image(
    result_no: int,
    area_no: int,
    mfov_no: int,
    sfov_no: int,
    model_path: D2DModelPathDep,
):
    return FileResponse(model_path.segmentation(result_no, area_no, mfov_no, sfov_no))


@router.get(
    "/{name}/{result_no}-{area_no}-{mfov_no}-{sfov_no}-sem.bmp",
    tags=["images"],
    summary="preprocessed SEM image",
)
async def sem_image(
    result_no: int,
    area_no: int,
    mfov_no: int,
    sfov_no: int,
    model_path: D2DModelPathDep,
):
    return FileResponse(model_path.sem(result_no, area_no, mfov_no, sfov_no))
