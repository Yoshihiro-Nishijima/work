from http import HTTPStatus
from os import stat
from typing import Annotated, Literal
from zipfile import ZipFile

from anyio.to_thread import run_sync
from fastapi import APIRouter, Path, status
from fastapi.responses import FileResponse, HTMLResponse, RedirectResponse, Response
from mbmmi.result.image import ReferenceMFov
from sqlalchemy import select

from webapp.dependencies import (
    ImagesDBDep,
    ResultPathDep,
    TOOLDataNameFromResultNameDep,
)
from webapp.templates import index_html

router = APIRouter(default_response_class=FileResponse)


@router.get("/{name}", tags=["pages"], response_class=HTMLResponse)
async def result_viewer():
    return FileResponse(index_html)


@router.get(
    "/{name}/{mfov_no}-{sfov_no}-sem.bmp",
    tags=["images"],
    summary="SEM Image",
    status_code=HTTPStatus.PERMANENT_REDIRECT,
    response_class=RedirectResponse,
)
async def sem_image(
    mfov_no: Annotated[int, Path(gt=0)],
    sfov_no: Annotated[int, Path(gt=0)],
    tool_data_name: TOOLDataNameFromResultNameDep,
):
    return RedirectResponse(
        url=f"/tool-data/{tool_data_name}/{mfov_no}-{sfov_no}-sem.bmp",
        status_code=HTTPStatus.PERMANENT_REDIRECT,
    )


@router.get(
    "/{name}/{mfov_no}-{sfov_no}-ref{ref_no}.bmp",
    tags=["images"],
    summary="Reference Image",
    status_code=HTTPStatus.PERMANENT_REDIRECT,
    response_class=RedirectResponse,
)
async def reference_image(
    mfov_no: Annotated[int, Path(gt=0)],
    sfov_no: Annotated[int, Path(gt=0)],
    ref_no: Literal["1", "2"],
    tool_data_name: TOOLDataNameFromResultNameDep,
    conn: ImagesDBDep,
):
    # noinspection PyTypeChecker
    mfov_no = conn.execute(
        select(ReferenceMFov.mfov_no).where(
            ReferenceMFov.target == mfov_no, ReferenceMFov.ref_no == int(ref_no)
        )
    ).scalar_one()

    return RedirectResponse(
        url=f"/tool-data/{tool_data_name}/{mfov_no}-{sfov_no}-sem.bmp",
        status_code=HTTPStatus.PERMANENT_REDIRECT,
    )


@router.get(
    "/{name}/{mfov_no}-{sfov_no}-overlay.png",
    tags=["images"],
)
async def overlay_bitmap(
    mfov_no: Annotated[int, Path(gt=0)],
    sfov_no: Annotated[int, Path(gt=0)],
    result_path: ResultPathDep,
):
    # Try png first
    png_path = result_path.overlay(mfov_no, sfov_no)

    try:
        stat_result = await run_sync(stat, png_path)
        return FileResponse(png_path, media_type="image/png", stat_result=stat_result)
    except FileNotFoundError:
        pass

    # Fallback to legacy bmp format
    bmp_path = result_path.overlay_legacy(mfov_no, sfov_no)

    try:
        stat_result = await run_sync(stat, bmp_path)
        return FileResponse(bmp_path, media_type="image/bmp", stat_result=stat_result)
    except FileNotFoundError:
        # Cameraモードには存在しないので、404を返す
        return Response(status_code=status.HTTP_404_NOT_FOUND)


@router.get(
    "/{name}/{mfov_no}/{sfov_no}-{defect_no}-defect.png",
    tags=["images"],
    summary="Defect Thumbnail",
)
def defect_thumbnail(
    mfov_no: Annotated[int, Path(gt=0)],
    sfov_no: Annotated[int, Path(gt=0)],
    defect_no: Annotated[int, Path(gt=0)],
    result_path: ResultPathDep,
):
    try:
        zf = ZipFile(result_path.clipped_defect_images_archive(mfov_no, sfov_no))
    except FileNotFoundError:
        # ZIPファイルが存在しない場合は通常のファイルを返す
        return FileResponse(result_path.defect_thumbnail(mfov_no, sfov_no, defect_no))

    try:
        filename = f"{sfov_no:03d}_{defect_no:04d}.png"
        return Response(zf.read(filename), media_type="image/png")
    except KeyError:
        # ファイルがアーカイブに存在しない場合は通常のファイルを返す
        return FileResponse(result_path.defect_thumbnail(mfov_no, sfov_no, defect_no))
    finally:
        zf.close()


@router.get("/{name}/targets.arrow", tags=["arrow file"], summary="Get image No. list")
async def get_targets_arrow(result_path: ResultPathDep):
    """選択中imageNoリスト取得API

    Args:
        result_path (ResultPathDep): nameから生成したリザルトディレクトリのパス

    Returns:
        FileResponse: targets.arrowファイル
    """
    # TODO 暫定として固定ファイルを返す
    return FileResponse(result_path.targets_arrow(), filename="targets.arrow")
