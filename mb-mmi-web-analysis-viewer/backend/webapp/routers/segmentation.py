from fastapi import APIRouter
from starlette.responses import FileResponse, HTMLResponse

from webapp.templates import index_html

router = APIRouter()


@router.get("/{name}", tags=["pages"], response_class=HTMLResponse)
async def segmentation():
    return FileResponse(index_html)
