import os
from logging import (
    DEBUG,
    INFO,
    FileHandler,
    Formatter,
    Logger,
    StreamHandler,
    getLogger,
)
from pathlib import PurePath
from typing import Final

import click
from anyio import run
from mbmmi.config._utils import validate_directory
from mbmmi.env import init_settings
from mbmmi.training.parameter.image_id_list import read_image_id_list_json
from mbmmi.training.parameter.user import UserParameter, read_user_parameter_json
from mbmmi.training.path import WorkDirPath

import aiapp.cli.re_train_segmentation as re_train_segmentation
import aiapp.cli.train_d2d as train_d2d
import aiapp.cli.train_d2d_segmentation as train_d2d_segmentation
import aiapp.cli.train_d2db as train_d2db
import aiapp.cli.train_d2db_2_step as train_d2db_2_step
from aiapp.cli.command_status import CommandStatus
from aiapp.cli.progress import FlowNo
from aiapp.cli.signal_handler import reset_signal_handlers, set_signal_handlers
from aiapp.cli.state import CliState
from aiapp.config import IS_MOCKED_PREPROCESSING, IS_MOCKED_TRAINING
from aiapp.parameter.configure import Configure, is_valid_gpu_id, read_configure_json
from aiapp.parameter.engineer import EngineerParameter, read_engineer_parameter_toml
from aiapp.path import AiAppPath
from aiapp.preprocessing.common import FovSummary, get_fov_summary_list

# aiapp 全体のログ設定をするため、name=aiappとする
logger: Final[Logger] = getLogger("aiapp")


def compose_flow_no(
    engineer_parameter: EngineerParameter,
    user_parameter: UserParameter,
) -> FlowNo:
    """使用処理フロー決定

    Args:
        engineer_parameter (EngineerParameter): エンジニアパラメータ
        user_parameter (UserParameter): ユーザパラメータ

    Returns:
        FlowNo: 処理フロー番号
    """
    match user_parameter.training_type:
        case "D2DB":
            return (
                FlowNo.D2DB_2_STEP
                if engineer_parameter.should_use_2_step
                else FlowNo.D2DB
            )
        case "D2D":
            if user_parameter.is_segmentation_training:
                return (
                    FlowNo.RE_TRAIN_SEGMENTATION
                    if user_parameter.is_re_training
                    else FlowNo.D2D_SEGMENTATION
                )
            return FlowNo.D2D

    return FlowNo.NO_FLOW


def set_logger(level: int = INFO, log_file: str | None = None) -> None:
    """ロガー設定

    Args:
        level (str): ログレベル. default=INFO
        log_file (str): ログファイルパス. default=AiAppPath.log()
    """
    logger.setLevel(level)
    formatter = Formatter("[%(asctime)s] %(levelname)s %(message)s")

    # ログファイル設定
    if not log_file:
        fh = FileHandler(AiAppPath.default_cli_log_path())
    else:
        log_file_path = PurePath(log_file)
        validate_directory(log_file_path.parent)
        fh = FileHandler(log_file_path)

    fh.formatter = formatter
    logger.addHandler(fh)

    # 画面出力設定
    sh = StreamHandler()
    sh.formatter = formatter
    logger.addHandler(sh)


help_string = """WORK_DIR: Working directory.
Save user parameter file and Image ID List in advance.
After the training, output the result files here.\n
GPU_ID: The GPU number to use for training."""


@click.command(help=help_string)
@click.argument("work_dir", required=True, type=click.STRING)
@click.argument("gpu_id", type=click.INT, default=0)
@click.option("--debug", is_flag=True, help="DEBUG Log Level.")
@click.option("--log", type=click.STRING, default=None, help="Log file path.")
def main(work_dir, gpu_id, debug, log):
    """メイン関数

    Args:
        work_dir (str): 作業ディレクトリ。
        あらかじめ、UIで設定したユーザパラメータと選択画像IDリストのファイルを格納しておく。
        学習結果のモデルは、このディレクトリに出力される。
        gpu_id (int): 使用するGPU番号。0以上の整数。
        省略可能。省略したときは0を使用する。
    Returns:
        CommandStatus: 成功ならば0、失敗ならば1以上(詳細はCommandStatus参照)
    """
    set_signal_handlers()
    if debug:
        set_logger(DEBUG, log)
    else:
        set_logger(log_file=log)

    try:
        init_settings()
    except (OSError, Exception):
        logger.exception("Init_setting fail.")
        reset_signal_handlers()
        return CommandStatus.OTHER_ERROR
    else:
        logger.debug("Init Settings Directories.")

    logger.info(f"Training CLI start. WORK_DIR=[{work_dir}] GPU_ID=[{gpu_id}]")
    if IS_MOCKED_PREPROCESSING:
        logger.warning("Preprocessing is mock.")
    if IS_MOCKED_TRAINING:
        logger.warning("Training is mock.")
    result = run(training_cli, work_dir, gpu_id)
    logger.info(f"Training CLI end. status=[{result}]")
    reset_signal_handlers()
    os._exit(result)


async def training_cli(work_dir: str, gpu_id: int) -> CommandStatus:
    """CLIメイン関数

    Args:
        work_dir (str): 作業ディレクトリ。
        gpu_id (int): 使用するGPU番号。
    Returns:
        CommandStatus: 成功ならば0、失敗ならば1以上(詳細はCommandStatus参照)
    """
    try:
        (
            configure,
            engineer_parameter,
            user_parameter,
            fov_list,
        ) = await read_parameter_files(work_dir)
    except (OSError, Exception):
        return CommandStatus.READ_ERROR

    if not is_valid_gpu_id(configure, gpu_id):
        logger.error("Invalid GPU_NO.")
        return CommandStatus.OTHER_ERROR

    CliState.gpu_id = gpu_id

    ai_app_path = AiAppPath(work_dir)

    flow_no = compose_flow_no(engineer_parameter, user_parameter)
    match flow_no:
        case FlowNo.D2DB:
            result = await train_d2db.train_d2db(
                gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
            )
        case FlowNo.D2DB_2_STEP:
            result = await train_d2db_2_step.train_d2db_2_step(
                gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
            )
        case FlowNo.D2D:
            result = await train_d2d.train_d2d(
                gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
            )
        case FlowNo.D2D_SEGMENTATION:
            result = await train_d2d_segmentation.train_d2d_segmentation(
                gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
            )
        case FlowNo.RE_TRAIN_SEGMENTATION:
            result = await re_train_segmentation.re_train_segmentation(
                gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
            )
        case FlowNo.SEGMENTATION:
            result = await train_segmentation(
                gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
            )
        case _:
            logger.error("flow_no error.")
            return CommandStatus.OTHER_ERROR

    return result


async def read_parameter_files(
    work_dir: str,
) -> tuple[Configure, EngineerParameter, UserParameter, list[FovSummary]]:
    """各種パラメータ読込

    Args:
        work_dir (str): 作業ディレクトリ。
    Returns:
        tuple[Configure, EngineerParameter, UserParameter, list[FovSummary]]:
            パラメータ
    """
    try:
        configure = await read_configure_json(AiAppPath.configure_path())
    except (OSError, Exception):
        logger.exception("Configure file read error.")
        raise

    try:
        engineer_parameter = await read_engineer_parameter_toml(
            AiAppPath.engineer_parameter_path()
        )
    except (OSError, Exception):
        logger.exception("Engineer parameter file read error.")
        raise

    try:
        work_dir_path = WorkDirPath(work_dir)
        user_parameter = await read_user_parameter_json(
            work_dir_path.user_parameter_path()
        )
    except (OSError, Exception):
        logger.exception("User parameter file read error.")
        raise

    try:
        image_id_list = await read_image_id_list_json(
            work_dir_path.image_id_list_path()
        )
    except (OSError, Exception):
        logger.exception("Image Id List file read error.")
        raise

    try:
        fov_list = get_fov_summary_list(image_id_list)
    except (OSError, Exception):
        logger.exception("Image db read error.")
        raise

    return (configure, engineer_parameter, user_parameter, fov_list)


async def train_segmentation():
    """Segmentation (未実装)"""
    logger.warning("training_segmentation is not implemented.")
