import json

from fastapi import APIRouter
from fastapi.responses import ORJSONResponse
from pydantic import BaseModel, Field

from webapp.dependencies import SettingsDep

router = APIRouter()


class StorageUsageItem(BaseModel):
    available: str = Field(..., description="利用可能なストレージ容量(例: '100TB')")
    use: str = Field(..., description="使用率(例: '20%')")


class StorageUsageResponse(BaseModel):
    tool_data: StorageUsageItem = Field(..., alias="toolData")
    result: StorageUsageItem


@router.get(
    "",
    response_model=StorageUsageResponse,
    response_description="現在のストレージ使用量をJSON形式で返す",
)
def get_storage_usage(settings: SettingsDep):
    """ストレージ使用量の取得

    **データソース**
        - `run_dir/storage.json`

    """
    # 使用量は変化するので FileResponse で ETag を返してはいけない
    return ORJSONResponse(json.loads(settings.storage_usage.read_bytes()))
