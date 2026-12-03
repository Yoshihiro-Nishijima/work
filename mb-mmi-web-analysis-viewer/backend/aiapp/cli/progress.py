import os
import re
from configparser import ConfigParser
from datetime import datetime, timedelta
from enum import IntEnum
from logging import getLogger
from pathlib import PurePath

import anyio

from mbmmi.training.job_info import JobProcessState
from mbmmi.util.async_shutils import read, readline, readlines, write

logger = getLogger(__name__)


class FlowNo(IntEnum):
    NO_FLOW = 0
    D2DB = 1
    D2DB_2_STEP = 2
    D2D = 3
    D2D_SEGMENTATION = 4
    RE_TRAIN_SEGMENTATION = 5
    SEGMENTATION = 6


class CliProgressStatus(IntEnum):
    UNKNOWN = 0
    PREPROCESSING = 11
    PREPROCESSING_1ST = 12
    PREPROCESSING_2ND = 13
    TRAINING = 31
    TRAINING_1ST = 32
    TRAINING_2ND = 33
    TRAINING_SEGMENTATION = 34
    COMPLETED = 100


def is_preprocessing(status: CliProgressStatus) -> bool:
    """ジョブが前処理実行中か判定する

    Args:
        status (CliProgressStatus): ジョブの実行中処理
    Returns:
        前処理実行中ならばTrue
    """
    return status in [
        CliProgressStatus.PREPROCESSING,
        CliProgressStatus.PREPROCESSING_1ST,
        CliProgressStatus.PREPROCESSING_2ND,
    ]


def is_training(status: CliProgressStatus) -> bool:
    """ジョブが学習実行中か判定する

    Args:
        status (CliProgressStatus): ジョブの実行中処理
    Returns:
        学習実行中ならばTrue
    """
    return status in [
        CliProgressStatus.TRAINING,
        CliProgressStatus.TRAINING_1ST,
        CliProgressStatus.TRAINING_2ND,
        CliProgressStatus.TRAINING_SEGMENTATION,
    ]


async def read_cli_progress_file(path: PurePath) -> tuple[FlowNo, CliProgressStatus]:
    """学習状況ファイル読み込み

    Args:
        path (PurePath): 学習状況ファイルパス
    Returns:
        tuple[FlowNo, CliProgressStatus]: 学習種類, 実行中処理
    """
    line = await read(path)
    elems = line.replace("\n", "").split(" ")
    return (FlowNo[elems[0]], CliProgressStatus[elems[1]])


async def write_cli_progress_file(
    flow_no: FlowNo, cli_progress_status: CliProgressStatus, path: PurePath
) -> None:
    """学習状況ファイル書き込み

    Args:
        flow_no (FlowNo): 学習種類
        cli_progress_status (CliProgressStatus): 実行中処理
        path (PurePath): 学習状況ファイルパス
    """
    await write(path, f"{flow_no.name} {cli_progress_status.name}\n")


async def count_files(directory_path: str, pattern: str = ".*\\.tif") -> int:
    """
    指定したディレクトリ内のファイル数を再帰的に数える

    Args:
        directory_path (str): ディレクトリのパス
        pattern (str): 対象ファイル名の正規表現

    Returns:
        int: ディレクトリ内のファイル数
    """
    target = re.compile(pattern)

    def _count():
        count = 0
        for _, __, files in os.walk(directory_path):
            count += sum((target.fullmatch(file) is not None) for file in files)
        return count

    file_count = await anyio.to_thread.run_sync(_count)
    return file_count


async def get_training_progress_state(
    path: str, execution_date: datetime
) -> tuple[int, int, datetime | None]:
    """学習進捗情報読み込み

    Args:
        path (PurePath): 学習パラメータファイルパス
        execution_date (datetime): 実行開始日時
    Returns:
        (int, int, datetime | None): 実行済み繰り返し数, 全繰り返し数, 予想終了日時
    """
    configparser = ConfigParser()
    read_file = await anyio.to_thread.run_sync(configparser.read, path)
    if len(read_file) == 0:
        return (0, 1, None)

    progress_file = configparser["Common"]["OProgressFilePath"]
    try:
        line = await readline(progress_file)
        (done, total) = line.split(" ")
    except FileNotFoundError:
        return (0, 1, None)

    metrics_file = configparser["Common"]["OMetricsFilePath"]
    try:
        lines = await readlines(metrics_file)
    except FileNotFoundError:
        return (int(done), int(total), None)

    finish_prospected_date = None
    if len(lines) != 0:
        (done_iter_str, _, elapsed_sec) = lines[-1].split(" ")
        done_iter = int(done_iter_str)
        if done_iter > 0:
            total_iter = configparser["Common"]["Iteration"]
            finish_prospected_date = execution_date + timedelta(
                seconds=float(elapsed_sec) / done_iter * int(total_iter)
            )

    return (int(done), int(total), finish_prospected_date)


progress_info_master = {
    FlowNo.D2DB: {
        CliProgressStatus.PREPROCESSING: {
            "process_state": JobProcessState.CREATING_LEARNING_DATA,
            "min_progress": 0,
            "max_progress": 0.5,
        },
        CliProgressStatus.TRAINING: {
            "process_state": JobProcessState.LEARNING,
            "min_progress": 0.5,
            "max_progress": 1,
        },
    },
    FlowNo.D2DB_2_STEP: {
        CliProgressStatus.PREPROCESSING_1ST: {
            "process_state": JobProcessState.CREATING_LEARNING_DATA,
            "min_progress": 0,
            "max_progress": 0.25,
        },
        CliProgressStatus.TRAINING_1ST: {
            "process_state": JobProcessState.CREATING_LEARNING_DATA,
            "min_progress": 0.25,
            "max_progress": 0.5,
        },
        CliProgressStatus.PREPROCESSING_2ND: {
            "process_state": JobProcessState.CREATING_LEARNING_DATA,
            "min_progress": 0.5,
            "max_progress": 0.75,
        },
        CliProgressStatus.TRAINING_2ND: {
            "process_state": JobProcessState.LEARNING,
            "min_progress": 0.75,
            "max_progress": 1,
        },
    },
    FlowNo.D2D: {
        CliProgressStatus.PREPROCESSING: {
            "process_state": JobProcessState.CREATING_LEARNING_DATA,
            "min_progress": 0,
            "max_progress": 0.5,
        },
        CliProgressStatus.TRAINING: {
            "process_state": JobProcessState.LEARNING,
            "min_progress": 0.5,
            "max_progress": 1,
        },
    },
    FlowNo.D2D_SEGMENTATION: {
        CliProgressStatus.PREPROCESSING: {
            "process_state": JobProcessState.CREATING_LEARNING_DATA,
            "min_progress": 0,
            "max_progress": 0.5,
        },
        CliProgressStatus.TRAINING: {
            "process_state": JobProcessState.CREATING_LEARNING_DATA,
            "min_progress": 0.5,
            "max_progress": 0.75,
        },
        CliProgressStatus.TRAINING_SEGMENTATION: {
            "process_state": JobProcessState.LEARNING,
            "min_progress": 0.75,
            "max_progress": 1,
        },
    },
    FlowNo.RE_TRAIN_SEGMENTATION: {
        CliProgressStatus.TRAINING_SEGMENTATION: {
            "process_state": JobProcessState.LEARNING,
            "min_progress": 0,
            "max_progress": 1,
        }
    },
}


def get_progress_info(
    flow_no: FlowNo, cli_progress_status: CliProgressStatus
) -> tuple[JobProcessState, float, float]:
    """ジョブの進捗に関する情報を取得

    Args:
        flow_no (FlowNo): 学習種類
        cli_progress_status (CliProgressStatus): 実行中処理
    Returns:
        (JobProcessState, float, float): ジョブのProcessState, 進捗下限値, 進捗上限値
    """
    info = progress_info_master[flow_no][cli_progress_status]
    return (info["process_state"], info["min_progress"], info["max_progress"])
