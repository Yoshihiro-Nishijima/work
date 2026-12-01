from __future__ import annotations

from configparser import RawConfigParser
from os import PathLike
from pathlib import Path
from typing import Final

from pydantic.dataclasses import dataclass

from aiapp.parameter.engineer import EngineerParameter
from aiapp.path import AiAppPath, AiAppTmpPath
from mbmmi.training.parameter.request_training import TrainingCountType
from mbmmi.training.parameter.user import UserParameter
from mbmmi.util import async_shutils

COMMON_SECTION: Final = "Common"


@dataclass(frozen=True)
class TrainingParameterSegmentation:
    iteration: int
    train_unit: TrainingCountType
    gpu: int
    input_file_list_path: str
    log_path: str
    model_file_path: str
    work_path: str
    category_num: int
    dummy_sample_ratio: int
    progress_file_path: str
    progress_interval: int
    metrics_file_path: str
    metrics_output_interval: int
    assessment_img_path: str
    assessment_process_num: int


async def write_training_parameter_files(
    gpu_id: int,
    ai_app_path: AiAppPath,
    ai_app_tmp_path: AiAppTmpPath,
    engineer_parameter: EngineerParameter,
    user_parameter: UserParameter,
) -> None:
    """学習に使用するファイルを作成(Segmentation)

    Args:
        gpu_id (int): 使用するGPU番号
        ai_app_path (AiAppPath): AiAppパス管理
        ai_app_tmp_path (AiAppTmpPath): AiAppパス管理(一時ファイル用)
        engineer_parameter (EngineerParameter): エンジニアパラメータ
        user_parameter (UserParameter): ユーザパラメータ
    """
    training_param = _create(
        gpu_id, ai_app_path, ai_app_tmp_path, engineer_parameter, user_parameter
    )
    await _write_training_parameter(
        training_param,
        ai_app_path.training_parameter_path(),
    )


def _create(
    gpu_id: int,
    ai_app_path: AiAppPath,
    ai_app_tmp_path: AiAppTmpPath,
    engineer_parameter: EngineerParameter,
    user_parameter: UserParameter,
) -> TrainingParameterSegmentation:
    """学習パラメータ(Segmentation)組立

    Args:
        gpu_id (int): 使用するGPU番号
        ai_app_path (AiAppPath): AiAppパス管理
        ai_app_tmp_path (AiAppTmpPath): AiAppパス管理(一時ファイル用)
        engineer_parameter (EngineerParameter): エンジニアパラメータ
        user_parameter (UserParameter): ユーザパラメータ
    Returns:
        TrainingParameterSegmentation 学習パラメータ
    """
    return TrainingParameterSegmentation(
        iteration=user_parameter.segments_training_count,
        train_unit=user_parameter.segments_training_count_type,
        gpu=gpu_id,
        input_file_list_path=str(ai_app_path.input_file_list_path()),
        log_path=str(ai_app_path.training_log_path()),
        model_file_path=str(ai_app_path.model_file_dir()),
        work_path=str(ai_app_tmp_path.work_dir()),
        category_num=user_parameter.number_of_segments,
        dummy_sample_ratio=user_parameter.dummy_ratio,
        progress_file_path=str(ai_app_tmp_path.progress_flie_path()),
        progress_interval=engineer_parameter.progress_interval,
        metrics_file_path=str(ai_app_tmp_path.metrics_file_path()),
        metrics_output_interval=engineer_parameter.metrics_output_interval,
        assessment_img_path=str(ai_app_path.assessment_img_dir()),
        assessment_process_num=10,
    )


async def _write_training_parameter(
    param: TrainingParameterSegmentation,
    file_path: str | bytes | PathLike[str] | PathLike[bytes],
) -> None:
    """学習パラメータファイル(Segmentation)書き込み

    Args:
        param (TrainingParameterSegmentation): 学習パラメータ
        file_path (str | bytes | PathLike[str] | PathLike[bytes]):
            学習パラメータファイルパス
    """
    config = RawConfigParser()
    # optionの変換処理は行わない
    config.optionxform = lambda option: option

    config[COMMON_SECTION] = {
        "Iteration": param.iteration,
        "TrainUnit": param.train_unit,
        "GPU": param.gpu,
        "IInputFileListPath": param.input_file_list_path,
        "ILogFilePath": param.log_path,
        "OModelFilePath": param.model_file_path,
        "WorkPath": param.work_path,
        "CategoryNum": param.category_num,
        "DummySampleRatio": param.dummy_sample_ratio,
        "OProgressFilePath": param.progress_file_path,
        "ProgressInterval": param.progress_interval,
        "OMetricsFilePath": param.metrics_file_path,
        "MetricsOutputInterval": param.metrics_output_interval,
        "OAssessmentImgPath": param.assessment_img_path,
        "AssessmentProcessNum": param.assessment_process_num,
    }

    await async_shutils.write_config(
        Path(file_path),
        config,
        space_around_delimiters=False,
    )
