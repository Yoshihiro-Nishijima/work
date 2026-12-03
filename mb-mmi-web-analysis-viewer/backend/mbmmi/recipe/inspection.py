# ruff: noqa: B009
from collections.abc import Sequence
from contextlib import suppress
from functools import partial
from typing import TYPE_CHECKING, Annotated, Any, Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    RootModel,
    ValidationError,
    ValidationInfo,
    ValidatorFunctionWrapHandler,
    confloat,
    field_validator,
    model_validator,
)
from pydantic_core import InitErrorDetails

from mbmmi.recipe.design.imported import DesignLayer

from . import JobType
from ._validators import check_job_type_plain, check_job_type_wrap


class RangeSize(BaseModel):
    model_config = ConfigDict(frozen=True)

    min: float = Field(0.0, ge=0, le=12000)
    max: float = Field(12000.0, ge=0, le=12000)

    # noinspection PyShadowingBuiltins
    def __init__(self, *, min: float = 0.0, max: float = 12000.0):
        super().__init__(min=min, max=max)


class RangeGrayScale(BaseModel):
    model_config = ConfigDict(frozen=True)

    min: int = Field(0, ge=0, le=255)
    max: int = Field(255, ge=0, le=255)

    # noinspection PyShadowingBuiltins
    def __init__(self, *, min: int = 0, max: int = 255):
        super().__init__(min=min, max=max)


class RangeGrayScaleDiff(BaseModel):
    model_config = ConfigDict(frozen=True)

    min: int = Field(-255, ge=-255, le=255)
    max: int = Field(255, ge=-255, le=255)

    # noinspection PyShadowingBuiltins
    def __init__(self, *, min: int = -255, max: int = 255):
        super().__init__(min=min, max=max)


class Preprocessing(BaseModel):
    model_config = ConfigDict(frozen=True)

    brightness_contrast_correction: bool = Field(
        False, alias="brightnessContrastCorrection"
    )
    clip_limit: int = Field(2, alias="clipLimit", ge=1, le=999)
    block_size: int = Field(256, alias="blockSize", ge=128, le=4096)
    blur: bool = False
    sigma_color: int = Field(8, alias="sigmaColor", ge=1, le=100)
    sigma_space: int = Field(1, alias="sigmaSpace", ge=1, le=4)
    zoom: bool = False
    zoom_ratio: float = Field(1.0, alias="zoomRatio", ge=0.1, le=5.0)

    @model_validator(mode="before")
    @classmethod
    def normalize_keys(cls, data: Any) -> Any:
        if isinstance(data, dict):
            with suppress(KeyError):
                data["brightnessContrastCorrection"] = data.pop(
                    "brightness_contrast_correction"
                )

            with suppress(KeyError):
                data["clipLimit"] = data.pop("clip_limit")

            with suppress(KeyError):
                data["blockSize"] = data.pop("block_size")

            with suppress(KeyError):
                data["sigmaColor"] = data.pop("sigma_color")

            with suppress(KeyError):
                data["sigmaSpace"] = data.pop("sigma_space")

            with suppress(KeyError):
                data["zoomRatio"] = data.pop("zoom_ratio")

        return data

    @field_validator("clip_limit", "block_size", mode="wrap")
    @classmethod
    def check_brightness_contrast_correction(
        cls,
        v: Any,
        handler: ValidatorFunctionWrapHandler,
        info: ValidationInfo,
    ) -> Any:
        return (
            v
            if info.data.get("brightness_contrast_correction", False) is False
            else handler(v)
        )

    @field_validator("sigma_color", "sigma_space", mode="wrap")
    @classmethod
    def check_blur(
        cls,
        v: Any,
        handler: ValidatorFunctionWrapHandler,
        info: ValidationInfo,
    ) -> Any:
        return v if info.data.get("blur", False) is False else handler(v)

    @field_validator("zoom_ratio", mode="wrap")
    @classmethod
    def check_zoom(
        cls,
        v: Any,
        handler: ValidatorFunctionWrapHandler,
        info: ValidationInfo,
    ) -> Any:
        return v if info.data.get("zoom", False) is False else handler(v)


class Detection(BaseModel):
    model_config = ConfigDict(frozen=True)

    model: str = Field("", min_length=1, max_length=40, pattern="^[-_a-zA-Z0-9]*$")
    threshold: float = Field(3, ge=0, le=100)
    tolerance_distance: float = Field(1.0, alias="toleranceDistance", ge=0.0, le=5.0)
    positive_gain: int = Field(100, alias="positiveGain", ge=0, le=1000)
    negative_gain: int = Field(100, alias="negativeGain", ge=0, le=1000)
    search_area: int = Field(0, alias="searchArea", ge=0, le=5000)
    matching_downscale_factor: int = Field(
        3, alias="matchingDownscaleFactor", ge=2, le=6
    )
    algorithm_version: int = Field(1, ge=0, le=1, alias="algorithmVersion")

    @model_validator(mode="before")
    @classmethod
    def normalize_keys(cls, data: Any) -> Any:
        if isinstance(data, dict):
            with suppress(KeyError):
                data["adcModel"] = data.pop("adc_model")

            with suppress(KeyError):
                data["toleranceDistance"] = data.pop("tolerance_distance")

            with suppress(KeyError):
                data["positiveGain"] = data.pop("positive_gain")

            with suppress(KeyError):
                data["negativeGain"] = data.pop("negative_gain")

            with suppress(KeyError):
                data["searchArea"] = data.pop("search_area")

        return data

    @field_validator("model", mode="wrap")
    @classmethod
    def check_model(
        cls,
        v: Any,
        handler: ValidatorFunctionWrapHandler,
        info: ValidationInfo,
    ) -> Any:
        return check_job_type_wrap(
            (JobType.TRAINABLE_D2DB, JobType.TRAINABLE_D2D),
            v,
            handler,
            info,
            extra_validator=cls.validate_model_in_context,
        )

    @classmethod
    def validate_model_in_context(cls, v: str, info: ValidationInfo) -> str:
        """
        model フィールドに対するバリデーション処理。
        modelの値が、model_lists の中に存在するかを検証する。

        Args:
            v (str): バリデーション対象の model。

        Returns:
            str: バリデーションを通過した model。
        """

        model_lists = info.context.get("model_lists") if info.context else None
        if not model_lists:
            return v
        common = info.context.get("common", None)

        if common.job_type == JobType.TRAINABLE_D2DB:
            model_list = model_lists.d2db
        else:
            model_list = model_lists.d2d

        if v not in model_list:
            raise ValidationError.from_exception_data(
                "model",
                [
                    InitErrorDetails(
                        type="value_error",
                        loc=(),
                        input=v,
                        ctx={"error": f"'{v}' is not in {model_list}"},
                    )
                ],
            )

        return v

    check_search_area = field_validator("search_area", mode="wrap")(
        partial(check_job_type_wrap, (JobType.D2D,))
    )


class DefectGroup(RootModel):
    model_config = ConfigDict(frozen=True)

    class On(BaseModel):
        model_config = ConfigDict(frozen=True)

        grouping: Literal[True] = True
        distance: int = Field(10, ge=0, le=100000)

    class Off(BaseModel):
        model_config = ConfigDict(frozen=True, extra="allow")

        grouping: Literal[False] = False

        def __init__(self, **data: Any):
            if not isinstance(data.get("distance"), int):
                data["distance"] = DefectGroup.On.model_fields["distance"].get_default()

            super().__init__(**data)

    root: On | Off = Field(default_factory=Off, discriminator="grouping")

    @property
    def grouping(self) -> bool:
        return self.root.grouping

    @property
    def distance(self) -> int:
        return getattr(self.root, "distance")


class DefectFilter(BaseModel):
    model_config = ConfigDict(frozen=True)

    abnormality: float = Field(30.0, ge=0.0, le=30.0)
    width: RangeSize = Field(default_factory=RangeSize)
    height: RangeSize = Field(default_factory=RangeSize)
    grayscale: RangeGrayScale = Field(default_factory=RangeGrayScale)
    grayscale_diff: RangeGrayScaleDiff = Field(
        default_factory=RangeGrayScaleDiff, alias="grayscaleDiff"
    )
    if TYPE_CHECKING:
        layer: frozenset[int]
    else:
        layer: frozenset[Annotated[int, Field(strict=True, ge=0)]] = frozenset()

    layer_enabled: bool = Field(False, alias="layerEnabled")
    layer_coverage: int = Field(0, ge=0, le=100, alias="layerCoverage")
    layer_overlap: int = Field(1, ge=1, le=1000, alias="layerOverlap")

    @model_validator(mode="before")
    @classmethod
    def normalize_keys(cls, data: Any) -> Any:
        """grayscale_diff と layer_enabled を alias に正規化する。"""
        if isinstance(data, dict):
            with suppress(KeyError):
                data["grayscaleDiff"] = data.pop("grayscale_diff")

            with suppress(KeyError):
                data["layerEnabled"] = data.pop("layer_enabled")

        return data

    @model_validator(mode="after")
    def check_defect_filter(self, info: ValidationInfo) -> "DefectFilter":
        if info.context is None:
            return self

        errors = []

        common = info.context.get("common", None)

        # layer バリデーション
        # designが無効、もしくは
        # Imported、もしくは
        # layer_enabledがTrueでなければバリデート不要
        if (
            common is None
            or (not common.design.enabled)
            or common.design.design_type != "Imported"
            or self.layer_enabled is False
        ):
            return self

        layer_error = self.check_layer(common.design.design_layer)
        if layer_error:
            errors.append(layer_error)

        if len(errors) > 0:
            raise ValidationError.from_exception_data("layer_type", errors)

        return self

    def check_layer(self, design_layers: list[DesignLayer]) -> InitErrorDetails:
        if self.layer is None or len(self.layer) == 0:
            return None

        layer_id_list = [layer.layer_id for layer in design_layers]
        if all(i in layer_id_list for i in self.layer):
            return None

        return InitErrorDetails(
            type="value_error",
            loc=(),
            input=self.layer,
            ctx={"error": "The specified Layer is not found in the Design layerIDs."},
        )


class Clipping(BaseModel):
    model_config = ConfigDict(frozen=True)

    fov: float = Field(1.024, ge=0.135, le=3)


class DefectFeatureExtraction(BaseModel):
    model_config = ConfigDict(frozen=True)

    feature_angles: list[float] = Field(
        default_factory=lambda: [0.0, 45.0, 90.0, 135.0],
        alias="featureAngles",
        min_length=4,
        max_length=4,
    )

    @model_validator(mode="before")
    @classmethod
    def normalize_keys(cls, data: Any) -> Any:
        """featureAngles と feature_angles を正規化して受け付ける。"""
        if isinstance(data, dict):
            with suppress(KeyError):
                data["featureAngles"] = data.pop("feature_angles")

        return data

    @field_validator("feature_angles")
    @classmethod
    def check_feature_angles(cls, v: list[float]) -> list[float]:
        """featureAngles の値域を検証する。"""
        for angle in v:
            if angle < 0.0:
                raise ValueError("Input should be greater than or equal to 0")
            if angle >= 180.0:
                raise ValueError("Input should be less than 180")

        return v


class Inspection(BaseModel):
    model_config = ConfigDict(frozen=True)

    preprocessing: Preprocessing | Any = Field(default_factory=Preprocessing)
    detection: Detection = Field(default_factory=Detection)
    defect_feature_extraction: DefectFeatureExtraction = Field(
        default_factory=DefectFeatureExtraction, alias="defectFeatureExtraction"
    )
    defect_group: DefectGroup = Field(default_factory=DefectGroup, alias="defectGroup")
    defect_filters: list[DefectFilter] = Field(
        default_factory=lambda: [DefectFilter(abnormality=0.0)],
        alias="defectFilters",
        min_length=1,
        max_length=8,
    )
    clipping: Clipping = Field(default_factory=Clipping)
    seg_sensitivity: Sequence[confloat(ge=0, le=100)] = Field(  # type: ignore[valid-type]
        default_factory=list, alias="segSensitivity", max_length=10
    )

    @model_validator(mode="before")
    @classmethod
    def normalize_keys(cls, data: Any) -> Any:
        if isinstance(data, dict):
            with suppress(KeyError):
                data["defectGroup"] = data.pop("defect_group")

            with suppress(KeyError):
                data["defectFilters"] = data.pop("defect_filters")

            with suppress(KeyError):
                data["segSensitivity"] = data.pop("seg_sensitivity")

        return data

    check_preprocessing = field_validator("preprocessing", mode="plain")(
        partial(check_job_type_plain, Preprocessing, (JobType.D2D, JobType.C2C))
    )
