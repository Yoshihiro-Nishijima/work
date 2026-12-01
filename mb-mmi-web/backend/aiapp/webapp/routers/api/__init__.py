from fastapi import APIRouter

from . import (
    models,
    trainings,
)

router = APIRouter()

router.include_router(models.router, prefix="/models", tags=["models"])
router.include_router(trainings.router, prefix="/trainings", tags=["trainings"])
