import os
from datetime import datetime
from pathlib import Path

import anyio
from anyio import sleep

import aiapp.cli.progress as cli_progress
import mbmmi.training.parameter.user as user
from aiapp.job.job import TrainingJob
from aiapp.job.manager import JobManager
from aiapp.model.file_manager import ModelFileManager
from aiapp.parameter.configure import read_configure_json
from aiapp.path import AiAppPath
from aiapp.webapp.logging import logger
from aiapp.webapp.model import get_model_file_manager
from mbmmi.env import get_settings
from mbmmi.training.job_info import JobProcessState
from mbmmi.training.path import TrainingModelPath, WorkDirPath

# TODO intervalは要調整
INTERVAL = 10


_job_manager: JobManager


def get_job_manager() -> JobManager:
    """ジョブマネージャ取得

    Returns:
        JobManager: ジョブマネージャ
    """
    return _job_manager


def set_job_manager(job_manager: JobManager):
    """ジョブマネージャをグローバル変数に設定

    Args:
        job_manager (JobManager): ジョブマネージャ
    """
    global _job_manager
    _job_manager = job_manager


async def watch_training_job(
    interval: float = INTERVAL,
):
    """学習ジョブ監視

    無限ループを行うため、使用・修正に注意すること

    Args:
        interval (float): 監視間隔(秒)
    """
    try:
        num_gpu = (await read_configure_json(AiAppPath.configure_path())).gpu_id
        job_manager = JobManager(num_gpu)
        set_job_manager(job_manager)
    except (OSError, Exception):
        logger.exception("Configure file read error.")
        return
    model_file_manager = get_model_file_manager()
    while True:
        await sleep(interval)

        while (job := job_manager.get_pending_job()) is not None:
            await _start_pending_job(job_manager, job, model_file_manager)

        for job in job_manager.get_in_progress_job():
            await _update_progress(job_manager, job, model_file_manager)


async def _prepare_output_images(job: TrainingJob):
    """前処理出力画像を準備する

    前処理出力画像を元のモデルからハードリンクし、学習画像一覧ファイルを更新する

    Args:
        job (TrainingJob): 学習ジョブ
    """

    def _sync_prepare():
        """同期的な前処理出力画像準備処理"""
        settings = get_settings()
        training_model_path = TrainingModelPath(settings.training_model_dir)
        latest_path = (
            training_model_path.model_dir(job.training_type, job.model_name) / "latest"
        )
        generation = Path(os.readlink(latest_path)).name

        base_path = AiAppPath(
            training_model_path.generation_dir(
                job.training_type, job.model_name, generation
            )
        )
        base_image_dir = base_path.output_image_dir()
        dest_path = AiAppPath(job.work_dir)
        dest_image_dir = dest_path.output_image_dir()

        # ディレクトリ作成とハードリンク
        os.makedirs(dest_image_dir, exist_ok=True)
        for root, dirs, files in os.walk(base_image_dir):
            for dir in dirs:
                os.makedirs(
                    f"{root}/{dir}".replace(str(base_image_dir), str(dest_image_dir)),
                    exist_ok=True,
                )
            for file in files:
                os.link(
                    f"{root}/{file}",
                    f"{root.replace(str(base_image_dir), str(dest_image_dir))}/{file}",
                )

        # ファイルリスト更新
        with (
            open(base_path.input_file_list_path()) as base_f,
            open(dest_path.input_file_list_path(), "w") as dest_f,
        ):
            for base_file in base_f:
                dest_f.write(
                    f"{base_file.replace(str(base_image_dir), str(dest_image_dir))}"
                )

    await anyio.to_thread.run_sync(_sync_prepare)


async def _start_pending_job(
    job_manager: JobManager, job: TrainingJob, model_file_manager: ModelFileManager
):
    """実行待ちジョブを開始(内部関数)

    Args:
        job_manager (JobManager): ジョブマネージャ
    """
    try:
        now_date = datetime.now()
        user_param = await user.read_user_parameter_json(
            WorkDirPath(job.work_dir).user_parameter_path()
        )
        if user_param.is_re_training:
            await _prepare_output_images(job)

        job_manager.set_to_creating_leaning_data(job.id, now_date)
        await model_file_manager.set_to_processing(
            job.model_name, job.generation_name, now_date
        )

        job.process = await anyio.open_process(
            [
                "python",
                f"{AiAppPath.cli_script_path()}",
                "--log",
                f"{AiAppPath(job.work_dir).cli_log_path()!s}",
                f"{job.work_dir}",
                f"{job.gpu_id}",
            ],
            start_new_session=True,
        )
        logger.info(f"Training CLI Started. model_name={job.model_name}")
    except Exception:
        logger.exception(f"Start Training CLI error. model_name={job.model_name}")
        job_manager.remove(job.id)
        try:
            await model_file_manager.set_to_error(
                job.model_name,
                job.generation_name,
                job.work_dir,
                execution_date=now_date,
            )
        except Exception:
            logger.exception(
                f"update model db failed(set_to_error). target=[{job.work_dir}]"
            )
            return


async def _update_progress(
    job_manager: JobManager, job: TrainingJob, model_file_manager: ModelFileManager
):
    """実行中ジョブの状態・進捗を更新(内部関数)

    Args:
        job_manager (JobManager): ジョブマネージャ
        job (TrainingJob): 実行中ジョブ
    """
    match job.process.returncode:
        # ジョブが動作中ならば、出力ファイル or 進捗ファイルから進捗を取得する
        case None:
            ai_app_path = AiAppPath(job.work_dir)
            # 学習CLIの状況をファイルより取得
            if not await anyio.Path(ai_app_path.cli_progress_file_path()).exists():
                return
            try:
                flow_no, cli_progress_status = cli_progress.read_cli_progress_file(
                    ai_app_path.cli_progress_file_path()
                )
            except Exception:
                logger.exception(
                    f"Reading CLI progress file failed. model_name={job.model_name}"
                )
                return

            try:
                finish_prospect_date = None
                # 前処理実行中ならば、ファイル数から進捗を計算する
                if (
                    flow_no == cli_progress.FlowNo.D2DB_2_STEP
                    and cli_progress_status
                    == cli_progress.CliProgressStatus.PREPROCESSING_2ND
                ):
                    done = cli_progress.count_files(
                        ai_app_path.division_images_2nd_dir(), ".*0001\\.tif"
                    )
                    total = job.preprocess_total
                elif cli_progress.is_preprocessing(cli_progress_status):
                    done = cli_progress.count_files(ai_app_path.output_image_dir())
                    total = job.preprocess_total
                # 学習実行中ならば、学習進捗ファイルから進捗を取得する
                elif (
                    flow_no == cli_progress.FlowNo.D2D_SEGMENTATION
                    and cli_progress_status == cli_progress.CliProgressStatus.TRAINING
                ) or (
                    flow_no == cli_progress.FlowNo.D2DB_2_STEP
                    and cli_progress_status
                    == cli_progress.CliProgressStatus.TRAINING_1ST
                ):
                    if not await anyio.Path(
                        ai_app_path.training_parameter_path()
                    ).exists():
                        return
                    (
                        done,
                        total,
                        _,
                    ) = cli_progress.get_training_progress_state(
                        ai_app_path.training_parameter_path(), job.execution_date
                    )
                elif cli_progress.is_training(cli_progress_status):
                    if not await anyio.Path(
                        ai_app_path.training_parameter_path()
                    ).exists():
                        return
                    (
                        done,
                        total,
                        finish_prospect_date,
                    ) = cli_progress.get_training_progress_state(
                        ai_app_path.training_parameter_path(), job.execution_date
                    )
                else:
                    # 実行中以外の状態はreturncodeで判定するため、ここでは何もしない
                    return
            except Exception:
                logger.exception(
                    f"Getting progress failed. model_name={job.model_name}"
                )
                return

            try:
                process_state, min_progress, max_progress = (
                    cli_progress.get_progress_info(flow_no, cli_progress_status)
                )
            except KeyError:
                logger.exception(
                    f"CLI progress file is invalid. model_name={job.model_name}"
                )
                return

            if process_state == JobProcessState.LEARNING:
                job_manager.set_to_leaning(job.id)
            # 進捗 = 実行済 / 全体 (%単位にする)
            job_manager.set_progress(
                job.id,
                round(
                    (
                        float(done) / float(total) * (max_progress - min_progress)
                        + min_progress
                    )
                    * 100
                ),
                finish_prospect_date,
            )

        # ジョブが正常終了
        case 0:
            job_manager.remove(job.id)
            try:
                await model_file_manager.set_to_finished(
                    job.model_name, job.generation_name, job.work_dir
                )
            except Exception:
                logger.exception(
                    f"update model db failed(set_to_finished). target=[{job.work_dir}]"
                )
                return
            try:
                await model_file_manager.upsert_latest_link(job.work_dir)
            except Exception:
                logger.exception(f"upsert latest link failed. target=[{job.work_dir}]")
                return
            logger.info(f"Training CLI completed. model_name={job.model_name}")
        # ジョブが異常終了
        case _:
            job_manager.remove(job.id)
            try:
                await model_file_manager.set_to_error(
                    job.model_name, job.generation_name, job.work_dir
                )
            except Exception:
                logger.exception(
                    f"update model db failed(set_to_error). target=[{job.work_dir}]"
                )
                return
            try:
                await model_file_manager.upsert_latest_link(job.work_dir)
            except Exception:
                logger.exception(f"upsert latest link failed. target=[{job.work_dir}]")
                return
            logger.error(f"Training CLI failed. model_name={job.model_name}")
