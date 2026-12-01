import re
from datetime import datetime
from logging import ERROR, INFO
from pathlib import Path

import pytest
from sqlalchemy.exc import SQLAlchemyError

from aiapp.cli.progress import CliProgressStatus, FlowNo
from aiapp.job.job import JobProcessState
from aiapp.job.manager import JobManager
from aiapp.path import AiAppPath
from aiapp.webapp.job import _update_progress
from mbmmi.env import get_settings, init_settings

from .job_helper import (
    ModelFileManagerMock,
    ProcessMock,
)


@pytest.mark.anyio
async def test_update_progress_preprocessing(tmp_path, monkeypatch, mock_image_list):
    """_update_progress 前処理実行中"""
    exists_called_count = 0
    original_exists = Path.exists

    def path_exists_mock(path):
        if path == AiAppPath(tmp_path).cli_progress_file_path():
            nonlocal exists_called_count
            exists_called_count += 1
            return True
        original_exists(path)

    monkeypatch.setattr("pathlib.Path.exists", path_exists_mock)

    def read_cli_progress_file_mock(path):
        assert path == AiAppPath(tmp_path).cli_progress_file_path()
        return FlowNo.D2D, CliProgressStatus.PREPROCESSING

    monkeypatch.setattr(
        "aiapp.cli.progress.read_cli_progress_file",
        read_cli_progress_file_mock,
    )

    def count_file_mock(path):
        assert path == AiAppPath(tmp_path).output_image_dir()
        return 2

    monkeypatch.setattr("aiapp.cli.progress.count_files", count_file_mock)

    job_manager = JobManager(4)
    training_type = "D2D"
    model_name = "model1"
    generation_name = "20000102030405"
    submit_date = datetime(2000, 1, 2, 3, 4, 5)
    execution_date = datetime(2000, 1, 2, 3, 4, 6)
    await job_manager.add(
        training_type, model_name, generation_name, tmp_path, submit_date
    )

    job_manager.set_to_creating_leaning_data(1, execution_date)
    job_manager.job_dict.get(1).process = ProcessMock()
    job_manager.job_dict.get(1).process.returncode = None

    model_file_manager = ModelFileManagerMock()

    await _update_progress(job_manager, job_manager.job_dict.get(1), model_file_manager)

    assert (
        job_manager.job_dict.get(1).process_state
        == JobProcessState.CREATING_LEARNING_DATA
    )
    # 17 = 前処理実施済みファイル数(2) / 全体ファイル数(6) *
    #      (前処理進捗上限(50)-下限(0)) + 下限(0)
    assert job_manager.job_dict.get(1).progress == 17
    assert exists_called_count == 1


@pytest.mark.anyio
async def test_update_progress_preprocessing_d2db_2_step(
    tmp_path, monkeypatch, mock_image_list
):
    """_update_progress D2DB2段階学習 前処理(2回目)実行中"""

    exists_called_count = 0
    original_exists = Path.exists

    def path_exists_mock(path):
        if path == AiAppPath(tmp_path).cli_progress_file_path():
            nonlocal exists_called_count
            exists_called_count += 1
            return True
        original_exists(path)

    monkeypatch.setattr("pathlib.Path.exists", path_exists_mock)

    def read_cli_progress_file_mock(path):
        assert path == AiAppPath(tmp_path).cli_progress_file_path()
        return FlowNo.D2DB_2_STEP, CliProgressStatus.PREPROCESSING_2ND

    monkeypatch.setattr(
        "aiapp.cli.progress.read_cli_progress_file",
        read_cli_progress_file_mock,
    )

    def count_files_mock(path, pattern):
        assert path == AiAppPath(tmp_path).division_images_2nd_dir()
        assert pattern == ".*0001\\.tif"
        return 2

    monkeypatch.setattr("aiapp.cli.progress.count_files", count_files_mock)

    job_manager = JobManager(4)
    training_type = "D2DB"
    model_name = "model1"
    generation_name = "20000102030405"
    submit_date = datetime(2000, 1, 2, 3, 4, 5)
    execution_date = datetime(2000, 1, 2, 3, 4, 6)
    await job_manager.add(
        training_type, model_name, generation_name, tmp_path, submit_date
    )

    job_manager.set_to_creating_leaning_data(1, execution_date)
    job_manager.job_dict.get(1).process = ProcessMock()
    job_manager.job_dict.get(1).process.returncode = None

    model_file_manager = ModelFileManagerMock()

    await _update_progress(job_manager, job_manager.job_dict.get(1), model_file_manager)

    assert (
        job_manager.job_dict.get(1).process_state
        == JobProcessState.CREATING_LEARNING_DATA
    )
    # 58 = 前処理実施済みファイル数(2) / 全体ファイル数(6) *
    #      (前処理進捗上限(75)-下限(50)) + 下限(50)
    assert job_manager.job_dict.get(1).progress == 58
    assert exists_called_count == 1


@pytest.mark.anyio
async def test_update_progress_training(tmp_path, monkeypatch, mock_image_list):
    """_update_progress 学習実行中"""
    exists_called_count = 0
    original_exists = Path.exists

    def path_exists_mock(path):
        if path in [
            AiAppPath(tmp_path).cli_progress_file_path(),
            AiAppPath(tmp_path).training_parameter_path(),
        ]:
            nonlocal exists_called_count
            exists_called_count += 1
            return True
        original_exists(path)

    monkeypatch.setattr("pathlib.Path.exists", path_exists_mock)

    def read_cli_progress_file_mock(path):
        assert path == AiAppPath(tmp_path).cli_progress_file_path()
        return FlowNo.D2D, CliProgressStatus.TRAINING

    monkeypatch.setattr(
        "aiapp.cli.progress.read_cli_progress_file",
        read_cli_progress_file_mock,
    )

    expected_execution_date = datetime(2000, 1, 2, 3, 4, 6)
    expected_finish_prospect_date = datetime(2000, 1, 2, 3, 4, 7)

    def get_training_progress_state_mock(path, execution_date):
        assert path == AiAppPath(tmp_path).training_parameter_path()
        assert execution_date == expected_execution_date
        return (25, 75, expected_finish_prospect_date)

    monkeypatch.setattr(
        "aiapp.cli.progress.get_training_progress_state",
        get_training_progress_state_mock,
    )

    job_manager = JobManager(4)
    training_type = "D2D"
    model_name = "model1"
    generation_name = "20000102030405"
    submit_date = datetime(2000, 1, 2, 3, 4, 5)
    execution_date = datetime(2000, 1, 2, 3, 4, 6)
    await job_manager.add(
        training_type, model_name, generation_name, tmp_path, submit_date
    )

    job_manager.set_to_creating_leaning_data(1, execution_date)
    job_manager.job_dict.get(1).execution_date = expected_execution_date
    job_manager.job_dict.get(1).process = ProcessMock()
    job_manager.job_dict.get(1).process.returncode = None

    model_file_manager = ModelFileManagerMock()

    await _update_progress(job_manager, job_manager.job_dict.get(1), model_file_manager)

    assert job_manager.job_dict.get(1).process_state == JobProcessState.LEARNING
    # 67 = 実施済繰り返し数(25) / 全体繰り返し数(75) *
    #      (前処理進捗上限(100)-下限(50)) + 下限(50)
    assert job_manager.job_dict.get(1).progress == 67
    assert (
        job_manager.job_dict.get(1).finish_prospect_date
        == expected_finish_prospect_date
    )
    assert exists_called_count == 2


@pytest.mark.anyio
async def test_update_progress_training_d2d_segmentation(
    tmp_path, monkeypatch, mock_image_list
):
    """_update_progress D2D_SEGMENTATIONで通常学習実行中"""
    exists_called_count = 0
    original_exists = Path.exists

    def path_exists_mock(path):
        if path in [
            AiAppPath(tmp_path).cli_progress_file_path(),
            AiAppPath(tmp_path).training_parameter_path(),
        ]:
            nonlocal exists_called_count
            exists_called_count += 1
            return True
        original_exists(path)

    monkeypatch.setattr("pathlib.Path.exists", path_exists_mock)

    def read_cli_progress_file_mock(path):
        assert path == AiAppPath(tmp_path).cli_progress_file_path()
        return FlowNo.D2D_SEGMENTATION, CliProgressStatus.TRAINING

    monkeypatch.setattr(
        "aiapp.cli.progress.read_cli_progress_file",
        read_cli_progress_file_mock,
    )

    finish_prospect_date = datetime(2000, 1, 2, 3, 4, 7)

    def get_training_progress_state_mock(path, execution_date):
        assert path == AiAppPath(tmp_path).training_parameter_path()
        return (25, 75, finish_prospect_date)

    monkeypatch.setattr(
        "aiapp.cli.progress.get_training_progress_state",
        get_training_progress_state_mock,
    )

    job_manager = JobManager(4)
    training_type = "D2D"
    model_name = "model1"
    generation_name = "20000102030405"
    submit_date = datetime(2000, 1, 2, 3, 4, 5)
    execution_date = datetime(2000, 1, 2, 3, 4, 6)
    await job_manager.add(
        training_type, model_name, generation_name, tmp_path, submit_date
    )

    job_manager.set_to_creating_leaning_data(1, execution_date)
    job_manager.job_dict.get(1).process = ProcessMock()
    job_manager.job_dict.get(1).process.returncode = None

    model_file_manager = ModelFileManagerMock()

    await _update_progress(job_manager, job_manager.job_dict.get(1), model_file_manager)

    assert (
        job_manager.job_dict.get(1).process_state
        == JobProcessState.CREATING_LEARNING_DATA
    )
    # 58 = 実施済繰り返し数(25) / 全体繰り返し数(75) *
    #      (前処理進捗上限(75)-下限(50)) + 下限(50)
    assert job_manager.job_dict.get(1).progress == 58
    assert job_manager.job_dict.get(1).finish_prospect_date is None
    assert exists_called_count == 2


@pytest.mark.anyio
async def test_update_progress_training_d2db_2step_1st(
    tmp_path, monkeypatch, mock_image_list
):
    """_update_progress D2DB(2段階学習)で学習1段階目実行中"""
    exists_called_count = 0
    original_exists = Path.exists

    def path_exists_mock(path):
        if path in [
            AiAppPath(tmp_path).cli_progress_file_path(),
            AiAppPath(tmp_path).training_parameter_path(),
        ]:
            nonlocal exists_called_count
            exists_called_count += 1
            return True
        original_exists(path)

    monkeypatch.setattr("pathlib.Path.exists", path_exists_mock)

    def read_cli_progress_file_mock(path):
        assert path == AiAppPath(tmp_path).cli_progress_file_path()
        return FlowNo.D2DB_2_STEP, CliProgressStatus.TRAINING_1ST

    monkeypatch.setattr(
        "aiapp.cli.progress.read_cli_progress_file",
        read_cli_progress_file_mock,
    )

    finish_prospect_date = datetime(2000, 1, 2, 3, 4, 5)

    def get_training_progress_state_mock(path, execution_date):
        assert path == AiAppPath(tmp_path).training_parameter_path()
        return (25, 75, finish_prospect_date)

    monkeypatch.setattr(
        "aiapp.cli.progress.get_training_progress_state",
        get_training_progress_state_mock,
    )

    job_manager = JobManager(4)
    training_type = "D2DB"
    model_name = "model1"
    generation_name = "20000102030405"
    submit_date = datetime(2000, 1, 2, 3, 4, 5)
    execution_date = datetime(2000, 1, 2, 3, 4, 6)
    await job_manager.add(
        training_type, model_name, generation_name, tmp_path, submit_date
    )

    job_manager.set_to_creating_leaning_data(1, execution_date)
    job_manager.job_dict.get(1).process = ProcessMock()
    job_manager.job_dict.get(1).process.returncode = None

    model_file_manager = ModelFileManagerMock()

    await _update_progress(job_manager, job_manager.job_dict.get(1), model_file_manager)

    assert (
        job_manager.job_dict.get(1).process_state
        == JobProcessState.CREATING_LEARNING_DATA
    )
    # 33 = 実施済繰り返し数(25) / 全体繰り返し数(75) *
    #      (前処理進捗上限(50)-下限(25)) + 下限(25)
    assert job_manager.job_dict.get(1).progress == 33
    assert job_manager.job_dict.get(1).finish_prospect_date is None
    assert exists_called_count == 2


@pytest.mark.anyio
async def test_update_progress_completed(
    tmp_path, monkeypatch, mock_image_list, caplog, set_logger
):
    """_update_progress ジョブが正常終了"""
    init_settings()
    settings = get_settings()
    training_type = "D2D"
    model_name = "model1"
    generation_name = "20000102030405"
    submit_date = datetime(2000, 1, 2, 3, 4, 5)
    execution_date = datetime(2000, 1, 2, 3, 4, 6)
    job_manager = JobManager(4)
    work_dir = Path("/work/dir1")
    await job_manager.add(
        training_type, model_name, generation_name, work_dir, submit_date
    )

    job_manager.set_to_creating_leaning_data(1, execution_date)
    job_manager.job_dict.get(1).process = ProcessMock()
    job_manager.job_dict.get(1).process.returncode = 0

    def add_generation_mock(work_dir):
        assert (
            re.fullmatch(
                f"{settings.training_model_dir}/{training_type}/{model_name}/\\d{{14}}",
                work_dir,
            )
            is not None
        )

    model_file_manager = ModelFileManagerMock()
    model_file_manager.add_generation = add_generation_mock

    await _update_progress(job_manager, job_manager.job_dict.get(1), model_file_manager)

    # 正常終了していたら、ジョブを削除する
    assert job_manager.job_dict.get(1) is None
    assert re.search(
        "Training CLI completed\\. model_name=model1", caplog.records[-1].message
    )
    assert caplog.records[-1].levelno == INFO

    assert model_file_manager.set_to_finished_called is True
    assert model_file_manager.upsert_latest_link_called is True


@pytest.mark.anyio
async def test_update_progress_completed_db_error(
    tmp_path, monkeypatch, mock_image_list, caplog, set_logger
):
    """_update_progress ジョブが正常終了(DB書き込みエラー)"""
    init_settings()
    settings = get_settings()
    training_type = "D2D"
    model_name = "model1"
    generation_name = "20000102030405"
    submit_date = datetime(2000, 1, 2, 3, 4, 5)
    execution_date = datetime(2000, 1, 2, 3, 4, 6)
    job_manager = JobManager(4)
    work_dir = Path("/work/dir1")
    await job_manager.add(
        training_type, model_name, generation_name, work_dir, submit_date
    )

    job_manager.set_to_creating_leaning_data(1, execution_date)
    job_manager.job_dict.get(1).process = ProcessMock()
    job_manager.job_dict.get(1).process.returncode = 0

    def add_generation_mock(work_dir):
        assert (
            re.fullmatch(
                f"{settings.training_model_dir}/{training_type}/{model_name}/\\d{{14}}",
                work_dir,
            )
            is not None
        )

    def set_to_finished_mock(model_name, generation_name, work_dir):
        raise SQLAlchemyError

    model_file_manager = ModelFileManagerMock()
    model_file_manager.add_generation = add_generation_mock
    model_file_manager.set_to_finished = set_to_finished_mock

    await _update_progress(job_manager, job_manager.job_dict.get(1), model_file_manager)

    assert job_manager.job_dict.get(1) is None
    assert (
        caplog.records[-1].message
        == f"update model db failed(set_to_finished). target=[{work_dir!s}]"
    )
    assert caplog.records[-1].levelno == ERROR


@pytest.mark.anyio
async def test_update_progress_completed_link_error(
    tmp_path, monkeypatch, mock_image_list, caplog, set_logger
):
    """_update_progress ジョブが正常終了(latestリンク作成エラー)"""
    init_settings()
    settings = get_settings()
    training_type = "D2D"
    model_name = "model1"
    generation_name = "20000102030405"
    submit_date = datetime(2000, 1, 2, 3, 4, 5)
    execution_date = datetime(2000, 1, 2, 3, 4, 6)
    job_manager = JobManager(4)
    work_dir = Path("/work/dir1")
    await job_manager.add(
        training_type, model_name, generation_name, work_dir, submit_date
    )

    job_manager.set_to_creating_leaning_data(1, execution_date)
    job_manager.job_dict.get(1).process = ProcessMock()
    job_manager.job_dict.get(1).process.returncode = 0

    def add_generation_mock(work_dir):
        assert (
            re.fullmatch(
                f"{settings.training_model_dir}/{training_type}/{model_name}/\\d{{14}}",
                work_dir,
            )
            is not None
        )

    def upsert_latest_link_mock(work_dir):
        raise OSError

    model_file_manager = ModelFileManagerMock()
    model_file_manager.add_generation = add_generation_mock
    model_file_manager.upsert_latest_link = upsert_latest_link_mock

    await _update_progress(job_manager, job_manager.job_dict.get(1), model_file_manager)

    assert job_manager.job_dict.get(1) is None
    assert (
        caplog.records[-1].message
        == f"upsert latest link failed. target=[{work_dir!s}]"
    )
    assert caplog.records[-1].levelno == ERROR


@pytest.mark.anyio
async def test_update_progress_failed(
    tmp_path, monkeypatch, mock_image_list, caplog, set_logger
):
    """_update_progress ジョブが異常終了"""
    job_manager = JobManager(4)
    training_type = "D2D"
    model_name = "model1"
    generation_name = "20000102030405"
    submit_date = datetime(2000, 1, 2, 3, 4, 5)
    execution_date = datetime(2000, 1, 2, 3, 4, 6)
    work_dir = Path("/work/dir1")
    await job_manager.add(
        training_type, model_name, generation_name, work_dir, submit_date
    )

    job_manager.set_to_creating_leaning_data(1, execution_date)
    job_manager.job_dict.get(1).process = ProcessMock()
    job_manager.job_dict.get(1).process.returncode = 1

    model_file_manager = ModelFileManagerMock()

    await _update_progress(job_manager, job_manager.job_dict.get(1), model_file_manager)

    # 異常終了していたら、ジョブを削除する
    assert job_manager.job_dict.get(1) is None
    assert re.search(
        "Training CLI failed\\. model_name=model1", caplog.records[-1].message
    )
    assert caplog.records[-1].levelno == ERROR

    assert model_file_manager.set_to_error_called is True
    assert model_file_manager.upsert_latest_link_called is True


@pytest.mark.anyio
async def test_update_progress_failed_db_error(
    tmp_path, monkeypatch, mock_image_list, caplog, set_logger
):
    """_update_progress ジョブが異常終了(DBエラー)"""
    job_manager = JobManager(4)
    training_type = "D2D"
    model_name = "model1"
    generation_name = "20000102030405"
    submit_date = datetime(2000, 1, 2, 3, 4, 5)
    execution_date = datetime(2000, 1, 2, 3, 4, 6)
    work_dir = Path("/work/dir1")
    await job_manager.add(
        training_type, model_name, generation_name, work_dir, submit_date
    )

    job_manager.set_to_creating_leaning_data(1, execution_date)
    job_manager.job_dict.get(1).process = ProcessMock()
    job_manager.job_dict.get(1).process.returncode = 1

    def set_to_error_mock(model_name, generation_name, work_dir, execution_date=None):
        raise SQLAlchemyError

    model_file_manager = ModelFileManagerMock()
    model_file_manager.set_to_error = set_to_error_mock

    await _update_progress(job_manager, job_manager.job_dict.get(1), model_file_manager)

    assert job_manager.job_dict.get(1) is None
    assert (
        caplog.records[-1].message
        == f"update model db failed(set_to_error). target=[{work_dir!s}]"
    )
    assert caplog.records[-1].levelno == ERROR


@pytest.mark.anyio
async def test_update_progress_failed_link_error(
    tmp_path, monkeypatch, mock_image_list, caplog, set_logger
):
    """_update_progress ジョブが異常終了(latestリンク作成エラー)"""
    init_settings()
    settings = get_settings()
    training_type = "D2D"
    model_name = "model1"
    generation_name = "20000102030405"
    submit_date = datetime(2000, 1, 2, 3, 4, 5)
    execution_date = datetime(2000, 1, 2, 3, 4, 6)
    job_manager = JobManager(4)
    work_dir = Path("/work/dir1")
    await job_manager.add(
        training_type, model_name, generation_name, work_dir, submit_date
    )

    job_manager.set_to_creating_leaning_data(1, execution_date)
    job_manager.job_dict.get(1).process = ProcessMock()
    job_manager.job_dict.get(1).process.returncode = 1

    def add_generation_mock(work_dir):
        assert (
            re.fullmatch(
                f"{settings.training_model_dir}/{training_type}/{model_name}/\\d{{14}}",
                work_dir,
            )
            is not None
        )

    def upsert_latest_link_mock(work_dir):
        raise OSError

    model_file_manager = ModelFileManagerMock()
    model_file_manager.add_generation = add_generation_mock
    model_file_manager.upsert_latest_link = upsert_latest_link_mock

    await _update_progress(job_manager, job_manager.job_dict.get(1), model_file_manager)

    assert job_manager.job_dict.get(1) is None
    assert (
        caplog.records[-1].message
        == f"upsert latest link failed. target=[{work_dir!s}]"
    )
    assert caplog.records[-1].levelno == ERROR


@pytest.mark.anyio
async def test_update_progress_no_cli_progress_file(
    tmp_path, monkeypatch, mock_image_list, caplog, set_logger
):
    """_update_progress 学習状況ファイルなし"""
    exists_called_count = 0
    original_exists = Path.exists

    def path_exists_mock(path):
        if path == AiAppPath(tmp_path).cli_progress_file_path():
            nonlocal exists_called_count
            exists_called_count += 1
            return False
        original_exists(path)

    monkeypatch.setattr("pathlib.Path.exists", path_exists_mock)

    job_manager = JobManager(4)
    training_type = "D2D"
    model_name = "model1"
    generation_name = "20000102030405"
    submit_date = datetime(2000, 1, 2, 3, 4, 5)
    execution_date = datetime(2000, 1, 2, 3, 4, 6)
    await job_manager.add(
        training_type, model_name, generation_name, tmp_path, submit_date
    )

    job_manager.set_to_creating_leaning_data(1, execution_date)
    job_manager.job_dict.get(1).process = ProcessMock()
    job_manager.job_dict.get(1).process.returncode = None

    model_file_manager = ModelFileManagerMock()

    await _update_progress(job_manager, job_manager.job_dict.get(1), model_file_manager)

    # ジョブの情報が更新されないこと
    assert (
        job_manager.job_dict.get(1).process_state
        == JobProcessState.CREATING_LEARNING_DATA
    )
    assert job_manager.job_dict.get(1).progress == 0
    assert len(caplog.records) == 0


@pytest.mark.anyio
async def test_update_progress_cli_progress_file_error(
    tmp_path, monkeypatch, mock_image_list, caplog, set_logger
):
    """_update_progress 学習状況ファイルエラー"""
    exists_called_count = 0
    original_exists = Path.exists

    def path_exists_mock(path):
        if path == AiAppPath(tmp_path).cli_progress_file_path():
            nonlocal exists_called_count
            exists_called_count += 1
            return True
        original_exists(path)

    monkeypatch.setattr("pathlib.Path.exists", path_exists_mock)

    def read_cli_progress_file_mock(_):
        raise OSError

    monkeypatch.setattr(
        "aiapp.cli.progress.read_cli_progress_file",
        read_cli_progress_file_mock,
    )

    job_manager = JobManager(4)
    training_type = "D2D"
    model_name = "model1"
    generation_name = "20000102030405"
    submit_date = datetime(2000, 1, 2, 3, 4, 5)
    execution_date = datetime(2000, 1, 2, 3, 4, 6)
    await job_manager.add(
        training_type, model_name, generation_name, tmp_path, submit_date
    )

    job_manager.set_to_creating_leaning_data(1, execution_date)
    job_manager.job_dict.get(1).process = ProcessMock()
    job_manager.job_dict.get(1).process.returncode = None

    model_file_manager = ModelFileManagerMock()

    await _update_progress(job_manager, job_manager.job_dict.get(1), model_file_manager)

    # ジョブの情報が更新されないこと
    assert (
        job_manager.job_dict.get(1).process_state
        == JobProcessState.CREATING_LEARNING_DATA
    )
    assert job_manager.job_dict.get(1).progress == 0
    assert re.search(
        "Reading CLI progress file failed\\. model_name=model1",
        caplog.records[-1].message,
    )
    assert caplog.records[-1].levelno == ERROR


@pytest.mark.anyio
async def test_update_progress_count_error(
    tmp_path, monkeypatch, mock_image_list, caplog, set_logger
):
    """_update_progress 前処理ファイルカウントエラー"""
    exists_called_count = 0
    original_exists = Path.exists

    def path_exists_mock(path):
        if path in [
            AiAppPath(tmp_path).cli_progress_file_path(),
            AiAppPath(tmp_path).training_parameter_path(),
        ]:
            nonlocal exists_called_count
            exists_called_count += 1
            return True
        original_exists(path)

    monkeypatch.setattr("pathlib.Path.exists", path_exists_mock)

    def read_cli_progress_file_mock(path):
        return FlowNo.D2D, CliProgressStatus.PREPROCESSING

    monkeypatch.setattr(
        "aiapp.cli.progress.read_cli_progress_file",
        read_cli_progress_file_mock,
    )

    def count_files_mock(_):
        raise FileNotFoundError

    monkeypatch.setattr(
        "aiapp.cli.progress.count_files",
        count_files_mock,
    )

    job_manager = JobManager(4)
    training_type = "D2D"
    model_name = "model1"
    generation_name = "20000102030405"
    submit_date = datetime(2000, 1, 2, 3, 4, 5)
    execution_date = datetime(2000, 1, 2, 3, 4, 6)
    await job_manager.add(
        training_type, model_name, generation_name, tmp_path, submit_date
    )

    job_manager.set_to_creating_leaning_data(1, execution_date)
    job_manager.job_dict.get(1).process = ProcessMock()
    job_manager.job_dict.get(1).process.returncode = None

    model_file_manager = ModelFileManagerMock()

    await _update_progress(job_manager, job_manager.job_dict.get(1), model_file_manager)

    # ジョブの情報が更新されないこと
    assert (
        job_manager.job_dict.get(1).process_state
        == JobProcessState.CREATING_LEARNING_DATA
    )
    assert job_manager.job_dict.get(1).progress == 0
    assert re.search(
        "Getting progress failed\\. model_name=model1", caplog.records[-1].message
    )
    assert caplog.records[-1].levelno == ERROR


@pytest.mark.anyio
async def test_update_progress_training_parameter_no_file(
    tmp_path, monkeypatch, mock_image_list, caplog, set_logger
):
    """_update_progress 学習パラメータファイルなし"""
    exists_called_count = 0
    original_exists = Path.exists

    def path_exists_mock(path):
        if path in [
            AiAppPath(tmp_path).cli_progress_file_path(),
            AiAppPath(tmp_path).training_parameter_path(),
        ]:
            nonlocal exists_called_count
            exists_called_count += 1
            return True
        original_exists(path)

    monkeypatch.setattr("pathlib.Path.exists", path_exists_mock)

    def read_cli_progress_file_mock(path):
        return FlowNo.D2D, CliProgressStatus.TRAINING

    monkeypatch.setattr(
        "aiapp.cli.progress.read_cli_progress_file",
        read_cli_progress_file_mock,
    )

    def get_training_progress_state_mock(path, execution_date):
        raise OSError

    monkeypatch.setattr(
        "aiapp.cli.progress.get_training_progress_state",
        get_training_progress_state_mock,
    )

    job_manager = JobManager(4)
    training_type = "D2D"
    model_name = "model1"
    generation_name = "20000102030405"
    submit_date = datetime(2000, 1, 2, 3, 4, 5)
    execution_date = datetime(2000, 1, 2, 3, 4, 6)
    await job_manager.add(
        training_type, model_name, generation_name, tmp_path, submit_date
    )

    job_manager.set_to_creating_leaning_data(1, execution_date)
    job_manager.job_dict.get(1).process = ProcessMock()
    job_manager.job_dict.get(1).process.returncode = None

    model_file_manager = ModelFileManagerMock()

    await _update_progress(job_manager, job_manager.job_dict.get(1), model_file_manager)

    # ジョブの情報が更新されないこと
    assert (
        job_manager.job_dict.get(1).process_state
        == JobProcessState.CREATING_LEARNING_DATA
    )
    assert job_manager.job_dict.get(1).progress == 0


@pytest.mark.anyio
async def test_update_progress_training_parameter_no_file_segment(
    tmp_path, monkeypatch, mock_image_list, caplog, set_logger
):
    """_update_progress 学習パラメータファイルなし"""
    exists_called_count = 0
    original_exists = Path.exists

    def path_exists_mock(path):
        if path in [
            AiAppPath(tmp_path).cli_progress_file_path(),
            AiAppPath(tmp_path).training_parameter_path(),
        ]:
            nonlocal exists_called_count
            exists_called_count += 1
            return True
        original_exists(path)

    monkeypatch.setattr("pathlib.Path.exists", path_exists_mock)

    def read_cli_progress_file_mock(path):
        return FlowNo.D2D_SEGMENTATION, CliProgressStatus.TRAINING

    monkeypatch.setattr(
        "aiapp.cli.progress.read_cli_progress_file",
        read_cli_progress_file_mock,
    )

    def get_training_progress_state_mock(path, execution_date):
        raise OSError

    monkeypatch.setattr(
        "aiapp.cli.progress.get_training_progress_state",
        get_training_progress_state_mock,
    )

    job_manager = JobManager(4)
    training_type = "D2D"
    model_name = "model1"
    generation_name = "20000102030405"
    submit_date = datetime(2000, 1, 2, 3, 4, 5)
    execution_date = datetime(2000, 1, 2, 3, 4, 6)
    await job_manager.add(
        training_type, model_name, generation_name, tmp_path, submit_date
    )

    job_manager.set_to_creating_leaning_data(1, execution_date)
    job_manager.job_dict.get(1).process = ProcessMock()
    job_manager.job_dict.get(1).process.returncode = None

    model_file_manager = ModelFileManagerMock()

    await _update_progress(job_manager, job_manager.job_dict.get(1), model_file_manager)

    # ジョブの情報が更新されないこと
    assert (
        job_manager.job_dict.get(1).process_state
        == JobProcessState.CREATING_LEARNING_DATA
    )
    assert job_manager.job_dict.get(1).progress == 0


@pytest.mark.anyio
async def test_update_progress_training_progress_file_error(
    tmp_path, monkeypatch, mock_image_list, caplog, set_logger
):
    """_update_progress 学習進捗ファイル読み込みエラー"""
    exists_called_count = 0
    original_exists = Path.exists

    def path_exists_mock(path):
        if path in [
            AiAppPath(tmp_path).cli_progress_file_path(),
            AiAppPath(tmp_path).training_parameter_path(),
        ]:
            nonlocal exists_called_count
            exists_called_count += 1
            return True
        original_exists(path)

    monkeypatch.setattr("pathlib.Path.exists", path_exists_mock)

    def read_cli_progress_file_mock(path):
        return FlowNo.D2D, CliProgressStatus.TRAINING

    monkeypatch.setattr(
        "aiapp.cli.progress.read_cli_progress_file",
        read_cli_progress_file_mock,
    )

    def get_training_progress_state_mock(path, execution_date):
        raise OSError

    monkeypatch.setattr(
        "aiapp.cli.progress.get_training_progress_state",
        get_training_progress_state_mock,
    )

    job_manager = JobManager(4)
    training_type = "D2D"
    model_name = "model1"
    generation_name = "20000102030405"
    submit_date = datetime(2000, 1, 2, 3, 4, 5)
    execution_date = datetime(2000, 1, 2, 3, 4, 6)
    await job_manager.add(
        training_type, model_name, generation_name, tmp_path, submit_date
    )

    job_manager.set_to_creating_leaning_data(1, execution_date)
    job_manager.job_dict.get(1).process = ProcessMock()
    job_manager.job_dict.get(1).process.returncode = None

    model_file_manager = ModelFileManagerMock()

    await _update_progress(job_manager, job_manager.job_dict.get(1), model_file_manager)

    # ジョブの情報が更新されないこと
    assert (
        job_manager.job_dict.get(1).process_state
        == JobProcessState.CREATING_LEARNING_DATA
    )
    assert job_manager.job_dict.get(1).progress == 0
    assert re.search(
        "Getting progress failed\\. model_name=model1", caplog.records[-1].message
    )
    assert caplog.records[-1].levelno == ERROR


@pytest.mark.anyio
async def test_update_progress_invalid_cli_progress_file(
    tmp_path, monkeypatch, mock_image_list, caplog, set_logger
):
    """_update_progress 学習状況ファイルの値が不正"""

    exists_called_count = 0
    original_exists = Path.exists

    def path_exists_mock(path):
        if path == AiAppPath(tmp_path).cli_progress_file_path():
            nonlocal exists_called_count
            exists_called_count += 1
            return True
        original_exists(path)

    monkeypatch.setattr("pathlib.Path.exists", path_exists_mock)

    def read_cli_progress_file_mock(path):
        return FlowNo.D2D, CliProgressStatus.PREPROCESSING_1ST

    monkeypatch.setattr(
        "aiapp.cli.progress.read_cli_progress_file",
        read_cli_progress_file_mock,
    )

    def count_file_mock(path):
        assert path == AiAppPath(tmp_path).output_image_dir()
        return 2

    monkeypatch.setattr("aiapp.cli.progress.count_files", count_file_mock)

    job_manager = JobManager(4)
    training_type = "D2D"
    model_name = "model1"
    generation_name = "20000102030405"
    submit_date = datetime(2000, 1, 2, 3, 4, 5)
    execution_date = datetime(2000, 1, 2, 3, 4, 6)
    await job_manager.add(
        training_type, model_name, generation_name, tmp_path, submit_date
    )

    job_manager.set_to_creating_leaning_data(1, execution_date)
    job_manager.job_dict.get(1).process = ProcessMock()
    job_manager.job_dict.get(1).process.returncode = None

    model_file_manager = ModelFileManagerMock()

    await _update_progress(job_manager, job_manager.job_dict.get(1), model_file_manager)

    # ジョブの情報が更新されないこと
    assert (
        job_manager.job_dict.get(1).process_state
        == JobProcessState.CREATING_LEARNING_DATA
    )
    assert job_manager.job_dict.get(1).progress == 0
    assert re.search(
        "CLI progress file is invalid\\. model_name=model1", caplog.records[-1].message
    )
    assert caplog.records[-1].levelno == ERROR
