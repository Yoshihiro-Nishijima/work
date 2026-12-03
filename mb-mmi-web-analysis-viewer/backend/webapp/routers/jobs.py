from http import HTTPStatus

from fastapi import APIRouter
from fastapi.responses import FileResponse, RedirectResponse

router = APIRouter(default_response_class=FileResponse)


@router.get(
    "/{name}/{mfov_no}-{sfov_no}-sem.bmp",
    tags=["images"],
    summary="SEM Image",
    status_code=HTTPStatus.PERMANENT_REDIRECT,
    response_class=RedirectResponse,
)
async def sem_image(
    name: str,
    mfov_no: int,
    sfov_no: int,
):
    return RedirectResponse(
        url=f"/tool-data/{name.split('_', 2)[-1]}/{mfov_no}-{sfov_no}-sem.bmp",
        status_code=HTTPStatus.PERMANENT_REDIRECT,
    )
