import threading
from datetime import datetime
from pathlib import Path
from queue import Queue

import pytest

import mbmmi.training.parameter.image_id_list
from aiapp.job.manager import JobManager
from mbmmi.training.job_info import JobProcessState
from mbmmi.training.parameter.image_id_list import ImageIdList

pytestmark = pytest.mark.anyio

num_gpu = 4
training_type = "D2D"
model_name1 = "model_name_1"
model_name2 = "model_name_2"
generation_name1 = "20200102030405"
generation_name2 = "20200102030406"
work_dir1 = Path("/work/dir/1")
work_dir2 = Path("/work/dir/2")
datetime1 = datetime(2020, 1, 2, 3, 4, 5)


class LockMock:
    def __init__(self):
        self.clear_count()

    def clear_count(self):
        self.acquire_called_count = 0
        self.release_called_count = 0

    def acquire(self):
        self.acquire_called_count += 1

    def release(self):
        self.release_called_count += 1


class ProcessMock:
    def __init__(self):
        self.terminate_called_count = 0

    def terminate(self):
        self.terminate_called_count += 1


async def read_image_id_list_json_mock(_):
    return ImageIdList(result_name="result_1", image_id_list=[1, 2, 3, 4, 5, 6])


@pytest.fixture
def mock_image_list(monkeypatch):
    monkeypatch.setattr(
        mbmmi.training.parameter.image_id_list,
        "read_image_id_list_json",
        read_image_id_list_json_mock,
    )


async def test_init():
    """init"""
    job_manager = JobManager(num_gpu)
    assert job_manager.job_dict == {}
    assert isinstance(job_manager.pending_jobs, Queue) is True
    assert job_manager.pending_jobs.empty() is True
    assert isinstance(job_manager.lock, threading.Lock) is True
    assert job_manager.next_id == 1
    assert len(job_manager.in_progress_job_dict) == 0
    assert job_manager.num_gpu == 4


async def test_add_1_record(monkeypatch, mock_image_list):
    """add ジョブ1つ"""
    job_manager = JobManager(num_gpu)
    job_manager.lock = LockMock()

    submit_date = datetime1
    await job_manager.add(
        training_type, model_name1, generation_name1, work_dir1, submit_date
    )

    assert len(job_manager.job_dict) == 1
    actual_job = job_manager.job_dict.get(1)
    assert actual_job is not None
    assert actual_job.id == 1
    assert actual_job.submit_date == submit_date
    assert actual_job.execution_date is None
    assert actual_job.finish_prospect_date is None
    assert actual_job.training_type == training_type
    assert actual_job.model_name == model_name1
    assert actual_job.generation_name == generation_name1
    assert actual_job.process_state == JobProcessState.QUEUED
    assert actual_job.progress == 0
    assert actual_job.preprocess_total == 6
    assert actual_job.work_dir == work_dir1
    assert actual_job.process is None
    id = job_manager.pending_jobs.get()
    assert id == 1
    assert job_manager.pending_jobs.empty() is True
    assert len(job_manager.in_progress_job_dict) == 0
    assert job_manager.lock.acquire_called_count == 1
    assert job_manager.lock.release_called_count == 1


async def test_add_2_record(monkeypatch, mock_image_list):
    """add ジョブ2つ"""
    job_manager = JobManager(num_gpu)
    job_manager.lock = LockMock()

    await job_manager.add(
        training_type,
        model_name1,
        generation_name1,
        work_dir1,
        datetime1,
    )
    submit_date = datetime1
    await job_manager.add(
        training_type, model_name2, generation_name2, work_dir2, submit_date
    )

    assert len(job_manager.job_dict) == 2
    actual_job = job_manager.job_dict.get(2)
    assert actual_job is not None
    assert actual_job.id == 2
    assert actual_job.submit_date == submit_date
    assert actual_job.execution_date is None
    assert actual_job.training_type == training_type
    assert actual_job.model_name == model_name2
    assert actual_job.generation_name == generation_name2
    assert actual_job.process_state == JobProcessState.QUEUED
    assert actual_job.progress == 0
    assert actual_job.preprocess_total == 6
    assert actual_job.work_dir == work_dir2
    assert actual_job.process is None
    id1 = job_manager.pending_jobs.get()
    assert id1 == 1
    id2 = job_manager.pending_jobs.get()
    assert id2 == 2
    assert job_manager.pending_jobs.empty() is True
    assert len(job_manager.in_progress_job_dict) == 0
    assert job_manager.lock.acquire_called_count == 2
    assert job_manager.lock.release_called_count == 2


async def test_add_error(monkeypatch):
    """add 前処理対象画像数取得エラー"""
    job_manager = JobManager(num_gpu)
    job_manager.lock = LockMock()

    async def read_image_id_list_json_error_mock(_):
        raise FileNotFoundError

    monkeypatch.setattr(
        mbmmi.training.parameter.image_id_list,
        "read_image_id_list_json",
        read_image_id_list_json_error_mock,
    )

    with pytest.raises(FileNotFoundError):
        await job_manager.add(
            training_type,
            model_name1,
            generation_name1,
            work_dir1,
            datetime1,
        )

    assert len(job_manager.job_dict) == 0
    assert job_manager.pending_jobs.empty() is True
    assert job_manager.lock.acquire_called_count == 0
    assert job_manager.lock.release_called_count == 0


async def test_cancel_in_progress(monkeypatch, mock_image_list):
    """cancel 実行中ならば、プロセスを終了、一覧から削除する"""
    job_manager = JobManager(num_gpu)
    job_manager.lock = LockMock()

    await job_manager.add(
        training_type, model_name1, generation_name1, work_dir1, datetime1
    )
    await job_manager.add(
        training_type, model_name2, generation_name2, work_dir2, datetime1
    )
    job_manager.set_to_creating_leaning_data(2, datetime1)
    process_mock = ProcessMock()
    job_manager.job_dict[2].process = process_mock
    job_manager.lock.clear_count()

    job_manager.cancel(2)

    assert len(job_manager.job_dict) == 1
    assert job_manager.job_dict.get(2) is None
    assert process_mock.terminate_called_count == 1
    # 実行終了したら、実行中辞書からジョブが削除されること
    assert len(job_manager.in_progress_job_dict) == 0
    assert job_manager.lock.acquire_called_count == 1
    assert job_manager.lock.release_called_count == 1


async def test_cancel_not_running(monkeypatch, mock_image_list):
    """cancel 実行中でなければ、一覧から削除する"""
    job_manager = JobManager(num_gpu)
    job_manager.lock = LockMock()

    await job_manager.add(
        training_type, model_name1, generation_name1, work_dir1, datetime1
    )
    await job_manager.add(
        training_type, model_name2, generation_name2, work_dir2, datetime1
    )
    job_manager.lock.clear_count()

    job_manager.cancel(1)

    assert len(job_manager.job_dict) == 1
    assert job_manager.job_dict.get(1) is None
    assert len(job_manager.in_progress_job_dict) == 0
    assert job_manager.lock.acquire_called_count == 1
    assert job_manager.lock.release_called_count == 1


async def test_cancel_no_job(monkeypatch, mock_image_list):
    """cancel 存在しないジョブをキャンセル"""
    job_manager = JobManager(num_gpu)
    job_manager.lock = LockMock()

    await job_manager.add(
        training_type, model_name1, generation_name1, work_dir1, datetime1
    )
    await job_manager.add(
        training_type, model_name2, generation_name2, work_dir2, datetime1
    )
    job_manager.set_to_leaning(1)
    job_manager.lock.clear_count()

    job_manager.cancel(3)

    assert len(job_manager.job_dict) == 2
    actual_job1 = job_manager.job_dict.get(1)
    assert actual_job1.process_state == JobProcessState.LEARNING
    assert actual_job1.execution_date is None
    actual_job2 = job_manager.job_dict.get(2)
    assert actual_job2.process_state == JobProcessState.QUEUED
    assert actual_job2.execution_date is None
    assert len(job_manager.in_progress_job_dict) == 1
    assert job_manager.lock.acquire_called_count == 1
    assert job_manager.lock.release_called_count == 1


async def test_set_to_creating_leaning_data(monkeypatch, mock_image_list):
    """set_to_creating_leaning_data"""
    job_manager = JobManager(num_gpu)
    job_manager.lock = LockMock()

    await job_manager.add(
        training_type, model_name1, generation_name1, work_dir1, datetime1
    )
    await job_manager.add(
        training_type, model_name2, generation_name2, work_dir2, datetime1
    )
    job_manager.lock.clear_count()

    execution_date = datetime1
    job_manager.set_to_creating_leaning_data(1, execution_date)

    assert len(job_manager.job_dict) == 2
    actual_job = job_manager.job_dict.get(1)
    assert actual_job is not None
    assert actual_job.id == 1
    assert actual_job.execution_date == execution_date
    assert actual_job.process_state == JobProcessState.CREATING_LEARNING_DATA
    # 実行中辞書にジョブが追加されること
    assert len(job_manager.in_progress_job_dict) == 1
    assert job_manager.in_progress_job_dict.get(0) == 1
    assert job_manager.lock.acquire_called_count == 1
    assert job_manager.lock.release_called_count == 1

    # 状態が変わらない場合は、実行開始日時が更新されないこと
    old_execution_date = actual_job.execution_date
    job_manager.set_to_creating_leaning_data(1, datetime(2000, 1, 2, 3, 4, 6))
    set_twice_job = job_manager.job_dict.get(1)
    assert set_twice_job.execution_date == old_execution_date
    assert len(job_manager.in_progress_job_dict) == 1

    job_manager.set_to_creating_leaning_data(2, datetime(2000, 1, 2, 3, 4, 6))
    assert len(job_manager.in_progress_job_dict) == 2
    assert job_manager.in_progress_job_dict.get(1) == 2


async def test_get_idle_gpu_id(monkeypatch, mock_image_list):
    """_get_idle_gpu_id"""

    job_manager = JobManager(num_gpu)
    job_manager.lock = LockMock()

    # jobid 1-4 を追加
    await job_manager.add(
        training_type, model_name1, generation_name1, work_dir1, datetime1
    )
    await job_manager.add(
        training_type, model_name1, generation_name1, work_dir1, datetime1
    )
    await job_manager.add(
        training_type, model_name1, generation_name1, work_dir1, datetime1
    )
    await job_manager.add(
        training_type, model_name1, generation_name1, work_dir1, datetime1
    )

    job_manager.set_to_creating_leaning_data(1, datetime1)
    job_manager.set_to_creating_leaning_data(2, datetime1)
    job_manager.set_to_creating_leaning_data(3, datetime1)

    # 空いている最も若いGPUを使用することの確認
    job_manager.remove(2)
    job_manager.set_to_creating_leaning_data(4, datetime1)

    # 実行終了後、空になることの確認
    job_manager.remove(1)

    assert len(job_manager.in_progress_job_dict) == 2
    assert job_manager.in_progress_job_dict.get(0) is None
    assert job_manager.in_progress_job_dict.get(1) == 4
    assert job_manager.in_progress_job_dict.get(2) == 3
    assert job_manager.in_progress_job_dict.get(3) is None


async def test_set_to_creating_leaning_data_no_job(monkeypatch, mock_image_list):
    """set_to_creating_leaning_data 存在しないジョブを指定"""
    job_manager = JobManager(num_gpu)
    job_manager.lock = LockMock()

    await job_manager.add(
        training_type, model_name1, generation_name1, work_dir1, datetime1
    )
    await job_manager.add(
        training_type, model_name2, generation_name2, work_dir2, datetime1
    )
    job_manager.lock.clear_count()

    job_manager.set_to_creating_leaning_data(3, datetime1)

    assert len(job_manager.job_dict) == 2
    actual_job1 = job_manager.job_dict.get(1)
    assert actual_job1.process_state == JobProcessState.QUEUED
    assert actual_job1.execution_date is None
    actual_job2 = job_manager.job_dict.get(2)
    assert actual_job2.process_state == JobProcessState.QUEUED
    assert actual_job2.execution_date is None
    assert len(job_manager.in_progress_job_dict) == 0
    assert job_manager.lock.acquire_called_count == 1
    assert job_manager.lock.release_called_count == 1


async def test_set_to_leaning(monkeypatch, mock_image_list):
    """set_to_leaning"""
    job_manager = JobManager(num_gpu)
    job_manager.lock = LockMock()

    await job_manager.add(
        training_type, model_name1, generation_name1, work_dir1, datetime1
    )
    await job_manager.add(
        training_type, model_name2, generation_name2, work_dir2, datetime1
    )
    job_manager.set_to_creating_leaning_data(1, datetime1)
    job_manager.lock.clear_count()

    job_manager.set_to_leaning(1)

    assert len(job_manager.job_dict) == 2
    actual_job = job_manager.job_dict.get(1)
    assert actual_job is not None
    assert actual_job.id == 1
    assert actual_job.process_state == JobProcessState.LEARNING
    # 前処理実行中→学習実行中の場合、実行中辞書に変化がないこと
    assert len(job_manager.in_progress_job_dict) == 1
    assert job_manager.in_progress_job_dict.get(0) == 1
    assert job_manager.lock.acquire_called_count == 1
    assert job_manager.lock.release_called_count == 1


async def test_set_to_leaning_no_job(monkeypatch, mock_image_list):
    """set_to_leaning 存在しないジョブを指定"""
    job_manager = JobManager(num_gpu)
    job_manager.lock = LockMock()

    await job_manager.add(
        training_type, model_name1, generation_name1, work_dir1, datetime1
    )
    await job_manager.add(
        training_type, model_name2, generation_name2, work_dir2, datetime1
    )
    job_manager.set_to_creating_leaning_data(1, datetime1)
    job_manager.lock.clear_count()

    job_manager.set_to_leaning(3)

    assert len(job_manager.job_dict) == 2
    actual_job1 = job_manager.job_dict.get(1)
    assert actual_job1.process_state == JobProcessState.CREATING_LEARNING_DATA
    actual_job2 = job_manager.job_dict.get(2)
    assert actual_job2.process_state == JobProcessState.QUEUED
    assert len(job_manager.in_progress_job_dict) == 1
    assert job_manager.in_progress_job_dict.get(0) == 1
    assert job_manager.lock.acquire_called_count == 1
    assert job_manager.lock.release_called_count == 1


async def test_remove(monkeypatch, mock_image_list):
    """remove"""
    job_manager = JobManager(num_gpu)
    job_manager.lock = LockMock()

    await job_manager.add(
        training_type, model_name1, generation_name1, work_dir1, datetime1
    )
    await job_manager.add(
        training_type, model_name2, generation_name2, work_dir2, datetime1
    )
    job_manager.set_to_creating_leaning_data(1, datetime1)
    job_manager.lock.clear_count()

    job_manager.remove(1)

    assert len(job_manager.job_dict) == 1
    assert job_manager.job_dict.get(1) is None
    # 実行中辞書からもジョブが削除されること
    assert len(job_manager.in_progress_job_dict) == 0
    assert job_manager.lock.acquire_called_count == 1
    assert job_manager.lock.release_called_count == 1


async def test_remove_no_job(monkeypatch, mock_image_list):
    """remove 存在しないジョブを指定"""
    job_manager = JobManager(num_gpu)
    job_manager.lock = LockMock()

    await job_manager.add(
        training_type, model_name1, generation_name1, work_dir1, datetime1
    )
    await job_manager.add(
        training_type, model_name2, generation_name2, work_dir2, datetime1
    )
    job_manager.set_to_creating_leaning_data(1, datetime1)
    job_manager.lock.clear_count()

    job_manager.remove(3)

    assert len(job_manager.job_dict) == 2
    actual_job1 = job_manager.job_dict.get(1)
    assert actual_job1.process_state == JobProcessState.CREATING_LEARNING_DATA
    actual_job2 = job_manager.job_dict.get(2)
    assert actual_job2.process_state == JobProcessState.QUEUED
    assert len(job_manager.in_progress_job_dict) == 1
    assert job_manager.in_progress_job_dict.get(0) == 1
    assert job_manager.lock.acquire_called_count == 1
    assert job_manager.lock.release_called_count == 1


async def test_set_progress(monkeypatch, mock_image_list):
    """set_progress progressを指定"""
    new_progress = 12.3
    job_manager = JobManager(num_gpu)
    job_manager.lock = LockMock()

    await job_manager.add(
        training_type, model_name1, generation_name1, work_dir1, datetime1
    )
    await job_manager.add(
        training_type, model_name2, generation_name2, work_dir2, datetime1
    )
    job_manager.lock.clear_count()

    job_manager.set_progress(1, new_progress)

    assert len(job_manager.job_dict) == 2
    actual_job = job_manager.job_dict.get(1)
    assert actual_job is not None
    assert actual_job.id == 1
    assert actual_job.progress == new_progress
    assert actual_job.finish_prospect_date is None
    assert job_manager.lock.acquire_called_count == 1
    assert job_manager.lock.release_called_count == 1


async def test_set_progress_finish_prospect_date(monkeypatch, mock_image_list):
    """set_progress progress, finish_prospect_dateを指定"""
    new_progress = 12.3
    new_finish_prospect_date = datetime1
    job_manager = JobManager(num_gpu)
    job_manager.lock = LockMock()

    await job_manager.add(
        training_type, model_name1, generation_name1, work_dir1, datetime1
    )
    await job_manager.add(
        training_type, model_name2, generation_name2, work_dir2, datetime1
    )
    job_manager.lock.clear_count()

    job_manager.set_progress(1, new_progress, new_finish_prospect_date)

    assert len(job_manager.job_dict) == 2
    actual_job = job_manager.job_dict.get(1)
    assert actual_job is not None
    assert actual_job.id == 1
    assert actual_job.progress == new_progress
    assert actual_job.finish_prospect_date == new_finish_prospect_date
    assert job_manager.lock.acquire_called_count == 1
    assert job_manager.lock.release_called_count == 1


async def test_set_progress_no_job(monkeypatch, mock_image_list):
    """set_progress 存在しないジョブのprogressを変更"""
    new_progress = 12.3
    job_manager = JobManager(num_gpu)
    job_manager.lock = LockMock()

    await job_manager.add(
        training_type, model_name1, generation_name1, work_dir1, datetime1
    )
    await job_manager.add(
        training_type, model_name2, generation_name2, work_dir2, datetime1
    )
    job_manager.lock.clear_count()

    job_manager.set_progress(3, new_progress)

    assert len(job_manager.job_dict) == 2
    assert job_manager.job_dict.get(1).progress == 0
    assert job_manager.job_dict.get(2).progress == 0
    assert job_manager.lock.acquire_called_count == 1
    assert job_manager.lock.release_called_count == 1


async def test_get_pending_job_no_job():
    """get_pending_job 実行待ちジョブなし"""
    job_manager = JobManager(num_gpu)
    job_manager.lock = LockMock()

    actual_job = job_manager.get_pending_job()

    assert actual_job is None
    assert job_manager.lock.acquire_called_count == 1
    assert job_manager.lock.release_called_count == 1


async def test_get_pending_job_no_gpu(monkeypatch, mock_image_list):
    """get_pending_job 空きGPUなし"""
    job_manager = JobManager(2)
    job_manager.lock = LockMock()

    await job_manager.add(
        training_type, model_name1, generation_name1, work_dir1, datetime1
    )
    await job_manager.add(
        training_type, model_name2, generation_name2, work_dir2, datetime1
    )
    job_manager.set_to_creating_leaning_data(1, datetime1)
    job_manager.set_to_creating_leaning_data(2, datetime1)
    job_manager.lock.clear_count()

    actual_job = job_manager.get_pending_job()

    assert actual_job is None
    assert job_manager.lock.acquire_called_count == 1
    assert job_manager.lock.release_called_count == 1


async def test_get_pending_job(monkeypatch, mock_image_list):
    """get_pending_job ジョブ取得"""
    job_manager = JobManager(num_gpu)
    job_manager.lock = LockMock()

    await job_manager.add(
        training_type, model_name1, generation_name1, work_dir1, datetime1
    )
    await job_manager.add(
        training_type, model_name2, generation_name2, work_dir2, datetime1
    )
    job_manager.lock.clear_count()

    actual_job = job_manager.get_pending_job()

    assert actual_job is not None
    assert actual_job.id == 1
    assert actual_job.model_name == model_name1
    assert actual_job.process_state == JobProcessState.QUEUED
    assert actual_job.work_dir == work_dir1
    assert actual_job.process is None
    id = job_manager.pending_jobs.get()
    assert id == 2
    assert job_manager.pending_jobs.empty() is True
    assert job_manager.lock.acquire_called_count == 1
    assert job_manager.lock.release_called_count == 1


async def test_get_pending_job_not_in_progress(monkeypatch, mock_image_list):
    """get_pending_job 実行待ちでないジョブは無視する"""
    job_manager = JobManager(num_gpu)
    job_manager.lock = LockMock()

    await job_manager.add(
        training_type, model_name1, generation_name1, work_dir1, datetime1
    )
    await job_manager.add(
        training_type, model_name2, generation_name2, work_dir2, datetime1
    )
    job_manager.set_to_leaning(1)
    job_manager.lock.clear_count()

    actual_job = job_manager.get_pending_job()

    assert actual_job is not None
    assert actual_job.id == 2
    assert actual_job.model_name == model_name2
    assert actual_job.process_state == JobProcessState.QUEUED
    assert actual_job.work_dir == work_dir2
    assert actual_job.process is None
    assert job_manager.pending_jobs.empty() is True
    assert job_manager.lock.acquire_called_count == 1
    assert job_manager.lock.release_called_count == 1


async def test_get_pending_job_not_in_list(monkeypatch, mock_image_list):
    """get_pending_job リストに内ジョブは無視する"""
    job_manager = JobManager(num_gpu)
    job_manager.lock = LockMock()

    await job_manager.add(
        training_type, model_name1, generation_name1, work_dir1, datetime1
    )
    await job_manager.add(
        training_type, model_name2, generation_name2, work_dir2, datetime1
    )
    del job_manager.job_dict[1]
    job_manager.lock.clear_count()

    actual_job = job_manager.get_pending_job()

    assert actual_job is not None
    assert actual_job.id == 2
    assert actual_job.model_name == model_name2
    assert actual_job.process_state == JobProcessState.QUEUED
    assert actual_job.work_dir == work_dir2
    assert actual_job.process is None
    assert job_manager.pending_jobs.empty() is True
    assert job_manager.lock.acquire_called_count == 1
    assert job_manager.lock.release_called_count == 1


async def test_get_all(monkeypatch, mock_image_list):
    """get_all"""
    job_manager = JobManager(num_gpu)

    await job_manager.add(
        training_type, model_name1, generation_name1, work_dir1, datetime1
    )
    await job_manager.add(
        training_type, model_name2, generation_name2, work_dir2, datetime1
    )
    actual_job1 = job_manager.job_dict.get(1)
    actual_job2 = job_manager.job_dict.get(2)

    execution_date = datetime(2025, 1, 2, 3, 4, 5)
    status = JobProcessState.LEARNING
    progress = 12.3
    job_manager.job_dict[1].execution_date = execution_date
    job_manager.job_dict[1].process_state = status
    job_manager.job_dict[1].progress = progress

    job_list = job_manager.get_all()

    assert len(job_list) == 2

    assert actual_job1 is not None
    assert actual_job2 is not None

    assert actual_job1.id == 1
    assert actual_job1.submit_date == datetime1
    assert actual_job1.execution_date == execution_date
    assert actual_job1.model_name == model_name1
    assert actual_job1.process_state == status
    assert actual_job1.progress == progress
    assert actual_job1.preprocess_total == 6
    assert actual_job1.work_dir == work_dir1
    assert actual_job1.process is None

    assert actual_job2.id == 2
    assert actual_job2.model_name == model_name2
    assert actual_job2.execution_date is None
    assert actual_job2.process_state == JobProcessState.QUEUED
    assert actual_job2.progress == 0
    assert actual_job2.preprocess_total == 6
    assert actual_job2.work_dir == work_dir2
    assert actual_job2.process is None
