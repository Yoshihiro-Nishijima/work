import json
from collections.abc import Sequence
from os import scandir
from typing import Annotated, Literal

from fastapi import APIRouter, Path, Request
from fastapi.responses import ORJSONResponse
from pydantic import BaseModel, Field

from webapp.dependencies import D2DModelPathDep

router = APIRouter()


class SegmentationInfoResponse(BaseModel):
    """セグメンテーション情報レスポンス"""

    exec: int = Field(..., description="セグメンテーション実行フラグ")
    numberOfSegments: int = Field(..., description="セグメント数")
    sensitivity: list[float] = Field(..., description="セグメント感度リスト")


@router.get(
    "/{type}",
    response_model=Sequence[str],
    response_description="モデル名リストをJSON形式で返す",
)
def list_model_names(
    request: Request,
    type_: Annotated[Literal["d2db", "d2d", "adc"], Path(alias="type")],
    q: str | None = None,
):
    """モデル名一覧の取得

    **データソース**
        - request.state.{type}_model_list

    """
    match type_:
        case "d2db":
            model_list = request.state.d2db_model_list
        case "d2d":
            model_list = request.state.d2d_model_list
        case "adc":
            model_list = request.state.adc_model_list
        case _:
            return ORJSONResponse([])

    return ORJSONResponse(model_list.search(q).to_list())


@router.get(
    "/{name}/segmentation-info",
    summary="Segmentation Info",
    response_model=SegmentationInfoResponse,
    response_description="セグメンテーション情報をJSON形式で返す",
)
def segmentation_info(model_path: D2DModelPathDep):
    """セグメンテーション情報の取得

    **データソース**
        - model_dir/learning_prm.json
        - model_dir/seg_sensitivity.json

    """
    ret = {}

    try:
        with open(model_path.learning_prm()) as learning_prm_file:
            learning_prm_json = json.load(learning_prm_file)
            ret["exec"] = learning_prm_json["Segmentation"]["Exec"]
            ret["numberOfSegments"] = learning_prm_json["Segmentation"][
                "NumberOfSegments"
            ]
    except FileNotFoundError:
        ret["exec"] = False
        ret["numberOfSegments"] = 0

    try:
        with open(model_path.seg_sensitivity()) as seg_sensitivity_file:
            seg_sensitivity_json = json.load(seg_sensitivity_file)
            ret["sensitivity"] = seg_sensitivity_json["Sensitivity"]
    except FileNotFoundError:
        ret["sensitivity"] = [100.0] * ret["numberOfSegments"]

    return ret


@router.get(
    "/{name}/segmentation-image-list",
    summary="Segmentation Images list",
    response_model=list[str],
    response_description="セグメンテーション画像名リストをJSON形式で返す",
)
def segmentation_image_list(model_path: D2DModelPathDep):
    """セグメンテーション画像名一覧の取得

    **データソース**
        - model_dir/dataset

    """
    with scandir(model_path.dataset()) as it:
        return sorted(entry.name for entry in it if entry.name.endswith(".png"))
