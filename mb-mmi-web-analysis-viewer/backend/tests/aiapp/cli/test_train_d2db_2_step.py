from logging import ERROR, INFO, WARNING, Logger, getLogger
from pathlib import PurePath
from typing import Final

import pytest
from anyio import CapacityLimiter

from aiapp.cli.command_status import CommandStatus
from aiapp.cli.progress import CliProgressStatus, FlowNo
from aiapp.cli.state import CliState
from aiapp.cli.train_d2db_2_step import train_d2db_2_step
from aiapp.mb_lib._preprocessing._ail.d2db import (  # type: ignore 外部ライブラリのため
    CorrectionCoefficient,
)
from aiapp.parameter.engineer import EngineerParameter
from aiapp.parameter.preprocessing.d2db import (
    PreprocessorD2DB1stParameter,
    PreprocessorD2DB2ndParameter,
)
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
    assert flow_no == FlowNo.D2DB_2_STEP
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

preprocessor_1st_param_list = [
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

preprocessor_2nd_param_list = [
    PreprocessorD2DB2ndParameter(
        sem_image_path="sem/0000001/002.bmp",
        design_path="design/ClippiedDesign/00001.poly5",
        matching_result_path="matching/0000001/002.mat",
        division_image_prefix="div_prefix",
    ),
    PreprocessorD2DB2ndParameter(
        sem_image_path="sem/0000002/001.bmp",
        design_path="design/ClippiedDesign/00002.poly5",
        matching_result_path="matching/0000002/001.mat",
        division_image_prefix="div_prefix",
    ),
    PreprocessorD2DB2ndParameter(
        sem_image_path="sem/0000001/001.bmp",
        design_path="design/ClippiedDesign/00003.poly5",
        matching_result_path="matching/0000001/001.mat",
        division_image_prefix="div_prefix",
    ),
]


def _build_result_1st_list() -> list[D2DBRun1stResult]:
    return [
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


def _build_result_2nd_list() -> list[PreprocessingResult]:
    return [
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
    ]


result_1st_list = _build_result_1st_list()
result_2nd_list = _build_result_2nd_list()


async def compose_preprocessor_d2db_1st_parameter_mock(
    actual_ai_app_path: AiAppPath,
    actual_user_parameter: UserParameter,
    actual_fov_list: list[FovSummary],
) -> list[PreprocessorD2DB1stParameter]:
    assert actual_ai_app_path == ai_app_path
    assert actual_user_parameter == user_parameter
    assert actual_fov_list == fov_list
    return preprocessor_1st_param_list


def compose_preprocessor_d2db_2nd_parameter_mock(
    actual_result_list: list[D2DBRun1stResult],
) -> list[PreprocessorD2DB1stParameter]:
    assert actual_result_list == result_1st_list
    return preprocessor_2nd_param_list


def preprocessor_d2db_init_mock(
    self,
    actual_ai_app_path: AiAppPath,
    actual_engineer_param: EngineerParameter,
    actual_user_param: UserParameter,
):
    assert actual_ai_app_path == ai_app_path
    assert_engineer_parameter(actual_engineer_param)
    assert actual_user_param == user_parameter


should_raise_preprocessing_error_1st = False
should_no_result_1st = False


async def preprocessor_d2db_run1st_mock(
    _, actual_param: list[PreprocessorD2DB1stParameter]
):
    global should_raise_preprocessing_error_1st, should_no_result_1st
    if should_raise_preprocessing_error_1st:
        msg = "run error."
        raise OSError(msg)
    if should_no_result_1st:
        return []
    assert actual_param == preprocessor_1st_param_list
    return result_1st_list


should_raise_preprocessing_error_2nd = False
should_no_result_2nd = False


async def preprocessor_d2db_run2nd_mock(
    _, actual_param: list[PreprocessorD2DB2ndParameter]
):
    global should_raise_preprocessing_error_2nd, should_no_result_2nd
    if should_raise_preprocessing_error_2nd:
        msg = "run error."
        raise OSError(msg)
    if should_no_result_2nd:
        return []
    assert actual_param == preprocessor_2nd_param_list
    return result_2nd_list


should_raise_training_param_error_1st = False
should_raise_training_param_error_2nd = False
training_param_created_count = 0


async def write_training_parameter_files_2_step_mock(
    actual_gpu_id: int,
    actual_ai_app_path: AiAppPath,
    actual_ai_app_tmp_path: AiAppTmpPath,
    actual_engineer_parameter: EngineerParameter,
    actual_user_parameter: UserParameter,
    actual_result_list: list[PreprocessingResult],
) -> TrainingParameterD2DB:
    global training_param_created_count
    match training_param_created_count:
        case 0:
            if should_raise_training_param_error_1st:
                msg = "training parameter error"
                raise OSError(msg)
            assert actual_result_list == [result.result for result in result_1st_list]

        case 1:
            if should_raise_training_param_error_2nd:
                msg = "training parameter error"
                raise OSError(msg)
            assert actual_result_list == result_2nd_list

    assert actual_gpu_id == gpu_id
    assert actual_ai_app_path == ai_app_path
    assert str(actual_ai_app_tmp_path.work_dir()).startswith("/tmp/aicli-")
    assert_engineer_parameter(actual_engineer_parameter)
    assert actual_user_parameter == user_parameter
    assert CliState.tmp_dir.startswith("/tmp/aicli-")

    training_param_created_count += 1


copy_file_called_count = 0


async def copy_file_mock(actual_src, actual_dst):
    assert actual_src == AiAppPath.engine_d2db_system_parameter_path()
    assert actual_dst == ai_app_path.copy_dest_system_parameter_path()
    global copy_file_called_count
    copy_file_called_count += 1


make_training_dirs_d2db_called_count = False


async def make_training_dirs_d2db_mock(actual_ai_app_path, actual_ai_app_tmp_path):
    assert actual_ai_app_path == ai_app_path
    assert isinstance(actual_ai_app_tmp_path, AiAppTmpPath)
    assert str(actual_ai_app_tmp_path.work_dir()).startswith("/tmp")

    global make_training_dirs_d2db_called_count
    make_training_dirs_d2db_called_count += 1


should_raise_start_training_error_1st = False
should_raise_start_training_error_2nd = False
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
            if should_raise_start_training_error_1st:
                raise OSError
        case 1:
            if should_raise_start_training_error_2nd:
                raise OSError

    assert actual_engine_python_path == AiAppPath.engine_python_path()
    assert actual_script_path == AiAppPath.engine_d2db_script_path()
    assert actual_system_parameter_path == ai_app_path.copy_dest_system_parameter_path()
    assert actual_training_parameter_path == ai_app_path.training_parameter_path()
    start_training_called_count += 1


should_raise_copy_result_files_error_1st = False
should_raise_copy_result_files_error_2nd = False
copy_result_files_called_count = 0


async def copy_result_files_mock(actual_ai_app_tmp_path, actual_ai_app_path, suffix=""):
    global copy_result_files_called_count
    match copy_result_files_called_count:
        case 0:
            if should_raise_copy_result_files_error_1st:
                raise FileNotFoundError
            assert suffix == "_1st"
        case 1:
            if should_raise_copy_result_files_error_2nd:
                raise FileNotFoundError
            assert suffix == "_2nd"

    assert isinstance(actual_ai_app_tmp_path, AiAppTmpPath)
    assert str(actual_ai_app_tmp_path.work_dir()).startswith("/tmp")
    assert actual_ai_app_path == ai_app_path
    copy_result_files_called_count += 1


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
        should_raise_preprocessing_error_1st, \
        should_raise_preprocessing_error_2nd, \
        should_no_result_1st, \
        should_no_result_2nd, \
        should_raise_training_param_error_1st, \
        should_raise_training_param_error_2nd, \
        training_param_created_count, \
        copy_file_called_count, \
        make_training_dirs_d2db_called_count, \
        should_raise_start_training_error_1st, \
        should_raise_start_training_error_2nd, \
        start_training_called_count, \
        should_raise_copy_result_files_error_1st, \
        should_raise_copy_result_files_error_2nd, \
        copy_result_files_called_count, \
        reset_gpu_called

    last_status = CliProgressStatus.UNKNOWN
    should_raise_preprocessing_error_1st = False
    should_raise_preprocessing_error_2nd = False
    should_no_result_1st = False
    should_no_result_2nd = False
    should_raise_training_param_error_1st = False
    should_raise_training_param_error_2nd = False
    training_param_created_count = 0
    copy_file_called_count = 0
    make_training_dirs_d2db_called_count = 0
    should_raise_start_training_error_1st = False
    should_raise_start_training_error_2nd = False
    start_training_called_count = 0
    should_raise_copy_result_files_error_1st = False
    should_raise_copy_result_files_error_2nd = False
    copy_result_files_called_count = 0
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
        "aiapp.parameter.preprocessing.d2db.get_enable_mask",
        lambda path: "1",
    )
    monkeypatch.setattr(
        "aiapp.parameter.preprocessing.d2db.write_parameter_file",
        lambda *a, **kw: None,
    )
    monkeypatch.setattr(
        "aiapp.parameter.preprocessing.d2db.compose_2nd",
        compose_preprocessor_d2db_2nd_parameter_mock,
    )
    monkeypatch.setattr(
        "aiapp.preprocessing.d2db_2_step.PreprocessorD2DB2Step.__init__",
        preprocessor_d2db_init_mock,
    )
    monkeypatch.setattr(
        "aiapp.preprocessing.d2db_2_step.PreprocessorD2DB2Step.run1st",
        preprocessor_d2db_run1st_mock,
    )
    monkeypatch.setattr(
        "aiapp.preprocessing.d2db_2_step.PreprocessorD2DB2Step.run2nd",
        preprocessor_d2db_run2nd_mock,
    )
    monkeypatch.setattr(
        "aiapp.parameter.training.d2db.write_training_parameter_files_2_step",
        write_training_parameter_files_2_step_mock,
    )
    monkeypatch.setattr("aiapp.cli.train_d2db_2_step.copy_file", copy_file_mock)
    monkeypatch.setattr(
        "aiapp.training.training.make_training_dirs_d2db", make_training_dirs_d2db_mock
    )
    monkeypatch.setattr("aiapp.training.training.start", start_training_mock)
    monkeypatch.setattr(
        "aiapp.training.training.copy_result_files", copy_result_files_mock
    )
    monkeypatch.setattr("aiapp.training.training.reset_gpu", reset_gpu_mock)


@pytest.mark.anyio
async def test_train_d2db_2_step(monkeypatch, caplog, make_mock, set_logger):
    """train_d2db_2_step 成功"""

    engineer_parameter = await get_engineer_parameter()

    status = await train_d2db_2_step(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.COMPLETED
    assert training_param_created_count == 2
    assert copy_file_called_count == 2
    assert start_training_called_count == 2
    assert copy_result_files_called_count == 2
    assert make_training_dirs_d2db_called_count == 2
    assert CliState.tmp_dir == ""
    assert reset_gpu_called is False
    assert (
        next((record for record in caplog.records if record.levelno > WARNING), None)
        is None
    )
    assert status == CommandStatus.SUCCESS


@pytest.mark.anyio
async def test_train_d2db_2_step_preprocessing_error_1st(
    monkeypatch, caplog, make_mock, set_logger
):
    """train_d2db_2_step 前処理(1回目)失敗"""
    global should_raise_preprocessing_error_1st
    should_raise_preprocessing_error_1st = True
    engineer_parameter = await get_engineer_parameter()

    status = await train_d2db_2_step(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.PREPROCESSING_1ST
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == "Preprocessing(1st) error."
    assert status == CommandStatus.PREPROCESSING_ERROR


@pytest.mark.anyio
async def test_train_d2db_2_step_preprocessing_no_result_1st(
    monkeypatch, caplog, make_mock, set_logger
):
    """train_d2db_2_step 前処理(1回目)結果0件"""
    global should_no_result_1st
    should_no_result_1st = True
    engineer_parameter = await get_engineer_parameter()

    status = await train_d2db_2_step(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.PREPROCESSING_1ST
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == "All preprocessing(1st) failed."
    assert status == CommandStatus.PREPROCESSING_ERROR


@pytest.mark.anyio
async def test_train_d2db_write_training_parameter_error_1st(
    monkeypatch, caplog, make_mock, set_logger
):
    """train_d2db_2_step トレーニングパラメータファイル書込(1回目)失敗"""
    global should_raise_training_param_error_1st
    should_raise_training_param_error_1st = True
    engineer_parameter = await get_engineer_parameter()

    status = await train_d2db_2_step(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.TRAINING_1ST
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == ("Training parameter files(1st) write error.")
    assert status == CommandStatus.WRITE_ERROR


@pytest.mark.anyio
async def test_train_d2db_2_step_start_training_error_1st(
    monkeypatch, caplog, make_mock, set_logger
):
    """train_d2db_2_step 学習AI(1回目) エラー"""
    global should_raise_start_training_error_1st
    should_raise_start_training_error_1st = True
    engineer_parameter = await get_engineer_parameter()

    status = await train_d2db_2_step(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.TRAINING_1ST
    assert reset_gpu_called is True
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == ("Training(1st) error.")
    assert status == CommandStatus.TRAINING_ERROR


@pytest.mark.anyio
async def test_train_d2db_2_step_copy_result_file_error_1st(
    monkeypatch, caplog, make_mock, set_logger
):
    """train_d2db_2_step 学習結果ファイル(1回目)コピーエラー"""
    global should_raise_copy_result_files_error_1st
    should_raise_copy_result_files_error_1st = True
    engineer_parameter = await get_engineer_parameter()

    status = await train_d2db_2_step(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.TRAINING_1ST
    assert reset_gpu_called is True
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == ("Training(1st) error.")
    assert status == CommandStatus.TRAINING_ERROR


@pytest.mark.anyio
async def test_train_d2db_2_step_start_called_once_on_error(
    monkeypatch, make_mock, set_logger
):
    """学習開始がエラー時にリトライされない（start は1回のみ呼ばれる）ことを検証"""
    global should_raise_start_training_error_1st
    should_raise_start_training_error_1st = True

    import aiapp.training.training as _training

    original = _training.start

    async def start_spy(*a, **kw):
        start_spy.count += 1
        return await original(*a, **kw)

    start_spy.count = 0
    monkeypatch.setattr("aiapp.training.training.start", start_spy)

    engineer_parameter = await get_engineer_parameter()
    status = await train_d2db_2_step(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert status == CommandStatus.TRAINING_ERROR
    assert start_spy.count == 1


@pytest.mark.anyio
async def test_train_d2db_2_step_preprocessing_error_2nd(
    monkeypatch, caplog, make_mock, set_logger
):
    """train_d2db_2_step 前処理(2回目)失敗"""
    global should_raise_preprocessing_error_2nd
    should_raise_preprocessing_error_2nd = True
    engineer_parameter = await get_engineer_parameter()

    status = await train_d2db_2_step(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.PREPROCESSING_2ND
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == "Preprocessing(2nd) error."
    assert status == CommandStatus.PREPROCESSING_ERROR


@pytest.mark.anyio
async def test_train_d2db_2_step_preprocessing_no_result_2nd(
    monkeypatch, caplog, make_mock, set_logger
):
    """train_d2db_2_step 前処理(2回目)結果0件"""
    global should_no_result_2nd
    should_no_result_2nd = True
    engineer_parameter = await get_engineer_parameter()

    status = await train_d2db_2_step(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.PREPROCESSING_2ND
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == "All preprocessing(2nd) failed."
    assert status == CommandStatus.PREPROCESSING_ERROR


@pytest.mark.anyio
async def test_train_d2db_write_training_parameter_error_2nd(
    monkeypatch, caplog, make_mock, set_logger
):
    """train_d2db_2_step トレーニングパラメータファイル書込(2回目)失敗"""
    global should_raise_training_param_error_2nd
    should_raise_training_param_error_2nd = True
    engineer_parameter = await get_engineer_parameter()

    status = await train_d2db_2_step(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.TRAINING_2ND
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == ("Training parameter files(2nd) write error.")
    assert status == CommandStatus.WRITE_ERROR


@pytest.mark.anyio
async def test_train_d2db_2_step_start_training_error_2nd(
    monkeypatch, caplog, make_mock, set_logger
):
    """train_d2db_2_step 学習AI(2回目) エラー"""
    global should_raise_start_training_error_2nd
    should_raise_start_training_error_2nd = True
    engineer_parameter = await get_engineer_parameter()

    status = await train_d2db_2_step(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.TRAINING_2ND
    assert reset_gpu_called is True
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == ("Training(2nd) error.")
    assert status == CommandStatus.TRAINING_ERROR


@pytest.mark.anyio
async def test_train_d2db_2_step_copy_result_file_error_2nd(
    monkeypatch, caplog, make_mock, set_logger
):
    """train_d2db_2_step 学習結果ファイル(2回目)コピーエラー"""
    global should_raise_copy_result_files_error_2nd
    should_raise_copy_result_files_error_2nd = True
    engineer_parameter = await get_engineer_parameter()

    status = await train_d2db_2_step(
        gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    )

    assert last_status == CliProgressStatus.TRAINING_2ND
    assert reset_gpu_called is True
    assert caplog.records[-1].levelno == ERROR
    assert caplog.records[-1].message == ("Training(2nd) error.")
    assert status == CommandStatus.TRAINING_ERROR
