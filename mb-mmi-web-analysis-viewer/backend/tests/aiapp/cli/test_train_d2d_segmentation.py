from logging import ERROR, INFO, WARNING, Logger, getLogger
from pathlib import PurePath
from typing import Final

import pytest
from anyio import CapacityLimiter

from aiapp.cli.command_status import CommandStatus
from aiapp.cli.progress import CliProgressStatus, FlowNo
from aiapp.cli.state import CliState
from aiapp.cli.train_d2d_segmentation import train_d2d_segmentation
from aiapp.parameter.engineer import EngineerParameter
from aiapp.parameter.preprocessing.d2d import (
    PreprocessorD2DParameter,
)
from aiapp.parameter.training.d2d import TrainingParameterD2D
from aiapp.parameter.training.segmentation import TrainingParameterSegmentation
from aiapp.path import AiAppPath, AiAppTmpPath
from aiapp.preprocessing.common import FovSummary
from aiapp.preprocessing.mock.d2d import PreprocessingResult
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


last_status = CliProgressStatus.UNKNOWN


async def write_cli_progress_file_mock(
    flow_no: FlowNo, cli_progress_status: CliProgressStatus, path: PurePath
):
    assert flow_no == FlowNo.D2D_SEGMENTATION
    global last_status
    last_status = cli_progress_status
    assert path == ai_app_path.cli_progress_file_path()


def assert_engineer_parameter(param: EngineerParameter):
    assert param.should_use_2_step is False
    assert param.crtbrt_area == 1
    assert param.crtbrt_th == 2
    assert isinstance(param.capacity_limiter, CapacityLimiter) is True
    assert param.capacity_limiter.total_tokens == 3
    assert param.progress_interval == 3
    assert param.metrics_output_interval == 4


user_parameter = UserParameter(
    training_type="D2D",
    model_name="test_model",
    result_name="test_result",
    is_segmentation_training=True,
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

preprocessor_param_list = [
    PreprocessorD2DParameter(
        sem_image_path="sem/0000001/002.bmp",
        output_image_path="output/000001/002.tif",
    ),
    PreprocessorD2DParameter(
        sem_image_path="sem/0000002/001.bmp",
        output_image_path="output/000002/001.tif",
    ),
    PreprocessorD2DParameter(
        sem_image_path="sem/0000001/001.bmp",
        output_image_path="output/000001/001.tif",
    ),
]

result_list: list[PreprocessingResult] = [
    PreprocessingResult(0, 0, "output2/image1"),
    PreprocessingResult(0, 0, "output1/image1"),
    PreprocessingResult(0, 0, "output1/image2"),
]


async def compose_preprocessor_d2d_parameter_mock(
    actual_ai_app_path: AiAppPath,
    actual_user_parameter: UserParameter,
    actual_fov_list: list[FovSummary],
) -> list[PreprocessorD2DParameter]:
    assert actual_ai_app_path == ai_app_path
    assert actual_user_parameter == user_parameter
    assert actual_fov_list == fov_list
    return preprocessor_param_list


should_raise_write_preprocessing_parameter_file_error = False
write_preprocessing_parameter_file_called = False


async def write_parameter_file_mock(
    actual_path: str,
    actual_user_parameter: UserParameter,
):
    global \
        should_raise_write_preprocessing_parameter_file_error, \
        write_preprocessing_parameter_file_called

    if should_raise_write_preprocessing_parameter_file_error:
        raise FileNotFoundError

    assert actual_path == str(ai_app_path.preprocessing_parameter_path())
    assert actual_user_parameter == user_parameter
    write_preprocessing_parameter_file_called = True


def preprocessor_d2d_init_mock(
    self,
    actual_engineer_param: EngineerParameter,
    actual_user_param: UserParameter,
):
    assert_engineer_parameter(actual_engineer_param)
    assert actual_user_param == user_parameter


should_raise_preprocessing_error = False
should_no_result = False


async def preprocessor_d2d_run_mock(_, actual_param: list[PreprocessorD2DParameter]):
    global should_raise_preprocessing_error, should_no_result
    if should_raise_preprocessing_error:
        msg = "run error."
        raise OSError(msg)
    if should_no_result:
        return []
    assert actual_param == preprocessor_param_list
    return result_list


should_raise_training_param_error = False
training_param_created = False


async def write_training_parameter_files_mock(
    actual_gpu_id: int,
    actual_ai_app_path: AiAppPath,
    actual_ai_app_tmp_path: AiAppTmpPath,
    actual_engineer_parameter: EngineerParameter,
    actual_user_parameter: UserParameter,
    actual_result_list: list[PreprocessingResult],
) -> TrainingParameterD2D:
    if should_raise_training_param_error:
        msg = "training parameter error"
        raise OSError(msg)
    assert actual_gpu_id == gpu_id
    assert actual_ai_app_path == ai_app_path
    assert str(actual_ai_app_tmp_path.work_dir()).startswith("/tmp/aicli-")
    assert_engineer_parameter(actual_engineer_parameter)
    assert actual_user_parameter == user_parameter
    assert actual_result_list == result_list
    assert CliState.tmp_dir.startswith("/tmp/aicli-")

    global training_param_created
    training_param_created = True


copy_file_called_count = 0


async def copy_file_mock(actual_src, actual_dst):
    global copy_file_called_count
    match copy_file_called_count:
        case 0:
            assert actual_src == AiAppPath.engine_d2d_system_parameter_path()
            assert actual_dst == ai_app_path.copy_dest_system_parameter_path()
        case 1:
            assert actual_src == AiAppPath.engine_segment_system_parameter_path()
            assert actual_dst == ai_app_path.copy_dest_system_parameter_path()
    copy_file_called_count += 1


make_training_dirs_d2d_called = False


async def make_training_dirs_d2d_mock(actual_ai_app_path):
    assert actual_ai_app_path == ai_app_path
    global make_training_dirs_d2d_called
    make_training_dirs_d2d_called = True


should_raise_start_training_error = False
should_raise_start_training_segment_error = False
start_training_called_count = 0


async def start_training_mock(
    actual_engine_python_path,
    actual_script_path,
    actual_system_parameter_path,
    actual_training_parameter_path,
):
    global start_training_called_count
    match start_training_called_count:
        case 0:
            if should_raise_start_training_error:
                raise OSError

            assert actual_engine_python_path == AiAppPath.engine_python_path()
            assert actual_script_path == AiAppPath.engine_d2d_script_path()
            assert (
                actual_system_parameter_path
                == ai_app_path.copy_dest_system_parameter_path()
            )
            assert (
                actual_training_parameter_path == ai_app_path.training_parameter_path()
            )
        case 1:
            if should_raise_start_training_segment_error:
                raise OSError

            assert actual_engine_python_path == AiAppPath.engine_python_path()
            assert actual_script_path == AiAppPath.engine_segment_script_path()
            assert (
                actual_system_parameter_path
                == ai_app_path.copy_dest_system_parameter_path()
            )
            assert (
                actual_training_parameter_path == ai_app_path.training_parameter_path()
            )

    start_training_called_count += 1


should_raise_copy_result_files_error = False
should_raise_copy_result_files_segment_error = False
copy_result_files_called_count = 0


async def copy_result_files_mock(actual_ai_app_tmp_path, actual_ai_app_path, suffix=""):
    global copy_result_files_called_count
    match copy_result_files_called_count:
        case 0:
            if should_raise_copy_result_files_error:
                raise FileNotFoundError
            assert suffix == ""
        case 1:
            if should_raise_copy_result_files_segment_error:
                raise FileNotFoundError
            assert suffix == "_segmentation"

    assert isinstance(actual_ai_app_tmp_path, AiAppTmpPath)
    assert str(actual_ai_app_tmp_path.work_dir()).startswith("/tmp")
    assert actual_ai_app_path == ai_app_path
    copy_result_files_called_count += 1


reset_gpu_called = True


def reset_gpu_mock(actual_gpu_id):
    assert actual_gpu_id == gpu_id
    global reset_gpu_called
    reset_gpu_called = True


should_raise_segmentation_training_param_error = False
training_segmentation_param_created = False


async def write_segmentation_training_parameter_files_mock(
    actual_gpu_id: int,
    actual_ai_app_path: AiAppPath,
    actual_ai_app_tmp_path: AiAppTmpPath,
    actual_engineer_parameter: EngineerParameter,
    actual_user_parameter: UserParameter,
) -> TrainingParameterSegmentation:
    if should_raise_segmentation_training_param_error:
        msg = "training segmentatin parameter error"
        raise OSError(msg)
    assert actual_gpu_id == gpu_id
    assert actual_ai_app_path == ai_app_path
    assert str(actual_ai_app_tmp_path.work_dir()).startswith("/tmp")
    assert_engineer_parameter(actual_engineer_parameter)
    assert actual_user_parameter == user_parameter

    global training_segmentation_param_created
    training_segmentation_param_created = True


make_training_dirs_d2d_segmentation_called = False


async def make_training_dirs_d2d_segmentation_mock(
    actual_ai_app_path, actual_ai_app_tmp_path
):
    assert actual_ai_app_path == ai_app_path
    assert isinstance(actual_ai_app_tmp_path, AiAppTmpPath)
    assert str(actual_ai_app_tmp_path.work_dir()).startswith("/tmp")
    global make_training_dirs_d2d_segmentation_called
    make_training_dirs_d2d_segmentation_called = True


@pytest.fixture
def set_logger():
    logger.setLevel(INFO)


@pytest.fixture
def make_mock(monkeypatch):
    global \
        last_status, \
        should_raise_write_preprocessing_parameter_file_error, \
        write_preprocessing_parameter_file_called, \
        should_raise_preprocessing_error, \
        should_no_result, \
        should_raise_training_param_error, \
        training_param_created, \
        copy_file_called_count, \
        make_training_dirs_d2d_called, \
        should_raise_start_training_error, \
        should_raise_start_training_segment_error, \
        start_training_called_count, \
        should_raise_copy_result_files_error, \
        should_raise_copy_result_files_segment_error, \
        copy_result_files_called_count, \
        reset_gpu_called, \
        should_raise_segmentation_training_param_error, \
        training_segmentation_param_created, \
        make_training_dirs_d2d_segmentation_called

    last_status = CliProgressStatus.UNKNOWN
    should_raise_write_preprocessing_parameter_file_error = False
    write_preprocessing_parameter_file_called = False
    should_raise_preprocessing_error = False
    should_no_result = False
    should_raise_training_param_error = False
    training_param_created = False
    copy_file_called_count = 0
    make_training_dirs_d2d_called = False
    should_raise_start_training_error = False
    should_raise_start_training_segment_error = False
    start_training_called_count = 0
    should_raise_copy_result_files_error = False
    should_raise_copy_result_files_segment_error = False
    copy_result_files_called_count = 0
    reset_gpu_called = False
    should_raise_segmentation_training_param_error = False
    training_segmentation_param_created = False
    make_training_dirs_d2d_segmentation_called = False

    monkeypatch.setattr(
        "aiapp.cli.progress.write_cli_progress_file",
        write_cli_progress_file_mock,
    )
    monkeypatch.setattr(
        "aiapp.parameter.preprocessing.d2d.compose",
        compose_preprocessor_d2d_parameter_mock,
    )
    monkeypatch.setattr(
        "aiapp.parameter.preprocessing.d2d.write_parameter_file",
        write_parameter_file_mock,
    )
    monkeypatch.setattr(
        "aiapp.preprocessing.d2d.PreprocessorD2D.__init__", preprocessor_d2d_init_mock
    )
    monkeypatch.setattr(
        "aiapp.preprocessing.d2d.PreprocessorD2D.run", preprocessor_d2d_run_mock
    )
    monkeypatch.setattr(
        "aiapp.parameter.training.d2d.write_training_parameter_files",
        write_training_parameter_files_mock,
    )
    monkeypatch.setattr("aiapp.cli.train_d2d_segmentation.copy_file", copy_file_mock)
    monkeypatch.setattr(
        "aiapp.training.training.make_training_dirs_d2d", make_training_dirs_d2d_mock
    )
    monkeypatch.setattr("aiapp.training.training.start", start_training_mock)
    monkeypatch.setattr(
        "aiapp.training.training.copy_result_files", copy_result_files_mock
    )
    monkeypatch.setattr("aiapp.training.training.reset_gpu", reset_gpu_mock)
    monkeypatch.setattr(
        "aiapp.parameter.training.segmentation.write_training_parameter_files",
        write_segmentation_training_parameter_files_mock,
    )
    monkeypatch.setattr(
        "aiapp.training.training.make_training_dirs_d2d_segmentation",
        make_training_dirs_d2d_segmentation_mock,
    )


@pytest.mark.anyio
async def test_train_d2d_segmentation(monkeypatch, caplog, make_mock, set_logger):
    """train_d2d_segmentation 成功"""

    engineer_parameter = await get_engineer_parameter()

    status = await train_d2d_segmentation(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.COMPLETED
    assert write_preprocessing_parameter_file_called is True
    assert training_param_created is True
    assert copy_file_called_count == 2
    assert make_training_dirs_d2d_called is True
    assert start_training_called_count == 2
    assert copy_result_files_called_count == 2
    assert reset_gpu_called is False
    assert training_segmentation_param_created is True
    assert make_training_dirs_d2d_segmentation_called is True
    assert CliState.tmp_dir == ""
    assert (
        next((record for record in caplog.records if record.levelno > WARNING), None)
        is None
    )
    assert status == CommandStatus.SUCCESS


@pytest.mark.anyio
async def test_train_d2d_write_preprocessing_parameter_file_error(
    monkeypatch, caplog, make_mock, set_logger
):
    """train_d2d 前処理パラメータファイル書き込み失敗"""
    global should_raise_write_preprocessing_parameter_file_error
    should_raise_write_preprocessing_parameter_file_error = True
    engineer_parameter = await get_engineer_parameter()

    status = await train_d2d_segmentation(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.PREPROCESSING
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == "Preprocessing error."
    assert status == CommandStatus.PREPROCESSING_ERROR


@pytest.mark.anyio
async def test_train_d2d_segmentation_preprocessing_error(
    monkeypatch, caplog, make_mock, set_logger
):
    """train_d2d_segmentation 前処理失敗"""
    global should_raise_preprocessing_error
    should_raise_preprocessing_error = True
    engineer_parameter = await get_engineer_parameter()

    status = await train_d2d_segmentation(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.PREPROCESSING
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == "Preprocessing error."
    assert status == CommandStatus.PREPROCESSING_ERROR


@pytest.mark.anyio
async def test_train_d2d_segmentation_preprocessing_no_result(
    monkeypatch, caplog, make_mock, set_logger
):
    """train_d2d_segmentation 前処理結果0件"""
    global should_no_result
    should_no_result = True
    engineer_parameter = await get_engineer_parameter()

    status = await train_d2d_segmentation(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.PREPROCESSING
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == "All preprocessing failed."
    assert status == CommandStatus.PREPROCESSING_ERROR


@pytest.mark.anyio
async def test_train_d2d_segmentation_write_training_parameter_error(
    monkeypatch, caplog, make_mock, set_logger
):
    """train_d2d_segmentation トレーニングパラメータファイル(全体)書込失敗"""
    global should_raise_training_param_error
    should_raise_training_param_error = True
    engineer_parameter = await get_engineer_parameter()

    status = await train_d2d_segmentation(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.TRAINING
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == ("Training parameter files write error.")
    assert status == CommandStatus.WRITE_ERROR


@pytest.mark.anyio
async def test_train_d2d_segmentation_start_training_error(
    monkeypatch, caplog, make_mock, set_logger
):
    """train_d2d_segmentation 学習AI(全体) エラー"""
    global should_raise_start_training_error
    should_raise_start_training_error = True
    engineer_parameter = await get_engineer_parameter()

    status = await train_d2d_segmentation(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.TRAINING
    assert reset_gpu_called is True
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == ("Training error.")
    assert status == CommandStatus.TRAINING_ERROR


@pytest.mark.anyio
async def test_train_d2d_segmentation_copy_result_file_error(
    monkeypatch, caplog, make_mock, set_logger
):
    """train_d2d_segmentation 学習結果ファイル(全体)コピーエラー"""
    global should_raise_copy_result_files_error
    should_raise_copy_result_files_error = True
    engineer_parameter = await get_engineer_parameter()

    status = await train_d2d_segmentation(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.TRAINING
    assert reset_gpu_called is True
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == ("Training error.")
    assert status == CommandStatus.TRAINING_ERROR


@pytest.mark.anyio
async def test_train_d2d_segmentation_start_called_once_on_error(
    monkeypatch, make_mock, set_logger
):
    """学習開始がエラー時にリトライされない（start は1回のみ呼ばれる）ことを検証"""
    global should_raise_start_training_error
    should_raise_start_training_error = True

    import aiapp.training.training as _training

    original = _training.start

    async def start_spy(*a, **kw):
        start_spy.count += 1
        return await original(*a, **kw)

    start_spy.count = 0
    monkeypatch.setattr("aiapp.training.training.start", start_spy)

    engineer_parameter = await get_engineer_parameter()
    status = await train_d2d_segmentation(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert status == CommandStatus.TRAINING_ERROR
    assert start_spy.count == 1


@pytest.mark.anyio
async def test_train_d2d_segmentation_write_training_segmentaion_parameter_error(
    monkeypatch, caplog, make_mock, set_logger
):
    """train_d2d_segmentation トレーニングパラメータファイル(segmentaion)書込失敗"""
    global should_raise_segmentation_training_param_error
    should_raise_segmentation_training_param_error = True
    engineer_parameter = await get_engineer_parameter()

    status = await train_d2d_segmentation(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.TRAINING_SEGMENTATION
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == (
        "Training(segmentation) parameter files write error."
    )
    assert status == CommandStatus.WRITE_ERROR


@pytest.mark.anyio
async def test_train_d2d_segmentation_start_training_error_segmentation(
    monkeypatch, caplog, make_mock, set_logger
):
    """train_d2d_segmentation 学習AI(segmentation) エラー"""
    global should_raise_start_training_segment_error
    should_raise_start_training_segment_error = True
    engineer_parameter = await get_engineer_parameter()

    status = await train_d2d_segmentation(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.TRAINING_SEGMENTATION
    assert reset_gpu_called is True
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == ("Training(segmentation) error.")
    assert status == CommandStatus.TRAINING_ERROR


@pytest.mark.anyio
async def test_train_d2d_segmentation_copy_result_file_error_segment(
    monkeypatch, caplog, make_mock, set_logger
):
    """train_d2d 学習結果ファイル(segmentation)コピーエラー"""
    global should_raise_copy_result_files_segment_error
    should_raise_copy_result_files_segment_error = True
    engineer_parameter = await get_engineer_parameter()

    status = await train_d2d_segmentation(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.TRAINING_SEGMENTATION
    assert reset_gpu_called is True
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == ("Training(segmentation) error.")
    assert status == CommandStatus.TRAINING_ERROR
