from typing import Any, Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    RootModel,
)
from pydantic.alias_generators import to_camel


class DeepCurveEstimation(BaseModel):
    model_config = ConfigDict(
        frozen=True, extra="allow", populate_by_name=True, alias_generator=to_camel
    )

    enabled: bool = False
    method: Literal["Deep Curve Estimation"] = "Deep Curve Estimation"
    percentile_threshold: float = Field(0.0, ge=0.0, le=95.0)
    downscaling_factor: int = Field(8, ge=1, le=20)
    contrast_gain: float = Field(1.5, ge=0.1, le=5.0)
    brightness_bias: int = Field(0, ge=0, le=50)

    def __init__(self, **data: Any):
        data.setdefault(
            "shadows", GlobalLinearCorrection.model_fields["shadows"].get_default()
        )
        data.setdefault(
            "midtones", GlobalLinearCorrection.model_fields["midtones"].get_default()
        )
        data.setdefault(
            "highlights",
            GlobalLinearCorrection.model_fields["highlights"].get_default(),
        )

        super().__init__(**data)


class GlobalLinearCorrection(BaseModel):
    model_config = ConfigDict(frozen=True, extra="allow")

    enabled: bool = False
    method: Literal["Global Linear Correction"] = "Global Linear Correction"
    shadows: int = Field(0, ge=-1, le=255)
    midtones: int = Field(128, ge=0, le=255)
    highlights: int = Field(255, ge=-1, le=255)

    def __init__(self, **data: Any):
        data.setdefault(
            "percentileThreshold",
            DeepCurveEstimation.model_fields["percentile_threshold"].get_default(),
        )
        data.setdefault(
            "downscalingFactor",
            DeepCurveEstimation.model_fields["downscaling_factor"].get_default(),
        )
        data.setdefault(
            "contrastGain",
            DeepCurveEstimation.model_fields["contrast_gain"].get_default(),
        )
        data.setdefault(
            "brightnessBias",
            DeepCurveEstimation.model_fields["brightness_bias"].get_default(),
        )

        super().__init__(**data)


class NoMethod(BaseModel):
    model_config = ConfigDict(frozen=True, extra="allow")

    enabled: bool = False
    method: Literal[None] = None


class DigitalABCC(RootModel):
    model_config = ConfigDict(frozen=True)

    root: DeepCurveEstimation | GlobalLinearCorrection | NoMethod = Field(
        default_factory=DeepCurveEstimation, discriminator="method"
    )
