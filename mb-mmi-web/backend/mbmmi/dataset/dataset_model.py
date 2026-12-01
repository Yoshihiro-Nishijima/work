"""Dataset関連モデル"""

from typing import Union

import polars as pl
from pydantic import BaseModel, ConfigDict, Field

from mbmmi.dataset.table import Dataset

# dataset, annotation, predicted の3つのArrowテーブルを返す関数の戻り値型
ArrowTableTuple = tuple[pl.LazyFrame, pl.LazyFrame, pl.LazyFrame]


class AddDatasetSourceBase(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    source_type: str = Field(..., alias="sourceType")


class AddDatasetSourceResult(AddDatasetSourceBase):
    source_type: str = "Result"
    result_name: str = Field(..., alias="resultName")
    recipe_name: str = Field(..., alias="recipeName")
    execution_date: int = Field(..., alias="executionDate")


class AddDatasetSourceDataset(AddDatasetSourceBase):
    source_type: str = "Dataset"
    dataset_name: str = Field(..., alias="datasetName")
    dataset_type: str = Field(..., alias="datasetType")


class AddDatasetRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    dataset_type: str = Field(..., alias="datasetType")
    dataset_name: str = Field(..., alias="datasetName")
    sources: list[Union[AddDatasetSourceResult | AddDatasetSourceDataset]]


class AddDatasetResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    dataset_id: str = Field(..., alias="datasetId")


class DatasetSearchResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    total: int
    results: list[Dataset]


class DatasetDefectInfo(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    dataset_id: int = Field(None, alias="datasetId")
    tool_execution_date: int = Field(None, alias="toolExecutionDate")
    tool_name: str = Field(None, alias="toolName")
    result_execution_date: int = Field(None, alias="resultExecutionDate")
    result_name: str = Field(None, alias="resultName")
    class_name: str = Field(None, alias="className")
    recipe_name: str = Field(None, alias="recipeName")
    defect_id: int = Field(None, alias="defectId")
    chip_x: int = Field(None, alias="chipX")
    chip_y: int = Field(None, alias="chipY")
    coord_x: float = Field(None, alias="coordX")
    coord_y: float = Field(None, alias="coordY")
    abnormality: float = Field(None)
    m_fov_no: int = Field(None, alias="mFOVno")
    s_fov_no: int = Field(None, alias="sFOVno")
    defect_no: int = Field(None, alias="defectNo")
    width: int = Field(None)
    height: int = Field(None)
    area: int = Field(None)
    caught_by: int = Field(None, alias="caughtBy")
    top_left_x: int = Field(None, alias="topLeftX")
    top_left_y: int = Field(None, alias="topLeftY")
    bottom_right_x: int = Field(None, alias="bottomRightX")
    bottom_right_y: int = Field(None, alias="bottomRightY")
    gray: int = Field(None)
    gray_diff: int = Field(None, alias="grayDiff")
    layers: list[int] = Field(None)
    category: int = Field(None)
    predicted: int = Field(None)
    src: str = Field(None)
    blob: str = Field(None)
    ref1: str = Field(None)
    ref2: str = Field(None)


# Arrowテーブルのカラム名から DatasetDefectInfo のPythonフィールド名へのマッピング
defect_rename_map = {
    "id": "m_fov_no",
    "iid": "s_fov_no",
    "idx": "defect_no",
    "rect_left": "top_left_x",
    "rect_top": "top_left_y",
    "rect_right": "bottom_right_x",
    "rect_bottom": "bottom_right_y",
}


def get_alias_to_field_map() -> dict[str, str]:
    """
    DatasetDefectInfoのaliasからPythonフィールド名へのマッピングを取得

    Returns:
        alias名 → Pythonフィールド名のマッピング辞書
    """
    return {
        field_info.alias: field_name
        for field_name, field_info in DatasetDefectInfo.model_fields.items()
        if field_info.alias
    }


def get_field_to_arrow_map() -> dict[str, str]:
    """
    Pythonフィールド名からArrowカラム名へのマッピングを取得

    Returns:
        Pythonフィールド名 → Arrowカラム名のマッピング辞書 (defect_rename_mapの逆)
    """
    return {v: k for k, v in defect_rename_map.items()}


def get_alias_to_arrow_map() -> dict[str, str]:
    """
    aliasからArrowカラム名への直接マッピングを取得

    get_alias_to_field_map()とget_field_to_arrow_map()を結合したマッピング
    defect_rename_mapに含まれないフィールドは、Pythonフィールド名がそのままArrowカラム名となる

    Returns:
        alias名 → Arrowカラム名のマッピング辞書
    """
    alias_to_field = get_alias_to_field_map()
    field_to_arrow = get_field_to_arrow_map()

    return {
        alias: field_to_arrow.get(field, field)
        for alias, field in alias_to_field.items()
    }


class DefectSearchResponse(BaseModel):
    total: int
    results: list[DatasetDefectInfo]


class DatasetCategoryUpdateItem(BaseModel):
    id: int
    category: int


class DatasetCategoryUpdateRequest(BaseModel):
    updates: list[DatasetCategoryUpdateItem]


class DatasetCategoryUpdateResponse(BaseModel):
    total_updated: int = Field(..., alias="totalUpdated")


class DatasetCategoryMappingItem(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    from_category: int = Field(..., alias="fromCategory")
    to_category: int = Field(..., alias="toCategory")


class DatasetCategoryMappingRequest(BaseModel):
    updates: list[DatasetCategoryMappingItem]


class AddDatasetProgressResponse(BaseModel):
    progress: int
    status: str
    error_code: str | None = None
    source_type: str | None = None
    metadata: dict | None = None


class CopyDatasetRequest(BaseModel):
    dataset_name: str = Field(..., alias="datasetName")
