import logging

import pytest
from aiapp.mb_lib._preprocessing._ail.d2db import (  # type: ignore 外部ライブラリのため
    CorrectionCoefficient,
)
from aiapp.parameter.engineer import EngineerParameter
from aiapp.parameter.preprocessing.d2db import (
    PreprocessorD2DB1stParameter,
    PreprocessorD2DB2ndParameter,
)
from aiapp.path import AiAppPath
from aiapp.preprocessing.d2db_2_step import PreprocessorD2DB2Step
from aiapp.preprocessing.mock.d2db import (
    PreprocessingResult,
)
from anyio import CapacityLimiter
from mbmmi.training.parameter.user import UserParameter


def mockrun1st():
    pass


def mockrun2nd():
    pass


class PreprocessorMock:
    def __init__(
        self,
        shading_exec: bool,
        shading_level: int,
        gauss_exec: bool,
        gauss_kernel: int,
        dyadic_exec: bool,
        crtbrt_area: int,
        crtbrt_th: int,
    ):
        self.shading_exec = shading_exec
        self.shading_level = shading_level
        self.gauss_exec = gauss_exec
        self.gauss_kernel = gauss_kernel
        self.dyadic_exec = dyadic_exec
        self.crtbrt_area = crtbrt_area
        self.crtbrt_th = crtbrt_th
        self.run1st = mockrun1st
        self.run2nd = mockrun2nd


@pytest.mark.anyio
async def test_init(tmp_path, monkeypatch):
    """Preprocessor __init__"""
    monkeypatch.setattr(
        "aiapp.preprocessing.importer_d2db.Preprocessor", PreprocessorMock
    )

    ai_app_path = AiAppPath(tmp_path)
    engineer_parameter = EngineerParameter(
        should_use_2_step=True,
        crtbrt_area=10,
        crtbrt_th=20,
        capacity_limiter=CapacityLimiter(3),
        progress_interval=30,
        metrics_output_interval=40,
    )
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
    preprocessor = PreprocessorD2DB2Step(
        ai_app_path, engineer_parameter, user_parameter
    )
    mock = preprocessor.preprocessor
    # Preprocessorパラメータ確認
    assert mock.shading_exec == user_parameter.shading_correction
    assert mock.shading_level == user_parameter.shading_level
    assert mock.gauss_exec == user_parameter.gauss_filter
    assert mock.gauss_kernel == user_parameter.gauss_filter_level
    assert mock.dyadic_exec == user_parameter.dyadic
    assert mock.crtbrt_area == engineer_parameter.crtbrt_area
    assert mock.crtbrt_th == engineer_parameter.crtbrt_th
    # __init__パラメータ確認
    assert isinstance(preprocessor.capacity_limiter, CapacityLimiter) is True
    assert preprocessor.capacity_limiter.total_tokens == 3
    assert (
        preprocessor.run_func_1st.__name__ == preprocessor.preprocessor.run1st.__name__
    )
    assert (
        preprocessor.run_func_2nd.__name__ == preprocessor.preprocessor.run2nd.__name__
    )
    assert preprocessor.model_file_path == ai_app_path.model_file_dir()
    assert preprocessor.output_image_path == ai_app_path.output_image_dir()
    assert preprocessor.fill_image_path == ai_app_path.fill_image_dir()
    assert preprocessor.division_image_1st_dir == ai_app_path.division_images_1st_dir()
    assert preprocessor.division_image_2nd_dir == ai_app_path.division_images_2nd_dir()
    assert preprocessor.result_list_1st == []
    assert preprocessor.result_list_2nd == []


class RunFunc1stMock:
    def __init__(self):
        self.arg_called = []

    def run_func_1st_mock_success(
        self,
        sem_image_path,
        design_path,
        matching_result_path,
        output_image_path,
        fill_image_path,
        correction_coefficient,
        division_images_dir,
    ):
        self.arg_called.append(
            [
                sem_image_path,
                design_path,
                matching_result_path,
                output_image_path,
                fill_image_path,
                correction_coefficient,
                division_images_dir,
            ]
        )
        [mfov_dir, file_name] = sem_image_path.split("/")[-2:]
        result = PreprocessingResult(
            0,
            0,
            design_path,
            matching_result_path,
            "prefix",
            None,
            None,
            output_image_path,
            fill_image_path,
        )
        result.is_success = True
        result.is_error = False
        return result

    def run_func_1st_mock_error(
        self,
        sem_image_path,
        design_path,
        matching_result_path,
        output_image_path,
        fill_image_path,
        correction_coefficient,
        division_images_dir,
    ):
        self.arg_called.append(
            [
                sem_image_path,
                design_path,
                matching_result_path,
                output_image_path,
                fill_image_path,
                correction_coefficient,
                division_images_dir,
            ]
        )
        result = PreprocessingResult(
            0,
            0,
            design_path,
            matching_result_path,
            "prefix",
            None,
            None,
            output_image_path,
            fill_image_path,
        )
        result.is_success = False
        result.is_error = True
        return result


def assert_arg_1st(param, arg_called_list, division_image_dir):
    arg_called = [
        arg_called
        for arg_called in arg_called_list
        if arg_called[0] == param.sem_image_path
    ]
    if len(arg_called) < 1:
        pytest.Fail("arg not found")
    assert arg_called[0][0:5] == [
        param.sem_image_path,
        param.design_path,
        param.matching_result_path,
        param.output_image_path,
        param.fill_image_path,
    ]
    assert_correction_coefficient(arg_called[0][5], param.correction_coefficient)
    assert arg_called[0][6] == division_image_dir


def assert_correction_coefficient(
    actual: CorrectionCoefficient, expect: CorrectionCoefficient
):
    assert actual.mag_x == expect.mag_x
    assert actual.mag_y == expect.mag_y
    assert actual.rotation == expect.rotation
    assert actual.matching_area == expect.matching_area


@pytest.mark.anyio
async def test_run_thread_1st(tmp_path):
    """run_thread_1st (成功)"""
    ai_app_path = AiAppPath(tmp_path)
    engineer_parameter = EngineerParameter(
        should_use_2_step=True,
        crtbrt_area=1,
        crtbrt_th=2,
        capacity_limiter=CapacityLimiter(3),
        progress_interval=30,
        metrics_output_interval=40,
    )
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
    preprocessor = PreprocessorD2DB2Step(
        ai_app_path, engineer_parameter, user_parameter
    )
    run_func_mock = RunFunc1stMock()
    preprocessor.run_func_1st = run_func_mock.run_func_1st_mock_success
    param = PreprocessorD2DB1stParameter(
        sem_image_path="sem/0000001/002.bmp",
        design_path="ClippiedDesign/00011.poly5",
        matching_result_path="mat/0000001/002.mat",
        output_image_path="output/0000001/002.tif",
        fill_image_path="fill/0000001/002.tif",
        correction_coefficient=CorrectionCoefficient(
            mag_x=2,
            mag_y=3,
            rotation=180,
            matching_area=-1,
        ),
    )
    await preprocessor.run_thread_1st(param, limiter=CapacityLimiter(3))
    # 成功の場合は結果に追加されること
    assert len(preprocessor.result_list_1st) == 1
    assert_arg_1st(
        param,
        run_func_mock.arg_called,
        ai_app_path.division_images_1st_dir(),
    )


@pytest.mark.anyio
async def test_run_thread_1st_error(tmp_path, caplog):
    """run_thread_1st (失敗)"""
    ai_app_path = AiAppPath(tmp_path)
    engineer_parameter = EngineerParameter(
        should_use_2_step=True,
        crtbrt_area=1,
        crtbrt_th=2,
        capacity_limiter=CapacityLimiter(3),
        progress_interval=30,
        metrics_output_interval=40,
    )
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
    preprocessor = PreprocessorD2DB2Step(
        ai_app_path, engineer_parameter, user_parameter
    )
    run_func_mock = RunFunc1stMock()
    preprocessor.run_func_1st = run_func_mock.run_func_1st_mock_error
    param = PreprocessorD2DB1stParameter(
        sem_image_path="sem/0000001/002.bmp",
        design_path="ClippiedDesign/00011.poly5",
        matching_result_path="mat/0000001/002.mat",
        output_image_path="output/0000001/002.tif",
        fill_image_path="fill/0000001/002.tif",
        correction_coefficient=CorrectionCoefficient(
            mag_x=2,
            mag_y=3,
            rotation=180,
            matching_area=-1,
        ),
    )
    await preprocessor.run_thread_1st(param, limiter=CapacityLimiter(3))
    # 失敗の場合は結果に追加されないこと
    assert len(preprocessor.result_list_1st) == 0
    assert len(caplog.records) == 1
    assert caplog.records[0].levelno == logging.ERROR


@pytest.mark.anyio
async def test_run1st(tmp_path):
    """run1st"""
    ai_app_path = AiAppPath(tmp_path)
    engineer_parameter = EngineerParameter(
        should_use_2_step=True,
        crtbrt_area=1,
        crtbrt_th=2,
        capacity_limiter=CapacityLimiter(3),
        progress_interval=30,
        metrics_output_interval=40,
    )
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
    preprocessor = PreprocessorD2DB2Step(
        ai_app_path, engineer_parameter, user_parameter
    )
    run_func_mock = RunFunc1stMock()
    preprocessor.run_func_1st = run_func_mock.run_func_1st_mock_success
    param_list = [
        PreprocessorD2DB1stParameter(
            sem_image_path="sem/0000001/002.bmp",
            design_path="ClippiedDesign/00011.poly5",
            matching_result_path="mat/0000001/002.mat",
            output_image_path="output/0000001/002.tif",
            fill_image_path="fill/0000001/002.tif",
            correction_coefficient=CorrectionCoefficient(
                mag_x=2,
                mag_y=3,
                rotation=180,
                matching_area=-1,
            ),
        ),
        PreprocessorD2DB1stParameter(
            sem_image_path="sem/0000002/001.bmp",
            design_path="ClippiedDesign/00012.poly5",
            matching_result_path="mat/0000002/001.mat",
            output_image_path="output/0000002/001.tif",
            fill_image_path="fill/0000002/001.tif",
            correction_coefficient=CorrectionCoefficient(
                mag_x=2,
                mag_y=3,
                rotation=180,
                matching_area=-1,
            ),
        ),
        PreprocessorD2DB1stParameter(
            sem_image_path="sem/0000001/001.bmp",
            design_path="ClippiedDesign/00013.poly5",
            matching_result_path="mat/0000001/001.mat",
            output_image_path="output/0000001/001.tif",
            fill_image_path="fill/0000001/001.tif",
            correction_coefficient=CorrectionCoefficient(
                mag_x=2,
                mag_y=3,
                rotation=180,
                matching_area=-1,
            ),
        ),
    ]
    result = await preprocessor.run1st(param_list)

    # 結果確認
    assert len(result) == 3
    # マルチスレッドで順番不定のためソートする
    result.sort(key=lambda e: e.result.output_image_path)
    assert result[0].result.output_image_path == "output/0000001/001.tif"
    assert result[1].result.output_image_path == "output/0000001/002.tif"
    assert result[2].result.output_image_path == "output/0000002/001.tif"
    # run_thread 引数確認
    [
        assert_arg_1st(
            param,
            run_func_mock.arg_called,
            ai_app_path.division_images_1st_dir(),
        )
        for param in param_list
    ]


class RunFunc2ndMock:
    def __init__(self):
        self.arg_called = []

    def run_func_2nd_mock_success(
        self,
        sem_image_path,
        design_path,
        matching_result_path,
        brightness_correction_model,
        division_image_prefix,
        division_images_dir,
    ):
        self.arg_called.append(
            [
                sem_image_path,
                design_path,
                matching_result_path,
                brightness_correction_model,
                division_image_prefix,
                division_images_dir,
            ]
        )
        [mfov_dir, file_name] = sem_image_path.split("/")[-2:]
        result = PreprocessingResult(
            0,
            0,
            design_path,
            matching_result_path,
            "prefix",
            division_images_dir,
            4,
            division_images_dir / mfov_dir / file_name,
            division_images_dir,
        )
        result.is_success = True
        result.is_error = False
        return result

    def run_func_2nd_mock_error(
        self,
        sem_image_path,
        design_path,
        matching_result_path,
        brightness_correction_model,
        division_image_prefix,
        division_images_dir,
    ):
        self.arg_called.append(
            [
                sem_image_path,
                design_path,
                matching_result_path,
                brightness_correction_model,
                division_image_prefix,
                division_images_dir,
            ]
        )
        result = PreprocessingResult(
            0,
            0,
            design_path,
            matching_result_path,
            "prefix",
            None,
            None,
            "output_image_path",
            "fill_image_path",
        )
        result.is_success = False
        result.is_error = True
        return result


def assert_arg_2nd(param, arg_called_list, model_file_path, division_image_dir):
    arg_called = [
        arg_called
        for arg_called in arg_called_list
        if arg_called[0] == param.sem_image_path
    ]
    if len(arg_called) < 1:
        pytest.Fail("arg not found")
    assert arg_called[0] == [
        param.sem_image_path,
        param.design_path,
        param.matching_result_path,
        model_file_path,
        param.division_image_prefix,
        division_image_dir,
    ]


@pytest.mark.anyio
async def test_run_thread_2nd(tmp_path):
    """run_thread_2nd (成功)"""
    ai_app_path = AiAppPath(tmp_path)
    engineer_parameter = EngineerParameter(
        should_use_2_step=False,
        crtbrt_area=1,
        crtbrt_th=2,
        capacity_limiter=CapacityLimiter(3),
        progress_interval=30,
        metrics_output_interval=40,
    )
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
    preprocessor = PreprocessorD2DB2Step(
        ai_app_path, engineer_parameter, user_parameter
    )
    run_func_mock = RunFunc2ndMock()
    preprocessor.run_func_2nd = run_func_mock.run_func_2nd_mock_success
    param = PreprocessorD2DB2ndParameter(
        sem_image_path="sem/000001/002.bmp",
        design_path="ClippiedDesign/00011.poly5",
        matching_result_path="mat/0000001/002.mat",
        division_image_prefix="output_image",
    )
    await preprocessor.run_thread_2nd(param, limiter=CapacityLimiter(3))
    # 成功の場合は結果に追加されること
    assert len(preprocessor.result_list_2nd) == 1
    assert_arg_2nd(
        param,
        run_func_mock.arg_called,
        ai_app_path.model_file_dir(),
        ai_app_path.division_images_2nd_dir(),
    )


@pytest.mark.anyio
async def test_run_thread_2nd_error(tmp_path, caplog):
    """run_thread_2nd (失敗)"""
    ai_app_path = AiAppPath(tmp_path)
    engineer_parameter = EngineerParameter(
        should_use_2_step=False,
        crtbrt_area=1,
        crtbrt_th=2,
        capacity_limiter=CapacityLimiter(3),
        progress_interval=30,
        metrics_output_interval=40,
    )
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
    preprocessor = PreprocessorD2DB2Step(
        ai_app_path, engineer_parameter, user_parameter
    )
    run_func_mock = RunFunc2ndMock()
    preprocessor.run_func_2nd = run_func_mock.run_func_2nd_mock_error
    param = PreprocessorD2DB2ndParameter(
        sem_image_path="sem/000001/002.bmp",
        design_path="ClippiedDesign/00011.poly5",
        matching_result_path="mat/0000001/002.mat",
        division_image_prefix="output_image",
    )
    await preprocessor.run_thread_2nd(param, limiter=CapacityLimiter(3))
    # 失敗の場合は結果に追加されないこと
    assert len(preprocessor.result_list_2nd) == 0
    assert len(caplog.records) == 1
    assert caplog.records[0].levelno == logging.ERROR


@pytest.mark.anyio
async def test_run2nd(tmp_path):
    """run2nd"""
    ai_app_path = AiAppPath(tmp_path)
    engineer_parameter = EngineerParameter(
        should_use_2_step=True,
        crtbrt_area=1,
        crtbrt_th=2,
        capacity_limiter=CapacityLimiter(3),
        progress_interval=30,
        metrics_output_interval=40,
    )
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
    preprocessor = PreprocessorD2DB2Step(
        ai_app_path, engineer_parameter, user_parameter
    )
    run_func_mock = RunFunc2ndMock()
    preprocessor.run_func_2nd = run_func_mock.run_func_2nd_mock_success
    param_list = [
        PreprocessorD2DB2ndParameter(
            sem_image_path="sem/000001/002.bmp",
            design_path="ClippiedDesign/00011.poly5",
            matching_result_path="mat/0000001/002.mat",
            division_image_prefix="output_image",
        ),
        PreprocessorD2DB2ndParameter(
            sem_image_path="sem/000002/001.bmp",
            design_path="ClippiedDesign/00011.poly5",
            matching_result_path="mat/0000002/001.mat",
            division_image_prefix="output_image",
        ),
        PreprocessorD2DB2ndParameter(
            sem_image_path="sem/000001/001.bmp",
            design_path="ClippiedDesign/00011.poly5",
            matching_result_path="mat/0000001/001.mat",
            division_image_prefix="output_image",
        ),
    ]
    result = await preprocessor.run2nd(param_list)

    # 結果確認
    assert len(result) == 3
    # マルチスレッドで順番不定のためソートする
    result.sort(key=lambda e: e.output_image_path)
    assert (
        result[0].output_image_path
        == ai_app_path.division_images_2nd_dir() / "000001/001.bmp"
    )
    assert (
        result[1].output_image_path
        == ai_app_path.division_images_2nd_dir() / "000001/002.bmp"
    )
    assert (
        result[2].output_image_path
        == ai_app_path.division_images_2nd_dir() / "000002/001.bmp"
    )
    # run_thread 引数確認
    [
        assert_arg_2nd(
            param,
            run_func_mock.arg_called,
            ai_app_path.model_file_dir(),
            ai_app_path.division_images_2nd_dir(),
        )
        for param in param_list
    ]
