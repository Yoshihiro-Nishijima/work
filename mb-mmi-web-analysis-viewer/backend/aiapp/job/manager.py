import threading
from datetime import datetime
from logging import getLogger
from pathlib import Path
from queue import Queue

import mbmmi.training.parameter.image_id_list as image_list
from aiapp.job.job import TrainingJob, is_in_progress
from mbmmi.training.job_info import JobProcessState
from mbmmi.training.path import WorkDirPath

logger = getLogger(__name__)


class JobManager:
    def __init__(self, num_gpu: int):
        """ジョブマネージャ初期化

        Args:
            num_gpu (int): GPU数
        """
        # key=id, value=TrainingJob
        self.job_dict: dict[int, TrainingJob] = {}
        self.pending_jobs = Queue()
        self.lock = threading.Lock()
        self.next_id = 1
        # key=gpu_id, value=job.id
        self.in_progress_job_dict: dict[int, int] = {}
        self.num_gpu = num_gpu

    def _generate_id(self) -> int:
        """ジョブID生成

        Returns:
            int: ジョブID
        """
        id = self.next_id
        self.next_id += 1
        return id

    async def _get_preprocessing_file_count(
        self,
        work_dir: Path,
    ) -> int:
        """前処理対象画像数取得

        Args:
            work_dir (Path): 作業ディレクトリ
        Returns:
            int: 前処理対象画像ファイル数
        """
        work_dir_path = WorkDirPath(work_dir)
        try:
            image_id_list = await image_list.read_image_id_list_json(
                work_dir_path.image_id_list_path()
            )
        except:
            logger.exception("Image Id List file read error.")
            raise
        return len(image_id_list.image_id_list)

    async def add(
        self,
        training_type: str,
        model_name: str,
        generation_name: str,
        work_dir: Path,
        submit_date: datetime,
    ):
        """ジョブを追加

        Args:
            training_type (str): トレーニングタイプ
            model_name (str): モデル名
            generation_name (str): 世代名
            work_dir (Path): 作業ディレクトリ
            submit_date (datetime): 登録日時
        """
        preprocess_total = await self._get_preprocessing_file_count(work_dir)
        try:
            self.lock.acquire()

            job = TrainingJob(
                self._generate_id(),
                submit_date,
                None,
                None,
                training_type,
                model_name,
                generation_name,
                JobProcessState.QUEUED,
                0,
                preprocess_total,
                work_dir,
                None,
            )
            self.job_dict[job.id] = job
            self.pending_jobs.put(job.id)
        finally:
            self.lock.release()

    def cancel(self, id: int):
        """ジョブをキャンセル

        ジョブが前処理実行中 or 学習実行中ならば、SIG_TERM を送信し終了させる。
        それ以外は一覧から削除する。

        Args:
            id (int): ジョブID
        """
        try:
            self.lock.acquire()

            job = self.job_dict.get(id)
            if job is None:
                return
            if is_in_progress(job.process_state):
                job.process.terminate()
            self._remove(id)
        finally:
            self.lock.release()

    def _get_idle_gpu_id(self) -> int | None:
        """空いているGPU番号を取得

        Returns:
            int | None: 空いているGPU番号、なければNone
        """
        return next(
            (
                id
                for id in range(self.num_gpu)
                if id not in self.in_progress_job_dict.keys()
            ),
            None,
        )

    def _set_process_state(
        self,
        job: TrainingJob,
        new_status: JobProcessState,
    ) -> bool:
        """ジョブの状態を変更(内部関数)

        Args:
            job (TrainingJob): ジョブ
            new_status (JobProcessState): ジョブの新しい状態
        Returns:
            bool: 変更に成功したらTrue、変更に失敗or変更しない場合はFalse
        """
        is_in_progress_old = is_in_progress(job.process_state)
        is_in_progress_new = is_in_progress(new_status)
        if job.process_state == new_status:
            return False
        elif is_in_progress_old and not is_in_progress_new:
            del self.in_progress_job_dict[job.gpu_id]
        elif not is_in_progress_old and is_in_progress_new:
            self.in_progress_job_dict[job.gpu_id] = job.id
        job.process_state = new_status
        return True

    def set_to_creating_leaning_data(self, id: int, execution_date: datetime):
        """ジョブの状態を前処理実行中に変更

        Args:
            id (int): ジョブID
            execution_date (datetime): 処理開始日時
        """
        try:
            self.lock.acquire()
            job = self.job_dict.get(id)
            if job is None:
                return
            job.gpu_id = self._get_idle_gpu_id()
            if self._set_process_state(job, JobProcessState.CREATING_LEARNING_DATA):
                job.execution_date = execution_date
        finally:
            self.lock.release()

    def set_to_leaning(self, id: int):
        """ジョブの状態を学習実行中に変更

        Args:
            id (int): ジョブID
        """
        try:
            self.lock.acquire()
            job = self.job_dict.get(id)
            if job is None:
                return
            self._set_process_state(job, JobProcessState.LEARNING)
        finally:
            self.lock.release()

    def _remove(self, id: int):
        """ジョブをジョブ管理辞書から取り除く(内部関数)

        ジョブが終了したときに呼ぶ

        Args:
            id (int): ジョブID
        """
        job = self.job_dict.get(id)
        if job is None:
            return
        if job.gpu_id is not None:
            del self.in_progress_job_dict[job.gpu_id]
        del self.job_dict[id]

    def remove(self, id: int):
        """ジョブをジョブ管理辞書から取り除く

        ジョブが終了したときに呼ぶ

        Args:
            id (int): ジョブID
        """
        try:
            self.lock.acquire()
            self._remove(id)
        finally:
            self.lock.release()

    def set_progress(
        self,
        id: int,
        new_progress: float,
        new_finish_prospect_date: datetime | None = None,
    ):
        """ジョブの進捗を変更

        Args:
            id (int): ジョブID
            new_progress (float): ジョブの新しい進捗
            new_finish_prospect_date (datetime): ジョブの新しい予想終了日時
        """
        try:
            self.lock.acquire()
            job = self.job_dict.get(id)
            if job is None:
                return
            job.progress = new_progress
            job.finish_prospect_date = new_finish_prospect_date
        finally:
            self.lock.release()

    def get_pending_job(self) -> TrainingJob | None:
        """実行待ちのジョブを取得

        Returns:
            ( TrainingJob  | None): 実行待ちのジョブ。
            ただし、実行待ちのジョブがない、もしくは空いているGPUがなければNone。
        """
        try:
            self.lock.acquire()

            if len(self.in_progress_job_dict) >= self.num_gpu:
                return None
            job = None
            while not self.pending_jobs.empty() and (
                job is None or job.process_state != JobProcessState.QUEUED
            ):
                job = self.job_dict.get(self.pending_jobs.get())
            return job
        finally:
            self.lock.release()

    def get_all(self) -> list[TrainingJob]:
        """ジョブの一覧を取得

        Returns:
            list[TrainingJob]: ジョブの一覧。
        """
        try:
            self.lock.acquire()
            return [item for (_, item) in self.job_dict.items()]
        finally:
            self.lock.release()

    def get_in_progress_job(self) -> list[TrainingJob]:
        """実行中ジョブの一覧を取得

        Returns:
            list[TrainingJob]: ジョブの一覧。
        """
        try:
            self.lock.acquire()
            return [self.job_dict[id] for _, id in self.in_progress_job_dict.items()]
        finally:
            self.lock.release()
