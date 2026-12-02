import math
from typing import Annotated, Any, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


class HistogramSnapshotPreparationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    resultName: str = Field(min_length=1, max_length=255)
    forceRefresh: bool = False


class HistogramSnapshotReference(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    snapshotSetId: str
    snapshotId: str


class HistogramSnapshotReadyResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    kind: Literal["ready"]
    snapshot: HistogramSnapshotReference


class HistogramSnapshotCreatingResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    kind: Literal["creating"]
    jobId: str


HistogramSnapshotPreparationResponse = Annotated[
    HistogramSnapshotReadyResponse | HistogramSnapshotCreatingResponse,
    Field(discriminator="kind"),
]


class HistogramSnapshotGetResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    snapshot: HistogramSnapshotReference


class HistogramSnapshotJobError(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    code: str
    message: str


class HistogramSnapshotJobProgressResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    jobId: str
    status: Literal["PROCESSING", "COMPLETED", "FAILED", "CANCELED"]
    stage: Literal["VALIDATION", "COPYING", "FINALIZING"] | None
    progress: int | None = Field(default=None, ge=0, le=100)
    error: HistogramSnapshotJobError | None = None


class HistogramFilterCondition(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    field: str = Field(min_length=1)
    operator: str = Field(min_length=1)
    value: Any | None = None


class HistogramSliderCondition(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    field: str = Field(min_length=1)
    lower: float
    upper: float

    @model_validator(mode="after")
    def validate_range(self):
        if (
            not math.isfinite(self.lower)
            or not math.isfinite(self.upper)
            or self.lower > self.upper
        ):
            raise ValueError("slider range must be finite and ordered")
        return self


class HistogramCategoryNoCondition(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    kind: Literal["categoryNo"]
    value: int = Field(ge=1, le=10)


class HistogramUndefinedCategoryCondition(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    kind: Literal["undefined"]


HistogramCategorySelection = Annotated[
    HistogramCategoryNoCondition | HistogramUndefinedCategoryCondition,
    Field(discriminator="kind"),
]


class HistogramCategoryCondition(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    areaKey: int
    category: HistogramCategorySelection


class AnalysisViewerHistogramRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    snapshotSetId: str = Field(min_length=1)
    snapshotId: str = Field(min_length=1)
    field: str = Field(min_length=1)
    filterConditions: list[HistogramFilterCondition] = Field(default_factory=list)
    categoryConditions: list[HistogramCategoryCondition] | None = None
    sliderConditions: list[HistogramSliderCondition] = Field(default_factory=list)
