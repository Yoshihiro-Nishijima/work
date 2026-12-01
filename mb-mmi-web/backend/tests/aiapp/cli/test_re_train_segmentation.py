from logging import ERROR, INFO, WARNING, Logger, getLogger
from pathlib import PurePath
from typing import Final

import pytest
from anyio import CapacityLimiter

from aiapp.cli.command_status import CommandStatus
from aiapp.cli.progress import CliProgressStatus, FlowNo
from aiapp.cli.re_train_segmentation import re_train_segmentation
from aiapp.cli.state import CliState
from aiapp.parameter.engineer import EngineerParameter
from aiapp.path import AiAppPath, AiAppTmpPath
from mbmmi.training.parameter.user import UserParameter

logger: Final[Logger] = getLogger("aiapp")

gpu_id = 1
ai_app_path = AiAppPath("/aiapp")


async def get_engineer_parameter():
    return EngineerParameter(
        should_use_2_step=False,
        crtbrt_area=1,
        crtbrt_th=2,
        capacity_limiter=CapacityLimiter(3),
        progress_interval=3,
        metrics_output_interval=4,
    )


def assert_engineer_parameter(param: EngineerParameter):
    assert param.should_use_2_step is False
    assert param.crtbrt_area == 1
    assert param.crtbrt_th == 2
    assert isinstance(param.capacity_limiter, CapacityLimiter) is True
    assert param.capacity_limiter.total_tokens == 3
    assert param.progress_interval == 3
    assert param.metrics_output_interval == 4


last_status = CliProgressStatus.UNKNOWN


async def write_cli_progress_file_mock(
    flow_no: FlowNo, cli_progress_status: CliProgressStatus, path: PurePath
):
    assert flow_no == FlowNo.RE_TRAIN_SEGMENTATION
    global last_status
    last_status = cli_progress_status
    assert path == ai_app_path.cli_progress_file_path()


user_parameter = UserParameter(
    training_type="D2D",
    model_name="test_model",
    result_name="test_result",
    is_segmentation_training=True,
    is_re_training=True,
    brightness=True,
    blur=False,
    zoom=True,
    clip_limit=4,
    block_size=5,
    sigma_color=6,
    sigma_space=7,
    ratio=8.1,
)
fov_list = [
    {
        "image_no": 1,
        "mfov_no": 1,
        "sfov_no": 1,
        "area_no": 3,
        "poly_no": 4,
    },
    {
        "image_no": 2,
        "mfov_no": 1,
        "sfov_no": 2,
        "area_no": 4,
        "poly_no": 5,
    },
    {
        "image_no": 3,
        "mfov_no": 2,
        "sfov_no": 1,
        "area_no": 5,
        "poly_no": 6,
    },
]

should_raise_segmentation_training_param_error = False
training_segmentation_param_created = False


async def write_training_parameter_files_mock(
    actual_gpu_id: int,
    actual_ai_app_path: AiAppPath,
    actual_ai_app_tmp_path: AiAppTmpPath,
    actual_engineer_parameter: EngineerParameter,
    actual_user_parameter: UserParameter,
) -> None:
    if should_raise_segmentation_training_param_error:
        msg = "training segmentatin parameter error"
        raise OSError(msg)

    assert actual_gpu_id == gpu_id
    assert actual_ai_app_path == ai_app_path
    assert str(actual_ai_app_tmp_path.work_dir()).startswith("/tmp/aicli-")
    assert_engineer_parameter(actual_engineer_parameter)
    assert actual_user_parameter == user_parameter
    assert CliState.tmp_dir.startswith("/tmp/aicli-")

    global training_segmentation_param_created
    training_segmentation_param_created = True


copy_file_called = False


async def copy_file_mock(actual_src, actual_dst):
    assert actual_src == AiAppPath.engine_segment_system_parameter_path()
    assert actual_dst == ai_app_path.copy_dest_system_parameter_path()
    global copy_file_called
    copy_file_called = True


should_raise_start_training_segment_error = False
start_training_called = False

make_training_dirs_d2d_segmentation_called = False


async def make_training_dirs_d2d_segmentation_mock(
    actual_ai_app_path, actual_ai_app_tmp_path
):
    assert actual_ai_app_path == ai_app_path
    assert isinstance(actual_ai_app_tmp_path, AiAppTmpPath)
    assert str(actual_ai_app_tmp_path.work_dir()).startswith("/tmp")
    global make_training_dirs_d2d_segmentation_called
    make_training_dirs_d2d_segmentation_called = True


async def start_training_mock(
    actual_engine_python_path,
    actual_script_path,
    actual_system_parameter_path,
    actual_training_parameter_path,
):
    if should_raise_start_training_segment_error:
        raise OSError

    assert actual_engine_python_path == AiAppPath.engine_python_path()
    assert actual_script_path == AiAppPath.engine_segment_script_path()
    assert actual_system_parameter_path == ai_app_path.copy_dest_system_parameter_path()
    assert actual_training_parameter_path == ai_app_path.training_parameter_path()
    global start_training_called
    start_training_called = True


should_raise_copy_result_files_segment_error = False
copy_result_files_called = False


async def copy_result_files_mock(actual_ai_app_tmp_path, actual_ai_app_path, suffix=""):
    if should_raise_copy_result_files_segment_error:
        raise FileNotFoundError

    assert isinstance(actual_ai_app_tmp_path, AiAppTmpPath)
    assert str(actual_ai_app_tmp_path.work_dir()).startswith("/tmp")
    assert actual_ai_app_path == ai_app_path
    assert suffix == "_segmentation"
    global copy_result_files_called
    copy_result_files_called = True


reset_gpu_called = True


def reset_gpu_mock(actual_gpu_id):
    assert actual_gpu_id == gpu_id
    global reset_gpu_called
    reset_gpu_called = True


@pytest.fixture
def set_logger():
    logger.setLevel(INFO)


@pytest.fixture
def make_mock(monkeypatch):
    global \
        last_status, \
        should_raise_segmentation_training_param_error, \
        training_segmentation_param_created, \
        copy_file_called, \
        make_training_dirs_d2d_segmentation_called, \
        should_raise_start_training_segment_error, \
        start_training_called, \
        should_raise_copy_result_files_segment_error, \
        copy_result_files_called, \
        reset_gpu_called

    last_status = CliProgressStatus.UNKNOWN
    should_raise_segmentation_training_param_error = False
    training_segmentation_param_created = False
    copy_file_called = False
    make_training_dirs_d2d_segmentation_called = False
    should_raise_start_training_segment_error = False
    start_training_called = False
    should_raise_copy_result_files_segment_error = False
    copy_result_files_called = False
    reset_gpu_called = False

    monkeypatch.setattr(
        "aiapp.cli.progress.write_cli_progress_file",
        write_cli_progress_file_mock,
    )
    monkeypatch.setattr(
        "aiapp.parameter.training.segmentation.write_training_parameter_files",
        write_training_parameter_files_mock,
    )
    monkeypatch.setattr("aiapp.cli.re_train_segmentation.copy_file", copy_file_mock)
    monkeypatch.setattr(
        "aiapp.training.training.make_training_dirs_d2d_segmentation",
        make_training_dirs_d2d_segmentation_mock,
    )
    monkeypatch.setattr("aiapp.training.training.start", start_training_mock)
    monkeypatch.setattr(
        "aiapp.training.training.copy_result_files", copy_result_files_mock
    )
    monkeypatch.setattr("aiapp.training.training.reset_gpu", reset_gpu_mock)


@pytest.mark.anyio
async def test_re_train_segmentation(monkeypatch, caplog, make_mock, set_logger):
    """re_train_segmentation 成功"""

    engineer_parameter = await get_engineer_parameter()

    status = await re_train_segmentation(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.COMPLETED
    assert training_segmentation_param_created is True
    assert copy_file_called is True
    assert make_training_dirs_d2d_segmentation_called is True
    assert start_training_called is True
    assert copy_result_files_called is True
    assert CliState.tmp_dir == ""
    assert reset_gpu_called is False
    assert (
        next((record for record in caplog.records if record.levelno > WARNING), None)
        is None
    )
    assert status == CommandStatus.SUCCESS


@pytest.mark.anyio
async def test_re_train_segmentation_write_training_segmentaion_parameter_error(
    monkeypatch, caplog, make_mock, set_logger
):
    """re_train_segmentation トレーニングパラメータファイル(segmentaion)書込失敗"""
    global should_raise_segmentation_training_param_error
    should_raise_segmentation_training_param_error = True
    engineer_parameter = await get_engineer_parameter()

    status = await re_train_segmentation(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.TRAINING_SEGMENTATION
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == (
        "Training(segmentation) parameter files write error."
    )
    assert status == CommandStatus.WRITE_ERROR


@pytest.mark.anyio
async def test_re_train_segmentation_start_training_error_segmentation(
    monkeypatch, caplog, make_mock, set_logger
):
    """re_train_segmentation 学習AI(segmentation) エラー"""
    global should_raise_start_training_segment_error
    should_raise_start_training_segment_error = True
    engineer_parameter = await get_engineer_parameter()

    status = await re_train_segmentation(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.TRAINING_SEGMENTATION
    assert reset_gpu_called is True
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == ("Training(segmentation) error.")
    assert status == CommandStatus.TRAINING_ERROR


@pytest.mark.anyio
async def test_train_d2d_copy_result_file_error_segment(
    monkeypatch, caplog, make_mock, set_logger
):
    """re_train_segmentation 学習結果ファイル(segmentation)コピーエラー"""
    global should_raise_copy_result_files_segment_error
    should_raise_copy_result_files_segment_error = True
    engineer_parameter = await get_engineer_parameter()

    status = await re_train_segmentation(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.TRAINING_SEGMENTATION
    assert reset_gpu_called is True
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == ("Training(segmentation) error.")
    assert status == CommandStatus.TRAINING_ERROR


@pytest.mark.anyio
async def test_re_train_segmentation_start_called_once_on_error(
    monkeypatch, make_mock, set_logger
):
    """学習開始がエラー時にリトライされない（start は1回のみ呼ばれる）ことを検証"""
    global should_raise_start_training_segment_error
    should_raise_start_training_segment_error = True

    import aiapp.training.training as _training

    original = _training.start

    async def start_spy(*a, **kw):
        start_spy.count += 1
        return await original(*a, **kw)

    start_spy.count = 0
    monkeypatch.setattr("aiapp.training.training.start", start_spy)

    engineer_parameter = await get_engineer_parameter()
    status = await re_train_segmentation(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert status == CommandStatus.TRAINING_ERROR
    assert start_spy.count == 1
