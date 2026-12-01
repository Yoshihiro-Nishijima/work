from fastapi import APIRouter

router = APIRouter()


@router.get("/d2db", summary="List Trainable D2DB Model Names")
def list_trainable_d2db_model_names(_q: str | None = None): ...


@router.get("/d2d")
def list_trainable_d2d_model_names(_q: str | None = None): ...
