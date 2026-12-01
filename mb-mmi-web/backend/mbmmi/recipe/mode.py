from functools import partial
from typing import Any, Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    PositiveInt,
    ValidationInfo,
    field_validator,
)

from ._validators import check_job_type_plain
from .adc import ADC
from .common import JobType
from .correction import Correction
from .inspection import Inspection
from .matching import DesignMatching


class _BaseMode(BaseModel):
    model_config = ConfigDict(frozen=True)

    fileid: Literal["MB-MMI-Mode"] = Field("MB-MMI-Mode", alias="fileID")
    version: PositiveInt = 1
    revision: PositiveInt = 1
    comment: str = Field("", max_length=40, pattern=r"^[-_a-zA-Z0-9]*$")

    @field_validator("version", mode="after")
    @classmethod
    def current_version(cls, _v: int):
        return 1

    @field_validator("revision", mode="after")
    @classmethod
    def current_revision(cls, _v: int):
        return 1


class Mode(_BaseMode):
    matching: DesignMatching | Any = Field(default_factory=DesignMatching)
    inspection: Inspection | Any = Field(default_factory=Inspection)
    adc: ADC | Any = Field(default_factory=ADC)
    correction: Correction | Any = Field(default_factory=Correction)

    @field_validator("matching", mode="plain")
    @classmethod
    def check_matching(cls, v: dict[str, Any], info: ValidationInfo) -> Any:
        common = info.context.get("common") if info.context else None
        if not common:
            return v
        if common.job_type in {JobType.MATCHING, JobType.TRAINABLE_D2DB}:
            return DesignMatching.model_validate(v, context=info.context)

        if (
            common.job_type in {JobType.TRAINABLE_D2D, JobType.D2D, JobType.C2C}
            and common.design.enabled
        ):
            return DesignMatching.model_validate(v, context=info.context)

        return v

    check_inspection = field_validator("inspection", mode="plain")(
        partial(
            check_job_type_plain,
            Inspection,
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

    check_adc = field_validator("adc", mode="plain")(
        partial(
            check_job_type_plain,
            ADC,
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

    check_correction = field_validator("correction", mode="plain")(
        partial(
            check_job_type_plain,
            Correction,
            frozenset(
                (
                    JobType.MATCHING,
                    JobType.TRAINABLE_D2DB,
                    JobType.TRAINABLE_D2D,
                    JobType.D2D,
                    JobType.C2C,
                )
            ),
        )
    )


class WildMode(_BaseMode):
    matching: Any = None
    inspection: Any = None
    adc: Any = None
    correction: Any = None
