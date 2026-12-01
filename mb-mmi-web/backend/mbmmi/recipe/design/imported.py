from collections.abc import Collection, Iterable, Sequence
from contextlib import suppress
from itertools import chain, repeat
from typing import Any

from pydantic import BaseModel, ConfigDict, Field

from .enum import LayerType, Process, Tone


class Layer(BaseModel):
    model_config = ConfigDict(frozen=True)

    layer_no: int = Field(..., alias="layerNo", ge=0, le=2147483647)
    datatype: int = Field(..., alias="dataType", ge=0, le=2147483647)
    filter_dilation_x: int = Field(0, alias="filterDilationX", ge=-100, le=100)
    filter_dilation_y: int = Field(0, alias="filterDilationY", ge=-100, le=100)

    def __init__(self, **data: Any):
        with suppress(KeyError):
            data["layerNo"] = data.pop("layer_no")

        with suppress(KeyError):
            data["dataType"] = data.pop("datatype")

        with suppress(KeyError):
            data["filterDilationX"] = data.pop("filter_dilation_x")

        with suppress(KeyError):
            data["filterDilationY"] = data.pop("filter_dilation_y")

        super().__init__(**data)


class DesignLayer(BaseModel):
    model_config = ConfigDict(frozen=True)

    layer_id: int = Field(..., alias="layerID", ge=0, le=2147483647)
    type: LayerType
    tone: Tone
    process: Process
    layers: list[Layer] = Field(default_factory=list, min_length=1)

    def __init__(self, **data: Any):
        with suppress(KeyError):
            data["layerID"] = data.pop("layer_id")

        super().__init__(**data)


class OrderedLayerIDs:
    def __init__(self, ids: Sequence[int]):
        self._ids = ids

    def map_from_order_bits(self, order_bits: int) -> Collection[int]:
        ids: set[int] = set()
        order = 0
        n = len(self._ids)

        while order_bits > 0 and order < n:
            if order_bits & 1:
                ids.add(self._ids[order])
            order_bits >>= 1
            order += 1

        return ids


class LayerOrder:
    def __init__(self, design_layers: Iterable[DesignLayer]):
        """DesignLayer IterableからLayerOrderを作成する"""
        targets: list[int] = []
        lowers: list[int] = []
        lower2s: list[int] = []
        references: list[int] = []

        for layer in design_layers:
            match layer.type:
                case LayerType.TARGET:
                    targets.extend(repeat(layer.layer_id, len(layer.layers)))
                case LayerType.LOWER:
                    lowers.extend(repeat(layer.layer_id, len(layer.layers)))
                case LayerType.LOWER2:
                    lower2s.extend(repeat(layer.layer_id, len(layer.layers)))
                case LayerType.REFERENCE:
                    references.extend(repeat(layer.layer_id, len(layer.layers)))

        self._targets = OrderedLayerIDs(targets)
        self._lowers = OrderedLayerIDs(lowers)
        self._lower2s = OrderedLayerIDs(lower2s)
        self._references = OrderedLayerIDs(references)

    def map_from_order_bits(
        self,
        target_order_bits: int,
        lower_order_bits: int,
        lower2_order_bits: int,
        reference_order_bits: int | None,
    ) -> Sequence[int]:
        """
        Orderビットフラグに対応するLayer IDを返す

        :param target_order_bits: Target layerのOrderビットフラグ (0-1023)
        :param lower_order_bits: Lower layerのOrderビットフラグ (0-1023)
        :param lower2_order_bits: Lower2 layerのOrderビットフラグ (0-1023)
        :param reference_order_bits: Reference layerのOrderビットフラグ (0-1023)
        :rtype: Layer IDのソート済みシーケンス
        """
        return sorted(
            chain(
                self._targets.map_from_order_bits(target_order_bits),
                self._lowers.map_from_order_bits(lower_order_bits),
                self._lower2s.map_from_order_bits(lower2_order_bits),
                self._references.map_from_order_bits(reference_order_bits)
                if reference_order_bits is not None
                else (),
            )
        )
