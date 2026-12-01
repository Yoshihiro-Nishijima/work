from collections.abc import Sequence
from typing import Any, Literal, TypedDict

from mbmmi.recipe import Common


class ADR(TypedDict):
    defectNum: int
    shift: Sequence[int]
    shift2: Sequence[int]
    defectColumns: Sequence[
        Literal[
            "PixelSub",
            "Area",
            "TopLeft",
            "BottomRight",
            "Cog",
            "CogNm",
            "DCogNm",
            "WPixelSub",
            "WArea",
            "Abnormality",
            "Gray",
            "GrayDiff",
            "LayerTar",
            "LayerLow",
            "LayerLow2",
            "LayerRef",
            "Width",
            "Height",
            "CaugthBy",  # typoはエンジンのせい
            "DefectClass",
        ]
    ]
    defects: Sequence[Sequence[Any]]


class EngineResult(TypedDict):
    adr: ADR | None


class Defect(TypedDict):
    defectNo: int
    topLeftX: int
    topLeftY: int
    bottomRightX: int
    bottomRightY: int
    abnormality: float
    gray: int
    grayDiff: int
    width: float
    height: float
    layers: Sequence[int]
    caughtBy: int
    defectClass: int


def list_defects(result: EngineResult, common: Common) -> Sequence[Defect]:
    adr = result.get("adr")
    if not adr:
        return []

    defects = adr["defects"]
    if not defects:
        return []

    columns = {c: i for i, c in enumerate(adr["defectColumns"])}
    top_left = columns["TopLeft"]
    bottom_right = columns["BottomRight"]
    abnormality = columns["Abnormality"]
    gray = columns["Gray"]
    gray_diff = columns["GrayDiff"]
    width = columns["Width"]
    height = columns["Height"]
    caught_by = columns["CaugthBy"]

    if layer_order := common.design_layer_order():
        targets = columns["LayerTar"]
        lowers = columns["LayerLow"]
        lower2s = columns["LayerLow2"]
        references = columns.get("LayerRef")

        def get_layer(defect):
            return layer_order.map_from_order_bits(
                defect[targets],
                defect[lowers],
                defect[lower2s],
                defect[references] if references is not None else None,
            )
    else:
        empty = []

        def get_layer(_):
            return empty

    if defect_class := columns.get("DefectClass"):

        def get_defect_class(defect):
            return defect[defect_class]
    else:

        def get_defect_class(_):
            return 0

    return [
        Defect(
            defectNo=i,
            topLeftX=d[top_left][0],
            topLeftY=d[top_left][1],
            bottomRightX=d[bottom_right][0],
            bottomRightY=d[bottom_right][1],
            abnormality=d[abnormality],
            gray=d[gray],
            grayDiff=d[gray_diff],
            layers=get_layer(d),
            width=d[width],
            height=d[height],
            caughtBy=d[caught_by],
            defectClass=get_defect_class(d),
        )
        for i, d in enumerate(defects, 1)
    ]
