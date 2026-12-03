from fastapi import APIRouter
from fastapi.responses import FileResponse, HTMLResponse

from webapp.templates import index_html

router = APIRouter(default_response_class=FileResponse)


@router.get("/{name}", tags=["pages"], response_class=HTMLResponse)
async def adc_annotation():
    return FileResponse(index_html)
