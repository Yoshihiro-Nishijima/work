from __future__ import annotations

from configparser import RawConfigParser
from os import PathLike
from pathlib import Path
from typing import Final

from pydantic.dataclasses import dataclass

from aiapp.mb_lib._preprocessing._ail.d2d import (  # type: ignore 外部ライブラリのため
    PreprocessingResult,
)
from aiapp.parameter.engineer import EngineerParameter
from aiapp.path import AiAppPath, AiAppTmpPath
from mbmmi.training.parameter.request_training import TrainingCountType
from mbmmi.training.parameter.user import UserParameter
from mbmmi.util import async_shutils

COMMON_SECTION: Final = "Common"


@dataclass(frozen=True)
class TrainingParameterD2D:
    iteration: int
    train_unit: TrainingCountType
    gpu: int
    input_file_list_path: str
    log_path: str
    model_file_path: str
    progress_file_path: str
    progress_interval: int
    metrics_file_path: str
    metrics_output_interval: int
    work_path: str


async def write_training_parameter_files(
    gpu_id: int,
    ai_app_path: AiAppPath,
    ai_app_tmp_path: AiAppTmpPath,
    engineer_parameter: EngineerParameter,
    user_parameter: UserParameter,
    result_list: list[PreprocessingResult],
) -> None:
    """学習に使用するファイルを作成(D2D)

    Args:
        gpu_id (int): 使用するGPU番号
        ai_app_path (AiAppPath): AiAppパス管理
        ai_app_tmp_path (AiAppTmpPath): AiAppパス管理(一時ファイル用)
        engineer_parameter (EngineerParameter): エンジニアパラメータ
        user_parameter (UserParameter): ユーザパラメータ
        result_list (PreprocessingResult): 前処理結果リスト
    """
    await _write_input_file_list(result_list, ai_app_path.input_file_list_path())
    training_param = _create(
        gpu_id, ai_app_path, ai_app_tmp_path, engineer_parameter, user_parameter
    )
    await _write_training_parameter(
        training_param,
        ai_app_path.training_parameter_path(),
    )


async def _write_input_file_list(
    result_list: list[PreprocessingResult],
    file_path: str | bytes | PathLike[str] | PathLike[bytes],
) -> None:
    """学習画像一覧ファイル(D2D)書き込み

    Args:
        result_list (PreprocessingResult): 前処理結果リスト
        file_path (str | bytes | PathLike[str] | PathLike[bytes]):
            学習画像一覧ファイル
    """
    file_list = sorted([f"{result.output_image_path}\n" for result in result_list])
    await async_shutils.write(Path(file_path), "".join(file_list))


def _create(
    gpu_id: int,
    ai_app_path: AiAppPath,
    ai_app_tmp_path: AiAppTmpPath,
    engineer_parameter: EngineerParameter,
    user_parameter: UserParameter,
) -> TrainingParameterD2D:
    """学習パラメータ(D2D)組立

    Args:
        gpu_id (int): 使用するGPU番号
        ai_app_path (AiAppPath): AiAppパス管理
        ai_app_tmp_path (AiAppTmpPath): AiAppパス管理(一時ファイル用)
        engineer_parameter (EngineerParameter): エンジニアパラメータ
        user_parameter (UserParameter): ユーザパラメータ
    Returns:
        TrainingParameterD2D 学習パラメータ
    """
    return TrainingParameterD2D(
        iteration=user_parameter.training_count,
        train_unit=user_parameter.training_count_type,
        gpu=gpu_id,
        input_file_list_path=str(ai_app_path.input_file_list_path()),
        log_path=str(ai_app_path.training_log_path()),
        model_file_path=str(ai_app_path.model_file_dir()),
        progress_file_path=str(ai_app_tmp_path.progress_flie_path()),
        progress_interval=engineer_parameter.progress_interval,
        metrics_file_path=str(ai_app_tmp_path.metrics_file_path()),
        metrics_output_interval=engineer_parameter.metrics_output_interval,
        work_path=str(ai_app_tmp_path.work_dir()),
    )


async def _write_training_parameter(
    param: TrainingParameterD2D,
    file_path: str | bytes | PathLike[str] | PathLike[bytes],
) -> None:
    """学習パラメータファイル(D2D)書き込み

    Args:
        param (TrainingParameterD2D): 学習パラメータ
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
        "OProgressFilePath": param.progress_file_path,
        "ProgressInterval": param.progress_interval,
        "OMetricsFilePath": param.metrics_file_path,
        "MetricsOutputInterval": param.metrics_output_interval,
        "WorkPath": param.work_path,
    }
    await async_shutils.write_config(
        Path(file_path),
        config,
        space_around_delimiters=False,
    )
