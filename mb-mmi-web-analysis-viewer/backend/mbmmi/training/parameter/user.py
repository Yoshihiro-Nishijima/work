from dataclasses import asdict
from pathlib import PurePath

from pydantic.dataclasses import dataclass

from mbmmi.training.parameter.request_training import (
    RequestTrainingParameter,
    TrainingCountType,
    TrainingType,
)
from mbmmi.util.async_shutils import read_json, write_json


@dataclass(frozen=True)
class UserParameter:
    # 共通
    training_type: TrainingType
    model_name: str
    result_name: str
    is_segmentation_training: bool | None = None
    is_re_training: bool | None = None

    # D2D
    training_count_type: TrainingCountType | None = None
    segments_training_count_type: TrainingCountType | None = None
    training_count: int | None = None
    segments_training_count: int | None = None
    clip_limit: int | None = None
    block_size: int | None = None
    sigma_color: int | None = None
    sigma_space: int | None = None
    ratio: float | None = None
    number_of_segments: int | None = None
    dummy_ratio: int | None = None
    brightness: bool | None = None
    blur: bool | None = None
    zoom: bool | None = None
    segmentation: bool | None = None

    # D2DB
    iteration: int | None = None
    shading_correction: bool | None = None
    shading_level: int | None = None
    gauss_filter: bool | None = None
    gauss_filter_level: int | None = None
    dyadic: bool | None = None


def _validate(name, value) -> None:
    if value is None:
        msg = f"{name} is None."
        raise TypeError(msg)


def _validate_user_parameter(param: UserParameter) -> None:
    match param.training_type:
        case TrainingType.D2D:
            _validate("training_count_type", param.training_count_type)
            _validate("clip_limit", param.clip_limit)
            _validate("block_size", param.block_size)
            _validate("sigma_color", param.sigma_color)
            _validate("sigma_space", param.sigma_space)
            _validate("ratio", param.ratio)
            _validate("number_of_segments", param.number_of_segments)
            _validate("dummy_ratio", param.dummy_ratio)
            _validate("brightness", param.brightness)
            _validate("blur", param.blur)
            _validate("zoom", param.zoom)
            _validate("segmentation", param.segmentation)
        case TrainingType.D2DB:
            _validate("iteration", param.iteration)
            _validate("shading_correction", param.shading_correction)
            _validate("shading_level", param.shading_level)
            _validate("gauss_filter", param.gauss_filter)
            _validate("gauss_filter_level", param.gauss_filter_level)
            _validate("dyadic", param.dyadic)
    return param


async def read_user_parameter_json(path: PurePath) -> UserParameter:
    """user_param.jsonファイルを読み込む

    Args:
        path (PurePath): user_param.jsonのパス
    Returns:
        UserParameter: ユーザパラメータ
    """
    json_data = await read_json(path)
    data = dict(json_data)
    return _validate_user_parameter(UserParameter(**data))


async def write_user_parameter_json(
    data: UserParameter,
    path: PurePath,
) -> None:
    """user_param.jsonファイルを書き込む

    Args:
        data (UserParameter): ユーザパラメータ
        path (PurePath): user_param.jsonのパス
    """
    await write_json(path, asdict(data))


def compose_user_parameter_from_api_request(
    param: RequestTrainingParameter,
) -> UserParameter:
    """Training実行API リクエストからユーザパラメータを作成する

    Args:
        param (RequestTrainingParameter): Training実行API リクエストのパラメータ
    Returns:
        UserParameter: ユーザパラメータ
    """
    return UserParameter(
        training_type=param["trainingType"],
        model_name=param["modelName"],
        is_segmentation_training=param["isSegmentationTraining"],
        is_re_training=param.get("isReTraining", False),
        result_name=param["resultName"],
        # D2D
        training_count_type=param.get("trainingCountType"),
        segments_training_count_type=param.get("segmentsTrainingCountType"),
        training_count=param.get("trainingCount"),
        segments_training_count=param.get("segmentsTrainingCount"),
        clip_limit=param.get("clipLimit"),
        block_size=param.get("blockSize"),
        sigma_color=param.get("sigmaColor"),
        sigma_space=param.get("sigmaSpace"),
        ratio=param.get("ratio"),
        number_of_segments=param.get("numberOfSegments"),
        dummy_ratio=param.get("dummyRatio"),
        brightness=param.get("brightness"),
        blur=param.get("blur"),
        zoom=param.get("zoom"),
        segmentation=param.get("segmentation"),
        # D2DB
        iteration=param.get("iteration"),
        shading_correction=param.get("shadingCorrection"),
        shading_level=param.get("shadingLevel"),
        gauss_filter=param.get("gaussFilter"),
        gauss_filter_level=param.get("gaussFilterLevel"),
        dyadic=param.get("dyadic"),
    )
