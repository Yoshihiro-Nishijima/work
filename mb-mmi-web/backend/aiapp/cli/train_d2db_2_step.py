from logging import (
    Logger,
    getLogger,
)
from typing import Final

import aiapp.cli.progress as progress
import aiapp.parameter.preprocessing.d2db as parameter_preprocessing_d2db
import aiapp.parameter.training.d2db as parameter_training_d2db
import aiapp.training.training as training
from aiapp.cli.command_status import CommandStatus
from aiapp.cli.state import CliState
from aiapp.parameter.engineer import EngineerParameter
from aiapp.path import AiAppPath, AiAppTmpPath
from aiapp.preprocessing.common import FovSummary
from aiapp.preprocessing.d2db_2_step import PreprocessorD2DB2Step
from mbmmi.training.parameter.user import UserParameter
from mbmmi.util.async_shutils import copy_file
from mbmmi.util.async_tempdir import TemporaryDirectory

logger: Final[Logger] = getLogger(__name__)


async def train_d2db_2_step(
    gpu_id: int,
    ai_app_path: AiAppPath,
    engineer_parameter: EngineerParameter,
    user_parameter: UserParameter,
    fov_list: list[FovSummary],
) -> CommandStatus:
    """D2DB (2段階)学習

    Args:
        gpu_id (int): 使用するGPU番号
        ai_app_path (AiAppPath): AiAppパス管理
        engineer_parameter (EngineerParameter): エンジニアパラメータ
        user_parameter (UserParameter): ユーザパラメータ
        fov_list (list[FovSummary]): 画像情報リスト
    Returns:
        CommandStatus: 成功ならば0、失敗ならば1以上(詳細はCommandStatus参照)
    """
    logger.info("Train_d2db_2_step start.")

    logger.info("Preprocessing(1st) start.")
    try:
        await progress.write_cli_progress_file(
            progress.FlowNo.D2DB_2_STEP,
            progress.CliProgressStatus.PREPROCESSING_1ST,
            ai_app_path.cli_progress_file_path(),
        )
        param_list_1st = await parameter_preprocessing_d2db.compose_1st(
            ai_app_path, user_parameter, fov_list
        )
        logger.debug(f"param_list {param_list_1st}")
        preprocessor = PreprocessorD2DB2Step(
            ai_app_path, engineer_parameter, user_parameter
        )
        result_list_1st = await preprocessor.run1st(param_list_1st)
        if len(result_list_1st) == 0:
            logger.error("All preprocessing(1st) failed.")
            return CommandStatus.PREPROCESSING_ERROR
    except (OSError, Exception):
        logger.exception("Preprocessing(1st) error.")
        return CommandStatus.PREPROCESSING_ERROR
    logger.info("Preprocessing(1st) complete.")

    # 1回目の学習
    logger.info("Training(1st) start.")
    async with TemporaryDirectory(prefix="aicli-") as tmp_dir:
        CliState.tmp_dir = tmp_dir
        logger.debug(f"Directory {CliState.tmp_dir} created.")
        ai_app_tmp_path = AiAppTmpPath(CliState.tmp_dir)
        try:
            await progress.write_cli_progress_file(
                progress.FlowNo.D2DB_2_STEP,
                progress.CliProgressStatus.TRAINING_1ST,
                ai_app_path.cli_progress_file_path(),
            )
            await parameter_training_d2db.write_training_parameter_files_2_step(
                gpu_id,
                ai_app_path,
                ai_app_tmp_path,
                engineer_parameter,
                user_parameter,
                [result.result for result in result_list_1st],
            )
        except (OSError, Exception):
            logger.exception("Training parameter files(1st) write error.")
            return CommandStatus.WRITE_ERROR

        try:
            await copy_file(
                AiAppPath.engine_d2db_system_parameter_path(),
                ai_app_path.copy_dest_system_parameter_path(),
            )
            await training.make_training_dirs_d2db(ai_app_path, ai_app_tmp_path)
            await training.start(
                AiAppPath.engine_python_path(),
                AiAppPath.engine_d2db_script_path(),
                ai_app_path.copy_dest_system_parameter_path(),
                ai_app_path.training_parameter_path(),
            )
            await training.copy_result_files(ai_app_tmp_path, ai_app_path, "_1st")
        except (OSError, Exception):
            logger.exception("Training(1st) error.")
            training.reset_gpu(gpu_id)
            return CommandStatus.TRAINING_ERROR
    CliState.tmp_dir = ""
    logger.info("Training(1st) complete.")

    logger.info("Preprocessing(2nd) start.")
    try:
        await progress.write_cli_progress_file(
            progress.FlowNo.D2DB_2_STEP,
            progress.CliProgressStatus.PREPROCESSING_2ND,
            ai_app_path.cli_progress_file_path(),
        )
        param_list_2nd = parameter_preprocessing_d2db.compose_2nd(result_list_1st)
        logger.debug(f"param_list {param_list_2nd}")
        result_list_2nd = await preprocessor.run2nd(param_list_2nd)
        if len(result_list_2nd) == 0:
            logger.error("All preprocessing(2nd) failed.")
            return CommandStatus.PREPROCESSING_ERROR
    except (OSError, Exception):
        logger.exception("Preprocessing(2nd) error.")
        return CommandStatus.PREPROCESSING_ERROR
    logger.info("Preprocessing(2nd) complete.")

    # 2回目の学習
    logger.info("Training(2nd) start.")
    async with TemporaryDirectory(prefix="aicli-") as tmp_dir:
        CliState.tmp_dir = tmp_dir
        logger.debug(f"Directory {CliState.tmp_dir} created.")
        ai_app_tmp_path = AiAppTmpPath(CliState.tmp_dir)
        try:
            await progress.write_cli_progress_file(
                progress.FlowNo.D2DB_2_STEP,
                progress.CliProgressStatus.TRAINING_2ND,
                ai_app_path.cli_progress_file_path(),
            )
            await parameter_training_d2db.write_training_parameter_files_2_step(
                gpu_id,
                ai_app_path,
                ai_app_tmp_path,
                engineer_parameter,
                user_parameter,
                result_list_2nd,
            )
        except (OSError, Exception):
            logger.exception("Training parameter files(2nd) write error.")
            return CommandStatus.WRITE_ERROR

        try:
            await copy_file(
                AiAppPath.engine_d2db_system_parameter_path(),
                ai_app_path.copy_dest_system_parameter_path(),
            )
            await training.make_training_dirs_d2db(ai_app_path, ai_app_tmp_path)
            await training.start(
                AiAppPath.engine_python_path(),
                AiAppPath.engine_d2db_script_path(),
                ai_app_path.copy_dest_system_parameter_path(),
                ai_app_path.training_parameter_path(),
            )
            await training.copy_result_files(ai_app_tmp_path, ai_app_path, "_2nd")
            await progress.write_cli_progress_file(
                progress.FlowNo.D2DB_2_STEP,
                progress.CliProgressStatus.COMPLETED,
                ai_app_path.cli_progress_file_path(),
            )
        except (OSError, Exception):
            logger.exception("Training(2nd) error.")
            training.reset_gpu(gpu_id)
            return CommandStatus.TRAINING_ERROR
    CliState.tmp_dir = ""
    logger.info("Training(2nd) complete.")

    return CommandStatus.SUCCESS
