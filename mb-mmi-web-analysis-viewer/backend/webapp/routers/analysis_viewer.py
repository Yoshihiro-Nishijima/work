from fastapi import APIRouter
from fastapi.responses import FileResponse, HTMLResponse

from webapp.templates import index_html

router = APIRouter(default_response_class=FileResponse)


@router.get("/{name}", tags=["pages"], response_class=HTMLResponse)
async def analysis_viewer(name: str):
    return FileResponse(index_html)
