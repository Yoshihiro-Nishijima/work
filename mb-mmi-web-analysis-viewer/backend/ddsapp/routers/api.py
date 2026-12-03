from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import PlainTextResponse, Response
from starlette.status import HTTP_304_NOT_MODIFIED

from ddsapp.store import DesignStoreView

router = APIRouter()


@router.get("/designs")
def list_designs(request: Request) -> Response:
    store: DesignStoreView = request.state.design_store
    etag = store.etag()
    headers = {"etag": etag}

    if etag == request.headers.get("if-none-match", None):
        return Response(headers=headers, status_code=HTTP_304_NOT_MODIFIED)
    else:
        return Response(
            headers=headers, media_type="application/json", content=store.to_json()
        )


@router.get("/designs/{name}/status")
def get_design_status(name: str, request: Request) -> Response:
    store: DesignStoreView = request.state.design_store

    try:
        return PlainTextResponse(store[name].status)
    except KeyError as exc:
        raise HTTPException(404, "Design not found") from exc
