import subprocess
from logging import Logger, getLogger
from typing import Final

import anyio

import aiapp.training.importer as training
from aiapp.path import AiAppPath, AiAppTmpPath
from mbmmi.util.async_shutils import copy_file

logger: Final[Logger] = getLogger(__name__)


async def make_training_dirs_d2d(ai_app_path: AiAppPath):
    """学習(D2D)に使用するディレクトリを作成する

    作成対象: 学習モデル出力先、学習AIログ出力先

    Args:
        ai_app_path (AiAppPath): AiAppパス管理
    """
    model_dir = anyio.Path(ai_app_path.model_file_dir())
    await model_dir.mkdir(parents=True, exist_ok=True)

    log_dir = anyio.Path(ai_app_path.training_log_path()).parent
    await log_dir.mkdir(parents=True, exist_ok=True)


async def make_training_dirs_d2d_segmentation(
    ai_app_path: AiAppPath, ai_app_tmp_path: AiAppTmpPath
):
    """学習(D2D Segmentation)に使用するディレクトリを作成する

    作成対象: 学習モデル出力先、学習Engineの作業ディレクトリ、
             セグメンテーション推論画像出力ディレクトリ、
             学習AIログ出力先

    Args:
        ai_app_path (AiAppPath): AiAppパス管理
        ai_app_tmp_path (AiAppTmpPath): AiAppパス管理(一時ファイル用)
    """
    model_dir = anyio.Path(ai_app_path.model_file_dir())
    await model_dir.mkdir(parents=True, exist_ok=True)

    work_dir = anyio.Path(ai_app_tmp_path.work_dir())
    await work_dir.mkdir(parents=True, exist_ok=True)

    assessment_dir = anyio.Path(ai_app_path.assessment_img_dir())
    await assessment_dir.mkdir(parents=True, exist_ok=True)

    log_dir = anyio.Path(ai_app_path.training_log_path()).parent
    await log_dir.mkdir(parents=True, exist_ok=True)


async def make_training_dirs_d2db(
    ai_app_path: AiAppPath, ai_app_tmp_path: AiAppTmpPath
):
    """学習(D2DB)に使用するディレクトリを作成する

    作成対象: 学習モデル出力先、学習Engineの作業ディレクトリ、学習AIログ出力先

    Args:
        ai_app_path (AiAppPath): AiAppパス管理
        ai_app_tmp_path (AiAppTmpPath): AiAppパス管理(一時ファイル用)
    """
    model_dir = anyio.Path(ai_app_path.model_file_dir())
    await model_dir.mkdir(parents=True, exist_ok=True)

    work_dir = anyio.Path(ai_app_tmp_path.work_dir())
    await work_dir.mkdir(parents=True, exist_ok=True)

    log_dir = anyio.Path(ai_app_path.training_log_path()).parent
    await log_dir.mkdir(parents=True, exist_ok=True)


async def start(
    python_path: str,
    script_path: str,
    system_parameter_path: str,
    training_parameter_path: str,
):
    """学習開始

    Args:
        python_path (str): 学習Engine向けpythonのパス
        script_path (str): 学習メインスクリプトのパス
        system_parameter_path (str): システムパラメータファイルのパス
        training_parameter_path (str): 学習パラメータファイルのパス
    Returns:
        CommandStatus: 成功ならば0、失敗ならば1以上(詳細はCommandStatus参照)
    """
    await training.run_training(
        python_path,
        script_path,
        system_parameter_path,
        training_parameter_path,
    )


def reset_gpu(gpu_id: int):
    """GPU リセット

    GPUをリセットする。学習が異常終了した場合、GPUリセットが必要。

    Args:
        gpu_id (int): リセット対象のGPU番号
    """
    try:
        subprocess.run(
            ["sudo", "nvidia-smi", "--gpu-reset", "-i", str(gpu_id)],
            start_new_session=True,
            timeout=10,
            check=True,
        )
    except (subprocess.TimeoutExpired, subprocess.CalledProcessError):
        logger.exception(f"reset_gpu({gpu_id}) error.")


async def copy_result_files(
    ai_app_tmp_path: AiAppTmpPath, ai_app_path: AiAppPath, suffix: str = ""
):
    """学習結果ファイルコピー

    学習進捗ファイルと学習ロス値ファイルを WORK_DIR にコピーする

    Args:
        ai_app_tmp_path (AiAppTmpPath): AiAppパス管理(一時ファイル用)
        ai_app_path (AiAppPath): AiAppパス管理
        suffix (str): ファイル名(拡張子除く)の末尾に付加する文字
    """
    await copy_file(
        ai_app_tmp_path.progress_flie_path(),
        ai_app_path.progress_flie_path(suffix),
    )
    await copy_file(
        ai_app_tmp_path.metrics_file_path(),
        ai_app_path.metrics_file_path(suffix),
    )
