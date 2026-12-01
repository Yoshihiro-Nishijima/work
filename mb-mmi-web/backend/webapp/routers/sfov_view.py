from fastapi import APIRouter
from fastapi.responses import FileResponse, HTMLResponse

from webapp.templates import index_html

router = APIRouter(default_response_class=FileResponse)


@router.get("/{name}/{mfov}/{sfov}", tags=["pages"], response_class=HTMLResponse)
async def sfov_view():
    return FileResponse(index_html)
