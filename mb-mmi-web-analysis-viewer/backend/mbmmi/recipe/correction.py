from typing import Any

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    ValidationError,
    ValidationInfo,
    ValidatorFunctionWrapHandler,
    field_validator,
)
from pydantic_core import InitErrorDetails

from mbmmi.recipe._validators import check_job_type_wrap
from mbmmi.recipe.common import JobType

from .digital_abcc import DigitalABCC


class Correction(BaseModel):
    model_config = ConfigDict(frozen=True, populate_by_name=True)

    mag_x: float = Field(1.0, alias="correctionMagX", ge=0.5, le=1.5)
    mag_y: float = Field(1.0, alias="correctionMagY", ge=0.5, le=1.5)
    rotation: float = Field(0.0, alias="correctionRotation", ge=-190, le=190)
    digital_abcc: DigitalABCC = Field(alias="digitalABCC", default_factory=DigitalABCC)

    # noinspection PyNestedDecorators
    @field_validator("digital_abcc", mode="wrap")
    @classmethod
    def check_digital_abcc(
        cls, v: Any, handler: ValidatorFunctionWrapHandler, info: ValidationInfo
    ) -> Any:
        common = info.context.get("common")
        job_type = common.job_type if common else None

        if (
            job_type in (JobType.MATCHING, JobType.D2D, JobType.C2C)
            and v.get("enabled", False) is True
            and v.get("method", None)
            not in [
                "Deep Curve Estimation",
                "Global Linear Correction",
            ]
        ):
            raise ValidationError.from_exception_data(
                "model",
                [
                    InitErrorDetails(
                        type="value_error",
                        loc=(),
                        input=v,
                        ctx={"error": "enabled is True bat method is None."},
                    )
                ],
            )

        return (
            DigitalABCC.model_validate(v)
            if v.get("enabled", False) is False
            else check_job_type_wrap(
                (JobType.MATCHING, JobType.D2D, JobType.C2C), v, handler, info
            )
        )
