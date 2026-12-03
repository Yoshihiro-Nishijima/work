from collections.abc import Sequence
from contextlib import suppress
from functools import partial
from typing import TYPE_CHECKING, Annotated, Any

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    ValidationError,
    ValidationInfo,
    ValidatorFunctionWrapHandler,
    field_validator,
    model_validator,
)
from pydantic_core import InitErrorDetails

from ._validators import check_job_type_wrap
from .common import JobType


class ADC(BaseModel):
    model_config = ConfigDict(frozen=True)

    enabled: bool = Field(False)
    model: str = Field("", min_length=1, max_length=40, pattern="^[-_a-zA-Z0-9]*$")
    if TYPE_CHECKING:
        upload_classes: Sequence[int]
    else:
        upload_classes: Sequence[Annotated[int, Field(strict=True, gt=0, le=10)]] = (
            Field(default_factory=lambda: list(range(1, 11)), alias="uploadClasses")
        )

    @model_validator(mode="before")
    @classmethod
    def normalize_keys(cls, data: Any) -> Any:
        if isinstance(data, dict):
            with suppress(KeyError):
                data["uploadClasses"] = data.pop("upload_classes")

        return data

    check_enabled = field_validator("enabled", mode="wrap")(
        partial(
            check_job_type_wrap,
            frozenset(
                (
                    JobType.TRAINABLE_D2DB,
                    JobType.TRAINABLE_D2D,
                    JobType.D2D,
                    JobType.C2C,
                )
            ),
        )
    )

    @field_validator("model", mode="wrap")
    @classmethod
    def check_model(
        cls,
        v: Any,
        handler: ValidatorFunctionWrapHandler,
        info: ValidationInfo,
    ) -> Any:
        return (
            v
            if info.data.get("enabled", False) is False
            else check_job_type_wrap(
                cls.check_enabled.args[0],
                v,
                handler,
                info,
                extra_validator=cls.validate_model_in_context,
            )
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
        model_list = model_lists.adc if model_lists else []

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

    @field_validator("upload_classes", mode="wrap")
    @classmethod
    def check_upload_classes(
        cls,
        v: Any,
        handler: ValidatorFunctionWrapHandler,
        info: ValidationInfo,
    ) -> Any:
        return (
            v
            if info.data.get("enabled", False) is False
            else check_job_type_wrap(cls.check_enabled.args[0], v, handler, info)
        )


def ensure_adc_compatibility(mode: Any) -> None:
    with suppress(AttributeError):
        if mode.get("adc") is not None:
            return

        inspection = mode.get("inspection")

        if inspection is None:
            return

        detection = inspection.get("detection")

        if detection is None:
            return

        adc = {}

        match detection.get("adc"):
            case bool(enabled):
                del detection["adc"]
                adc["enabled"] = enabled

        match detection.get("adcModel"):
            case str(model):
                del detection["adcModel"]
                adc["model"] = model

        mode["adc"] = adc
