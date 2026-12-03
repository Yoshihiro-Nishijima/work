from enum import StrEnum
from typing import NotRequired, TypedDict


class TrainingType(StrEnum):
    D2D = "D2D"
    D2DB = "D2DB"


class TrainingCountType(StrEnum):
    EPOCH = "Epoch"
    ITERATION = "Iteration"


class RequestTrainingParameter(TypedDict):
    # 共通
    trainingType: TrainingType
    modelName: str
    baseTrainingType: str
    baseModelName: str
    resultName: str
    isSegmentationTraining: bool
    isReTraining: NotRequired[bool]

    # D2D
    trainingCountType: TrainingCountType
    segmentsTrainingCountType: TrainingCountType
    trainingCount: int
    segmentsTrainingCount: int
    clipLimit: int
    blockSize: int
    sigmaColor: int
    sigmaSpace: int
    ratio: float
    numberOfSegments: int
    dummyRatio: int
    brightness: bool
    blur: bool
    zoom: bool
    segmentation: bool

    # D2DB
    iteration: int
    shadingCorrection: bool
    shadingLevel: int
    gaussFilter: bool
    gaussFilterLevel: int
    dyadic: bool

    # imageIdリスト
    imageIdList: list[int] | None


class CentralRequestTrainingParameter(TypedDict):
    # 共通
    trainingType: TrainingType
    modelName: str
    baseTrainingType: str
    baseModelName: str
    resultName: str

    # D2D
    trainingCountType: TrainingCountType
    segmentsTrainingCountType: TrainingCountType
    trainingCount: int
    segmentsTrainingCount: int
    clipLimit: int
    blockSize: int
    sigmaColor: int
    sigmaSpace: int
    ratio: float
    numberOfSegments: int
    dummyRatio: int
    brightness: bool
    blur: bool
    zoom: bool
    segmentation: bool

    # D2DB
    iteration: int
    shadingCorrection: bool
    shadingLevel: int
    gaussFilter: bool
    gaussFilterLevel: int
    dyadic: bool

    # imageIdリスト
    imageIdList: list[int] | None
