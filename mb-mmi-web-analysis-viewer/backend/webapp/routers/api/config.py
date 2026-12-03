from pathlib import Path
from typing import Literal

from fastapi import APIRouter
from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    TypeAdapter,
    ValidationError,
    field_validator,
)
from pydantic_core import InitErrorDetails
from starlette.responses import Response

from webapp.dependencies import ConfigPathDep
from webapp.routers.api.atomic_open import atomic_open


class DefectDisplay(BaseModel):
    """欠陥表示設定"""

    model_config = ConfigDict(frozen=True)

    name: str = Field(..., description="欠陥名")
    color: str = Field(..., description="表示色 例: '#FF0000'")


router = APIRouter()


@router.get(
    "/defect-display",
    response_model=list[DefectDisplay],
    response_description="欠陥表示設定のリストをJSON形式で返す",
)
def get_defect_display(config_path: ConfigPathDep):
    """欠陥表示設定の取得

    **データソース**
        - `config_dir/defect-display.json`

    """
    # defect-display.jsonは変化するので FileResponse で ETag を返してはいけない
    return Response(
        Path(config_path.defect_display()).read_bytes(), media_type="application/json"
    )


@router.put(
    "/defect-display",
    response_description="空レスポンスを返す",
)
def save_defect_display(config_path: ConfigPathDep, rows: list[DefectDisplay]):
    """欠陥表示設定の保存

    **保存先**
        - `config_dir/defect-display.json`

    """
    data = TypeAdapter(list[DefectDisplay]).dump_json(rows, indent=2)

    with atomic_open(config_path.defect_display(), "wb") as f:
        f.write(data)


class UploadDestination(BaseModel):
    """アップロード先"""

    name: str = Field(..., description="サーバー名")
    address: str = Field(..., description="サーバーアドレス")
    dir: str = Field(..., description="アップロード先ディレクトリ")


class UploadConfig(BaseModel):
    """アップロード設定"""

    model_config = ConfigDict(frozen=True)

    version: Literal["1.2", "1.8"] = Field(..., description="設定バージョン")
    servers: list[UploadDestination] = Field(
        ..., description="アップロード先サーバーリスト 最大20件 name重複不可"
    )

    @field_validator("servers")
    @classmethod
    def check_servers(cls, v: list[UploadDestination]) -> list[UploadDestination]:
        """servers バリデータ

        - Serversは最大20件
        - name は重複不可

        Args:
            v (list[UploadDestination]): 入力Destinationリスト

        Returns:
            list[UploadDestination]: Destinationリスト
        """
        errors = []

        # serversは20件まで
        if len(v) > 20:
            errors.append(
                InitErrorDetails(
                    type="value_error",
                    loc=(),
                    input=len(v),
                    ctx={"error": "max servers num is 20."},
                )
            )

        # name重複チェック
        names = set()
        for idx, server in enumerate(v):
            if server.name not in names:
                names.add(server.name)
                continue
            # name重複あり
            errors.append(
                InitErrorDetails(
                    type="value_error",
                    loc=(idx,),
                    input=server,
                    ctx={"error": f"duplicate name. {server.name}"},
                )
            )

        if len(errors) > 0:
            raise ValidationError.from_exception_data("servers", errors)
        return v


@router.get(
    "/upload",
    response_model=UploadConfig,
    response_description="アップロード設定をJSON形式で返す",
)
def get_upload(config_path: ConfigPathDep):
    """アップロード設定の取得

    **データソース**
        - `config_dir/upload.json`

    """
    return Response(
        Path(config_path.upload()).read_bytes(), media_type="application/json"
    )


@router.put(
    "/upload",
    response_description="空レスポンスを返す",
)
def put_upload(config_path: ConfigPathDep, conf: UploadConfig):
    """アップロード設定の保存

    **保存先**
        - `config_dir/upload.json`

    """
    data = TypeAdapter(UploadConfig).dump_json(conf, indent=2)
    with atomic_open(config_path.upload(), "wb") as f:
        f.write(data)
