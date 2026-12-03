from logging import (
    Logger,
    getLogger,
)
from typing import Final

import aiapp.cli.progress as progress
import aiapp.parameter.preprocessing.d2d as parameter_preprocessing_d2d
import aiapp.parameter.training.d2d as parameter_training_d2d
import aiapp.parameter.training.segmentation as parameter_training_segmentation
import aiapp.training.training as training
from aiapp.cli.command_status import CommandStatus
from aiapp.cli.state import CliState
from aiapp.parameter.engineer import EngineerParameter
from aiapp.path import AiAppPath, AiAppTmpPath
from aiapp.preprocessing.common import FovSummary
from aiapp.preprocessing.d2d import PreprocessorD2D
from mbmmi.training.parameter.user import UserParameter
from mbmmi.util.async_shutils import copy_file
from mbmmi.util.async_tempdir import TemporaryDirectory

logger: Final[Logger] = getLogger(__name__)


async def train_d2d_segmentation(
    gpu_id: int,
    ai_app_path: AiAppPath,
    engineer_parameter: EngineerParameter,
    user_parameter: UserParameter,
    fov_list: list[FovSummary],
) -> CommandStatus:
    """D2D (Segmentation) 学習

    Args:
        gpu_id (int): 使用するGPU番号
        ai_app_path (AiAppPath): AiAppパス管理
        engineer_parameter (EngineerParameter): エンジニアパラメータ
        user_parameter (UserParameter): ユーザパラメータ
        fov_list (list[FovSummary]): 画像情報リスト
    Returns:
        CommandStatus: 成功ならば0、失敗ならば1以上(詳細はCommandStatus参照)
    """
    logger.info("Train_d2d_segmentation start.")

    logger.info("Preprocessing start.")
    try:
        await progress.write_cli_progress_file(
            progress.FlowNo.D2D_SEGMENTATION,
            progress.CliProgressStatus.PREPROCESSING,
            ai_app_path.cli_progress_file_path(),
        )
        param_list = await parameter_preprocessing_d2d.compose(
            ai_app_path, user_parameter, fov_list
        )
        logger.debug(f"param_list {param_list}")
        await parameter_preprocessing_d2d.write_parameter_file(
            str(ai_app_path.preprocessing_parameter_path()),
            user_parameter,
        )
        preprocessor = PreprocessorD2D(engineer_parameter, user_parameter)
        result_list = await preprocessor.run(param_list)
        if len(result_list) == 0:
            logger.error("All preprocessing failed.")
            return CommandStatus.PREPROCESSING_ERROR
    except (OSError, Exception):
        logger.exception("Preprocessing error.")
        return CommandStatus.PREPROCESSING_ERROR
    logger.info("Preprocessing complete.")

    logger.info("Training start.")
    async with TemporaryDirectory(prefix="aicli-") as tmp_dir:
        CliState.tmp_dir = tmp_dir
        ai_app_tmp_path = AiAppTmpPath(CliState.tmp_dir)
        logger.debug(f"Directory {CliState.tmp_dir} created.")
        try:
            await progress.write_cli_progress_file(
                progress.FlowNo.D2D_SEGMENTATION,
                progress.CliProgressStatus.TRAINING,
                ai_app_path.cli_progress_file_path(),
            )
            await parameter_training_d2d.write_training_parameter_files(
                gpu_id,
                ai_app_path,
                ai_app_tmp_path,
                engineer_parameter,
                user_parameter,
                result_list,
            )
        except (OSError, Exception):
            logger.exception("Training parameter files write error.")
            return CommandStatus.WRITE_ERROR

        try:
            await copy_file(
                AiAppPath.engine_d2d_system_parameter_path(),
                ai_app_path.copy_dest_system_parameter_path(),
            )
            await training.make_training_dirs_d2d(ai_app_path)
            await training.start(
                AiAppPath.engine_python_path(),
                AiAppPath.engine_d2d_script_path(),
                ai_app_path.copy_dest_system_parameter_path(),
                ai_app_path.training_parameter_path(),
            )
            await training.copy_result_files(ai_app_tmp_path, ai_app_path)
        except (OSError, Exception):
            logger.exception("Training error.")
            training.reset_gpu(gpu_id)
            return CommandStatus.TRAINING_ERROR
    CliState.tmp_dir = ""
    logger.info("Training complete.")

    logger.info("Training(segmentation) start.")
    async with TemporaryDirectory(prefix="aicli-") as tmp_dir:
        CliState.tmp_dir = tmp_dir
        logger.debug(f"Directory {CliState.tmp_dir} created.")
        ai_app_tmp_path = AiAppTmpPath(CliState.tmp_dir)

        try:
            await progress.write_cli_progress_file(
                progress.FlowNo.D2D_SEGMENTATION,
                progress.CliProgressStatus.TRAINING_SEGMENTATION,
                ai_app_path.cli_progress_file_path(),
            )
            await parameter_training_segmentation.write_training_parameter_files(
                gpu_id,
                ai_app_path,
                ai_app_tmp_path,
                engineer_parameter,
                user_parameter,
            )
        except (OSError, Exception):
            logger.exception("Training(segmentation) parameter files write error.")
            return CommandStatus.WRITE_ERROR

        try:
            await copy_file(
                AiAppPath.engine_segment_system_parameter_path(),
                ai_app_path.copy_dest_system_parameter_path(),
            )
            await training.make_training_dirs_d2d_segmentation(
                ai_app_path,
                ai_app_tmp_path,
            )
            await training.start(
                AiAppPath.engine_python_path(),
                AiAppPath.engine_segment_script_path(),
                ai_app_path.copy_dest_system_parameter_path(),
                ai_app_path.training_parameter_path(),
            )
            await training.copy_result_files(
                ai_app_tmp_path,
                ai_app_path,
                "_segmentation",
            )
            await progress.write_cli_progress_file(
                progress.FlowNo.D2D_SEGMENTATION,
                progress.CliProgressStatus.COMPLETED,
                ai_app_path.cli_progress_file_path(),
            )
        except (OSError, Exception):
            logger.exception("Training(segmentation) error.")
            training.reset_gpu(gpu_id)
            return CommandStatus.TRAINING_ERROR
    CliState.tmp_dir = ""
    logger.info("Training(segmentation) complete.")

    return CommandStatus.SUCCESS
