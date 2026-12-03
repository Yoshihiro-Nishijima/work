from logging import ERROR, INFO, WARNING, Logger, getLogger
from pathlib import PurePath
from typing import Final

import pytest
from anyio import CapacityLimiter

from aiapp.cli.command_status import CommandStatus
from aiapp.cli.progress import CliProgressStatus, FlowNo
from aiapp.cli.state import CliState
from aiapp.cli.train_d2db import train_d2db
from aiapp.mb_lib._preprocessing._ail.d2db import (  # type: ignore 外部ライブラリのため
    CorrectionCoefficient,
)
from aiapp.parameter.engineer import EngineerParameter
from aiapp.parameter.preprocessing.d2db import PreprocessorD2DB1stParameter
from aiapp.parameter.training.d2db import TrainingParameterD2DB
from aiapp.path import AiAppPath, AiAppTmpPath
from aiapp.preprocessing.common import FovSummary
from aiapp.preprocessing.mock.d2db import PreprocessingResult
from aiapp.preprocessing.result import D2DBRun1stResult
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
    assert flow_no == FlowNo.D2DB
    global last_status
    last_status = cli_progress_status
    assert path == ai_app_path.cli_progress_file_path()


user_parameter = UserParameter(
    training_type="D2DB",
    model_name="test_model",
    result_name="test_result",
    shading_correction=True,
    shading_level=4,
    gauss_filter=True,
    gauss_filter_level=5,
    dyadic=True,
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
    PreprocessorD2DB1stParameter(
        sem_image_path="sem/0000001/002.bmp",
        design_path="design/ClippiedDesign/00001.poly5",
        matching_result_path="matching/0000001/002.mat",
        output_image_path="output/0000001/002.tif",
        fill_image_path="fill/0000001/002.tif",
        correction_coefficient=CorrectionCoefficient(
            mag_x=5,
            mag_y=6,
            rotation=270,
            matching_area=4,
        ),
    ),
    PreprocessorD2DB1stParameter(
        sem_image_path="sem/0000002/001.bmp",
        design_path="design/ClippiedDesign/00002.poly5",
        matching_result_path="matching/0000002/001.mat",
        output_image_path="output/0000002/001.tif",
        fill_image_path="fill/0000002/001.tif",
        correction_coefficient=CorrectionCoefficient(
            mag_x=6,
            mag_y=7,
            rotation=271,
            matching_area=5,
        ),
    ),
    PreprocessorD2DB1stParameter(
        sem_image_path="sem/0000001/001.bmp",
        design_path="design/ClippiedDesign/00003.poly5",
        matching_result_path="matching/0000001/001.mat",
        output_image_path="output/0000001/001.tif",
        fill_image_path="fill/0000001/001.tif",
        correction_coefficient=CorrectionCoefficient(
            mag_x=7,
            mag_y=8,
            rotation=272,
            matching_area=6,
        ),
    ),
]

result_list: list[D2DBRun1stResult] = [
    D2DBRun1stResult(
        "sem/0000001/002.bmp",
        PreprocessingResult(
            0,
            0,
            "design3",
            "maching3",
            "image_prefix",
            "division_dir",
            4,
            "output2/image1",
            "fill2/image1",
        ),
    ),
    D2DBRun1stResult(
        "sem/0000002/001.bmp",
        PreprocessingResult(
            0,
            0,
            "design1",
            "maching1",
            "image_prefix",
            "division_dir",
            4,
            "output1/image1",
            "fill1/image1",
        ),
    ),
    D2DBRun1stResult(
        "sem/0000001/001.bmp",
        PreprocessingResult(
            0,
            0,
            "design2",
            "maching2",
            "image_prefix",
            "division_dir",
            4,
            "output1/image2",
            "fill1/image2",
        ),
    ),
]


async def compose_preprocessor_d2db_1st_parameter_mock(
    actual_ai_app_path: AiAppPath,
    actual_user_parameter: UserParameter,
    actual_fov_list: list[FovSummary],
) -> list[PreprocessorD2DB1stParameter]:
    assert actual_ai_app_path == ai_app_path
    assert actual_user_parameter == user_parameter
    assert actual_fov_list == fov_list
    return preprocessor_param_list


should_raise_get_enable_mask_error = False
get_enable_mask_called = False


async def get_enable_mask_mock(actual_path: str):
    global should_raise_get_enable_mask_error, get_enable_mask_called
    if should_raise_get_enable_mask_error:
        raise FileNotFoundError
    assert actual_path == str(ai_app_path.engine_d2db_system_parameter_path())
    get_enable_mask_called = True
    return "1"


should_raise_write_preprocessing_parameter_file_error = False
write_preprocessing_parameter_file_called = False


async def write_parameter_file_mock(
    actual_path: str, actual_user_parameter: UserParameter, actual_enable_mask: str
):
    global \
        should_raise_write_preprocessing_parameter_file_error, \
        write_preprocessing_parameter_file_called

    if should_raise_write_preprocessing_parameter_file_error:
        raise FileNotFoundError

    assert actual_path == str(ai_app_path.preprocessing_parameter_path())
    assert actual_user_parameter == user_parameter
    assert actual_enable_mask == "1"
    write_preprocessing_parameter_file_called = True


def preprocessor_d2db_init_mock(
    self,
    actual_engineer_param: EngineerParameter,
    actual_user_param: UserParameter,
):
    assert_engineer_parameter(actual_engineer_param)
    assert actual_user_param == user_parameter


should_raise_preprocessing_error = False
should_no_result = False


async def preprocessor_d2db_run_mock(
    _, actual_param: list[PreprocessorD2DB1stParameter]
):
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


async def write_training_parameter_files_1_step_mock(
    actual_gpu_id: int,
    actual_ai_app_path: AiAppPath,
    actual_ai_app_tmp_path: AiAppTmpPath,
    actual_engineer_parameter: EngineerParameter,
    actual_user_parameter: UserParameter,
    actual_result_list: list[PreprocessingResult],
) -> TrainingParameterD2DB:
    if should_raise_training_param_error:
        msg = "training parameter error"
        raise OSError(msg)

    assert actual_gpu_id == gpu_id
    assert actual_ai_app_path == ai_app_path
    assert str(actual_ai_app_tmp_path.work_dir()).startswith("/tmp/aicli-")
    assert_engineer_parameter(actual_engineer_parameter)
    assert actual_user_parameter == user_parameter
    assert actual_result_list == [result.result for result in result_list]
    assert CliState.tmp_dir.startswith("/tmp/aicli-")

    global training_param_created
    training_param_created = True


copy_file_called = False


async def copy_file_mock(actual_src, actual_dst):
    assert actual_src == AiAppPath.engine_d2db_system_parameter_path()
    assert actual_dst == ai_app_path.copy_dest_system_parameter_path()
    global copy_file_called
    copy_file_called = True


make_training_dirs_d2db_called = False


async def make_training_dirs_d2db_mock(actual_ai_app_path, actual_ai_app_tmp_path):
    assert actual_ai_app_path == ai_app_path
    assert isinstance(actual_ai_app_tmp_path, AiAppTmpPath)
    assert str(actual_ai_app_tmp_path.work_dir()).startswith("/tmp")

    global make_training_dirs_d2db_called
    make_training_dirs_d2db_called = True


should_raise_start_training_error = False
start_training_called = False


async def start_training_mock(
    actual_engine_python_path,
    actual_script_path,
    actual_system_parameter_path,
    actual_training_parameter_path,
):
    if should_raise_start_training_error:
        raise OSError

    assert actual_engine_python_path == AiAppPath.engine_python_path()
    assert actual_script_path == AiAppPath.engine_d2db_script_path()
    assert actual_system_parameter_path == ai_app_path.copy_dest_system_parameter_path()
    assert actual_training_parameter_path == ai_app_path.training_parameter_path()
    global start_training_called
    start_training_called = True


should_raise_copy_result_files_error = False
copy_result_files_called = False


async def copy_result_files_mock(actual_ai_app_tmp_path, actual_ai_app_path, suffix=""):
    if should_raise_copy_result_files_error:
        raise FileNotFoundError

    assert isinstance(actual_ai_app_tmp_path, AiAppTmpPath)
    assert str(actual_ai_app_tmp_path.work_dir()).startswith("/tmp")
    assert actual_ai_app_path == ai_app_path
    assert suffix == ""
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
        should_raise_get_enable_mask_error, \
        get_enable_mask_called, \
        should_raise_write_preprocessing_parameter_file_error, \
        write_preprocessing_parameter_file_called, \
        should_raise_preprocessing_error, \
        should_no_result, \
        should_raise_training_param_error, \
        training_param_created, \
        copy_file_called, \
        make_training_dirs_d2db_called, \
        should_raise_start_training_error, \
        start_training_called, \
        should_raise_copy_result_files_error, \
        copy_result_files_called, \
        reset_gpu_called

    last_status = CliProgressStatus.UNKNOWN
    should_raise_get_enable_mask_error = False
    get_enable_mask_called = False
    should_raise_write_preprocessing_parameter_file_error = False
    write_preprocessing_parameter_file_called = False
    should_raise_preprocessing_error = False
    should_no_result = False
    should_raise_training_param_error = False
    training_param_created = False
    copy_file_called = False
    make_training_dirs_d2db_called = False
    should_raise_start_training_error = False
    start_training_called = False
    should_raise_copy_result_files_error = False
    copy_result_files_called = False
    reset_gpu_called = False

    monkeypatch.setattr(
        "aiapp.cli.progress.write_cli_progress_file",
        write_cli_progress_file_mock,
    )
    monkeypatch.setattr(
        "aiapp.parameter.preprocessing.d2db.compose_1st",
        compose_preprocessor_d2db_1st_parameter_mock,
    )
    monkeypatch.setattr(
        "aiapp.parameter.preprocessing.d2db.get_enable_mask", get_enable_mask_mock
    )
    monkeypatch.setattr(
        "aiapp.parameter.preprocessing.d2db.write_parameter_file",
        write_parameter_file_mock,
    )
    monkeypatch.setattr(
        "aiapp.preprocessing.d2db.PreprocessorD2DB.__init__",
        preprocessor_d2db_init_mock,
    )
    monkeypatch.setattr(
        "aiapp.preprocessing.d2db.PreprocessorD2DB.run", preprocessor_d2db_run_mock
    )
    monkeypatch.setattr(
        "aiapp.parameter.training.d2db.write_training_parameter_files_1_step",
        write_training_parameter_files_1_step_mock,
    )
    monkeypatch.setattr("aiapp.cli.train_d2db.copy_file", copy_file_mock)
    monkeypatch.setattr(
        "aiapp.training.training.make_training_dirs_d2db", make_training_dirs_d2db_mock
    )
    monkeypatch.setattr("aiapp.training.training.start", start_training_mock)
    monkeypatch.setattr(
        "aiapp.training.training.copy_result_files", copy_result_files_mock
    )
    monkeypatch.setattr("aiapp.training.training.reset_gpu", reset_gpu_mock)


@pytest.mark.anyio
async def test_train_d2db(monkeypatch, caplog, make_mock, set_logger):
    """train_d2db 成功"""

    engineer_parameter = await get_engineer_parameter()

    status = await train_d2db(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.COMPLETED
    assert get_enable_mask_called is True
    assert write_preprocessing_parameter_file_called is True
    assert training_param_created is True
    assert copy_file_called is True
    assert make_training_dirs_d2db_called is True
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
async def test_train_d2db_get_enable_mask_error(
    monkeypatch, caplog, make_mock, set_logger
):
    """train_d2db EnableMask取得失敗"""
    global should_raise_get_enable_mask_error
    should_raise_get_enable_mask_error = True
    engineer_parameter = await get_engineer_parameter()

    status = await train_d2db(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.PREPROCESSING
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == "Preprocessing error."
    assert status == CommandStatus.PREPROCESSING_ERROR


@pytest.mark.anyio
async def test_train_d2db_write_preprocessing_parameter_file_error(
    monkeypatch, caplog, make_mock, set_logger
):
    """train_d2db 前処理パラメータファイル書き込み失敗"""
    global should_raise_write_preprocessing_parameter_file_error
    should_raise_write_preprocessing_parameter_file_error = True
    engineer_parameter = await get_engineer_parameter()

    status = await train_d2db(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.PREPROCESSING
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == "Preprocessing error."
    assert status == CommandStatus.PREPROCESSING_ERROR


@pytest.mark.anyio
async def test_train_d2db_preprocessing_error(
    monkeypatch, caplog, make_mock, set_logger
):
    """train_d2db 前処理失敗"""
    global should_raise_preprocessing_error
    should_raise_preprocessing_error = True
    engineer_parameter = await get_engineer_parameter()

    status = await train_d2db(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.PREPROCESSING
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == "Preprocessing error."
    assert status == CommandStatus.PREPROCESSING_ERROR


@pytest.mark.anyio
async def test_train_d2db_preprocessing_no_result(
    monkeypatch, caplog, make_mock, set_logger
):
    """train_d2db 前処理結果0件"""
    global should_no_result
    should_no_result = True
    engineer_parameter = await get_engineer_parameter()

    status = await train_d2db(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.PREPROCESSING
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == "All preprocessing failed."
    assert status == CommandStatus.PREPROCESSING_ERROR


@pytest.mark.anyio
async def test_train_d2db_write_training_parameter_error(
    monkeypatch, caplog, make_mock, set_logger
):
    """train_d2db トレーニングパラメータファイル書込失敗"""
    global should_raise_training_param_error
    should_raise_training_param_error = True
    engineer_parameter = await get_engineer_parameter()

    status = await train_d2db(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.TRAINING
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == ("Training parameter files write error.")
    assert status == CommandStatus.WRITE_ERROR


@pytest.mark.anyio
async def test_train_d2db_start_training_error(
    monkeypatch, caplog, make_mock, set_logger
):
    """train_d2db 学習AI エラー"""
    global should_raise_start_training_error
    should_raise_start_training_error = True
    engineer_parameter = await get_engineer_parameter()

    status = await train_d2db(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.TRAINING
    assert reset_gpu_called is True
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == ("Training error.")
    assert status == CommandStatus.TRAINING_ERROR


@pytest.mark.anyio
async def test_train_d2db_start_called_once_on_error(
    monkeypatch, make_mock, set_logger
):
    """学習開始がエラー時にリトライされない（start は1回のみ呼ばれる）ことを検証"""
    global should_raise_start_training_error
    should_raise_start_training_error = True

    # 元の start をラップして呼び出し回数をカウントする
    import aiapp.training.training as _training

    original = _training.start

    async def start_spy(*a, **kw):
        start_spy.count += 1
        return await original(*a, **kw)

    start_spy.count = 0
    monkeypatch.setattr("aiapp.training.training.start", start_spy)

    engineer_parameter = await get_engineer_parameter()
    status = await train_d2db(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert status == CommandStatus.TRAINING_ERROR
    assert start_spy.count == 1


@pytest.mark.anyio
async def test_train_d2db_copy_result_file_error(
    monkeypatch, caplog, make_mock, set_logger
):
    """train_d2db 学習結果ファイルコピーエラー"""
    global should_raise_copy_result_files_error
    should_raise_copy_result_files_error = True
    engineer_parameter = await get_engineer_parameter()

    status = await train_d2db(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.TRAINING
    assert reset_gpu_called is True
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == ("Training error.")
    assert status == CommandStatus.TRAINING_ERROR
