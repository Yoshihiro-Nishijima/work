# ruff: noqa: B009
import typing
from contextlib import suppress
from enum import StrEnum
from typing import Any, Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    RootModel,
    ValidationError,
    ValidationInfo,
    model_validator,
)
from pydantic_core import InitErrorDetails


class LayerType(StrEnum):
    ALL = "All"
    TARGET = "Target"
    LOWER = "Lower"


MatchingArea = Literal["Original", "2048", "1024", "512"]


class MatchingMethod(StrEnum):
    UNIQUE_PLANE = "Unique Plane"
    GRAD_DL = "Grad-DL"
    IMITATION = "Imitation"
    HIGH_DENSITY_IMITATION = "High-Density Imitation"
    HIGH_SPEED_IMITATION = "High-Speed Imitation"


ErosionMitigation = Literal[
    "Off",
    "1 pixel Erosion",
    "2 pixel Erosion",
    "3 pixel Erosion",
    "1 pixel Dilation",
    "2 pixel Dilation",
    "3 pixel Dilation",
]


class AlignmentMode(StrEnum):
    AUTO = "Auto"
    EDGE_BASED = "Edge-based"
    CONTRAST_BASED = "Contrast-based"


ReductionRatio = Literal["1/1", "1/2"]


class _BaseDesignMatching(BaseModel):
    model_config = ConfigDict(frozen=True)

    layer_type: LayerType = Field(LayerType.ALL, alias="layerType")
    search_area: int = Field(96, alias="searchArea", ge=2, le=96)
    matching_area: MatchingArea = Field("Original", alias="matchingArea")

    def __init__(self, **data: Any):
        with suppress(KeyError):
            data["layerType"] = data.pop("layer_type")

        with suppress(KeyError):
            data["searchArea"] = data.pop("search_area")

        with suppress(KeyError):
            data["matchingArea"] = data.pop("matching_area")

        super().__init__(**data)


class General(_BaseDesignMatching):
    model_config = ConfigDict(extra="allow")

    matching_method: Literal[
        MatchingMethod.UNIQUE_PLANE,
        MatchingMethod.GRAD_DL,
    ] = Field(MatchingMethod.GRAD_DL, alias="matchingMethod")

    def __init__(self, **data: Any):
        with suppress(KeyError):
            data["matchingMethod"] = data.pop("matching_method")

        if data.get("erosionMitigation") not in typing.get_args(ErosionMitigation):
            data["erosionMitigation"] = Imitation.model_fields[
                "erosion_mitigation"
            ].get_default()

        try:
            data["alignmentMode"] = AlignmentMode(data["alignmentMode"])
        except (KeyError, ValueError):
            data["alignmentMode"] = Imitation.model_fields[
                "alignment_mode"
            ].get_default()

        if data.get("reductionRatio") not in typing.get_args(ReductionRatio):
            data["reductionRatio"] = Imitation.model_fields[
                "reduction_ratio"
            ].get_default()

        super().__init__(**data)

    @property
    def erosion_mitigation(self) -> ErosionMitigation:
        return getattr(self, "erosionMitigation")

    @property
    def alignment_mode(self) -> AlignmentMode:
        return getattr(self, "alignmentMode")

    @property
    def reduction_ratio(self) -> ReductionRatio:
        return getattr(self, "reductionRatio")


class Imitation(_BaseDesignMatching):
    matching_method: Literal[
        MatchingMethod.IMITATION,
        MatchingMethod.HIGH_DENSITY_IMITATION,
        MatchingMethod.HIGH_SPEED_IMITATION,
    ] = Field(MatchingMethod.IMITATION, alias="matchingMethod")
    erosion_mitigation: ErosionMitigation = Field("Off", alias="erosionMitigation")
    alignment_mode: AlignmentMode = Field(AlignmentMode.AUTO, alias="alignmentMode")
    reduction_ratio: ReductionRatio = Field("1/1", alias="reductionRatio")

    def __init__(self, **data: Any):
        with suppress(KeyError):
            data["matchingMethod"] = data.pop("matching_method")

        with suppress(KeyError):
            data["erosionMitigation"] = data.pop("erosion_mitigation")

        with suppress(KeyError):
            data["alignmentMode"] = data.pop("alignment_mode")

        with suppress(KeyError):
            data["reductionRatio"] = data.pop("reduction_ratio")

        super().__init__(**data)


class DesignMatching(RootModel):
    model_config = ConfigDict(frozen=True)

    root: General | Imitation = Field(
        default_factory=General, discriminator="matching_method"
    )

    @property
    def layer_type(self):
        return self.root.layer_type

    @property
    def search_area(self):
        return self.root.search_area

    @property
    def matching_area(self):
        return self.root.matching_area

    @property
    def matching_method(self) -> MatchingMethod:
        return self.root.matching_method

    @property
    def erosion_mitigation(self):
        return self.root.erosion_mitigation

    @property
    def alignment_mode(self):
        return self.root.alignment_mode

    @property
    def reduction_ratio(self):
        return self.root.reduction_ratio

    @model_validator(mode="after")
    def check_matching(
        self,
        info: ValidationInfo,
    ) -> "DesignMatching":
        """Matchingモデルバリデータ

        - Layer Typeが"All"でない場合、
          designLayer[].typeに一致するものがあるか確認<br>
        - 一致するものがなかった場合、バリデーションエラーを返す

        Args:
            v (LayerType): 入力値
            info (ValidationInfo): バリデーションに関する情報
        Returns:
             LayerType: Layer Type
        """

        if info.context is None:
            return self

        common = info.context.get("common", None)

        # Layer Type バリデーション
        # designが無効、もしくは
        # Importedでなければバリデート不要
        if (
            common is None
            or (not common.design.enabled)
            or common.design.design_type != "Imported"
        ):
            return self

        # All ならば常にOK
        if self.layer_type == "All":
            return self

        errors = []

        layer_type_list = [layer.type for layer in common.design.design_layer]

        if self.layer_type not in layer_type_list:
            errors.append(
                InitErrorDetails(
                    type="value_error",
                    loc=(),
                    input=self.layer_type,
                    ctx={
                        "error": "The specified Layer Type is not "
                        "found in the Design layer/Type."
                    },
                )
            )
        if errors:
            raise ValidationError.from_exception_data("layer_type", errors)

        return self
