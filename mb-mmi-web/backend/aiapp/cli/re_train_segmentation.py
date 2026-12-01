from logging import (
    Logger,
    getLogger,
)
from typing import Final

import aiapp.cli.progress as progress
import aiapp.parameter.training.segmentation as parameter_training_segmentation
import aiapp.training.training as training
from aiapp.cli.command_status import CommandStatus
from aiapp.cli.state import CliState
from aiapp.parameter.engineer import EngineerParameter
from aiapp.path import AiAppPath, AiAppTmpPath
from aiapp.preprocessing.common import FovSummary
from mbmmi.training.parameter.user import UserParameter
from mbmmi.util.async_shutils import copy_file
from mbmmi.util.async_tempdir import TemporaryDirectory

logger: Final[Logger] = getLogger(__name__)


async def re_train_segmentation(
    gpu_id: int,
    ai_app_path: AiAppPath,
    engineer_parameter: EngineerParameter,
    user_parameter: UserParameter,
    fov_list: list[FovSummary],
) -> CommandStatus:
    """Segmentation (再実行)

    Args:
        gpu_id (int): 使用するGPU番号
        ai_app_path (AiAppPath): AiAppパス管理
        engineer_parameter (EngineerParameter): エンジニアパラメータ
        user_parameter (UserParameter): ユーザパラメータ
        fov_list (list[FovSummary]): 画像情報リスト
    Returns:
        CommandStatus: 成功ならば0、失敗ならば1以上(詳細はCommandStatus参照)
    """
    logger.info("Re_train_segmentation start.")

    logger.info("Training(Segmentation) start.")
    async with TemporaryDirectory(prefix="aicli-") as tmp_dir:
        CliState.tmp_dir = tmp_dir
        logger.debug(f"Directory {CliState.tmp_dir} created.")
        ai_app_tmp_path = AiAppTmpPath(CliState.tmp_dir)
        try:
            await progress.write_cli_progress_file(
                progress.FlowNo.RE_TRAIN_SEGMENTATION,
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
                progress.FlowNo.RE_TRAIN_SEGMENTATION,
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
