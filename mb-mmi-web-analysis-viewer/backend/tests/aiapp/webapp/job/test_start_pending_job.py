import re
from datetime import datetime
from logging import ERROR, INFO
from pathlib import Path

import pytest
from sqlalchemy.exc import SQLAlchemyError

import mbmmi.training.parameter.user
from aiapp.job.job import JobProcessState
from aiapp.job.manager import JobManager
from aiapp.path import AiAppPath
from aiapp.webapp.job import _start_pending_job

from .job_helper import (
    ModelFileManagerMock,
    ProcessMock,
)

prepare_output_image_called_count = 0
prepare_output_image_job = None


async def prepare_output_images_mock(job):
    global prepare_output_image_called_count
    global prepare_output_image_job
    prepare_output_image_called_count += 1
    prepare_output_image_job = job


@pytest.fixture
def mock_prepare_output_images(monkeypatch):
    global prepare_output_image_called_count
    global prepare_output_image_job
    prepare_output_image_called_count = 0
    prepare_output_image_job = None
    monkeypatch.setattr(
        "aiapp.webapp.job._prepare_output_images", prepare_output_images_mock
    )


async def open_process_mock_with_error(args, start_new_session):
    raise OSError


async def read_user_parameter_json_mock(_):
    return mbmmi.training.parameter.user.UserParameter(
        training_type="D2D",
        model_name="model_name",
        result_name="yyyymmdd_hhmmss_test_tool",
        is_segmentation_training=True,
        is_re_training=False,
        training_count_type="Epoch",
        segments_training_count_type="Iteration",
        training_count=1,
        segments_training_count=2,
        clip_limit=3,
        block_size=4,
        sigma_color=5,
        sigma_space=6,
        ratio=7.1,
        number_of_segments=8,
        dummy_ratio=9,
        brightness=True,
        blur=False,
        zoom=True,
        segmentation=True,
        iteration=10,
        shading_correction=False,
        shading_level=11,
        gauss_filter=True,
        gauss_filter_level=12,
        dyadic=False,
    )


@pytest.fixture
def mock_user_param(monkeypatch):
    monkeypatch.setattr(
        mbmmi.training.parameter.user,
        "read_user_parameter_json",
        read_user_parameter_json_mock,
    )


async def read_user_parameter_json_re_train_mock(_):
    return mbmmi.training.parameter.user.UserParameter(
        training_type="D2D",
        model_name="model_name",
        result_name="yyyymmdd_hhmmss_test_tool",
        is_segmentation_training=True,
        is_re_training=True,
        training_count_type="Epoch",
        segments_training_count_type="Iteration",
        training_count=1,
        segments_training_count=2,
        clip_limit=3,
        block_size=4,
        sigma_color=5,
        sigma_space=6,
        ratio=7.1,
        number_of_segments=8,
        dummy_ratio=9,
        brightness=True,
        blur=False,
        zoom=True,
        segmentation=True,
        iteration=10,
        shading_correction=False,
        shading_level=11,
        gauss_filter=True,
        gauss_filter_level=12,
        dyadic=False,
    )


@pytest.fixture
def mock_user_param_re_train(monkeypatch):
    monkeypatch.setattr(
        mbmmi.training.parameter.user,
        "read_user_parameter_json",
        read_user_parameter_json_re_train_mock,
    )


async def open_process_mock_with_assert(args, start_new_session):
    assert args == [
        "python",
        f"{AiAppPath.cli_script_path()}",
        "--log",
        "/work/dir1/log/training_cli.log",
        "/work/dir1",
        "0",
    ]
    assert start_new_session is True
    return ProcessMock()


async def open_process_mock(args, start_new_session):
    return ProcessMock()


@pytest.mark.anyio
async def test_start_pending_job(
    monkeypatch,
    mock_user_param,
    mock_image_list,
    mock_prepare_output_images,
    caplog,
    set_logger,
):
    """_start_pending_job"""
    monkeypatch.setattr("anyio.open_process", open_process_mock_with_assert)
    job_manager = JobManager(4)
    training_type = "D2D"
    model_name = "model1"
    generation_name = "20000102030405"
    submit_date = datetime(2000, 1, 2, 3, 4, 5)
    work_dir = Path("/work/dir1")
    await job_manager.add(
        training_type, model_name, generation_name, work_dir, submit_date
    )

    model_file_manager = ModelFileManagerMock()

    await _start_pending_job(
        job_manager, job_manager.job_dict.get(1), model_file_manager
    )

    assert len(job_manager.job_dict) == 1
    actual_job = job_manager.job_dict.get(1)
    assert actual_job.process_state == JobProcessState.CREATING_LEARNING_DATA
    assert isinstance(actual_job.process, ProcessMock) is True
    assert re.search(
        "Training CLI Started\\. model_name=model1", caplog.records[-1].message
    )
    assert caplog.records[-1].levelno == INFO
    assert prepare_output_image_called_count == 0

    assert model_file_manager.set_to_processing_called is True


@pytest.mark.anyio
async def test_start_pending_job_re_train(
    monkeypatch,
    mock_user_param_re_train,
    mock_image_list,
    mock_prepare_output_images,
    caplog,
    set_logger,
):
    """_start_pending_job 再学習時"""

    monkeypatch.setattr("anyio.open_process", open_process_mock_with_assert)

    job_manager = JobManager(4)
    training_type = "D2D"
    model_name = "model1"
    generation_name = "20000102030405"
    submit_date = datetime(2000, 1, 2, 3, 4, 5)
    work_dir = Path("/work/dir1")
    await job_manager.add(
        training_type, model_name, generation_name, work_dir, submit_date
    )
    model_file_manager = ModelFileManagerMock()

    await _start_pending_job(
        job_manager, job_manager.job_dict.get(1), model_file_manager
    )

    assert prepare_output_image_called_count == 1
    assert prepare_output_image_job == job_manager.job_dict.get(1)

    assert model_file_manager.set_to_processing_called is True


@pytest.mark.anyio
async def test_start_pending_job_error(
    monkeypatch, mock_image_list, caplog, set_logger
):
    """_start_pending_job 起動時エラー"""
    monkeypatch.setattr("anyio.open_process", open_process_mock_with_error)
    job_manager = JobManager(4)
    training_type = "D2D"
    model_name = "model1"
    generation_name = "20000102030405"
    submit_date = datetime(2000, 1, 2, 3, 4, 5)
    work_dir = Path("/work/dir1")
    await job_manager.add(
        training_type, model_name, generation_name, work_dir, submit_date
    )

    model_file_manager = ModelFileManagerMock()

    await _start_pending_job(
        job_manager, job_manager.job_dict.get(1), model_file_manager
    )

    assert len(job_manager.job_dict) == 0
    assert job_manager.job_dict.get(1) is None
    assert re.search(
        "Start Training CLI error\\. model_name=model1", caplog.records[-1].message
    )
    assert caplog.records[-1].levelno == ERROR

    assert model_file_manager.set_to_error_called is True


@pytest.mark.anyio
async def test_start_pending_job_db_error(
    monkeypatch, mock_image_list, caplog, set_logger
):
    """_start_pending_job エラー時DBエラー"""
    monkeypatch.setattr("anyio.open_process", open_process_mock_with_error)
    job_manager = JobManager(4)
    training_type = "D2D"
    model_name = "model1"
    generation_name = "20000102030405"
    submit_date = datetime(2000, 1, 2, 3, 4, 5)
    work_dir = Path("/work/dir1")
    await job_manager.add(
        training_type, model_name, generation_name, work_dir, submit_date
    )

    def set_to_error_mock(model_name, generation_name, work_dir, execution_date=None):
        raise SQLAlchemyError

    model_file_manager = ModelFileManagerMock()
    model_file_manager.set_to_error = set_to_error_mock

    await _start_pending_job(
        job_manager, job_manager.job_dict.get(1), model_file_manager
    )

    assert len(job_manager.job_dict) == 0
    assert job_manager.job_dict.get(1) is None
    assert (
        f"update model db failed(set_to_error). target=[{work_dir!s}]"
        == caplog.records[-1].message
    )
    assert caplog.records[-1].levelno == ERROR
