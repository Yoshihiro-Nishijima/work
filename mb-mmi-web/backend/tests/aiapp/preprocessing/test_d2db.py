import logging

import pytest
from aiapp.mb_lib._preprocessing._ail.d2db import (  # type: ignore 外部ライブラリのため
    CorrectionCoefficient,
)
from aiapp.parameter.engineer import EngineerParameter
from aiapp.parameter.preprocessing.d2db import PreprocessorD2DB1stParameter
from aiapp.preprocessing.d2db import PreprocessorD2DB
from aiapp.preprocessing.mock.d2db import (
    PreprocessingResult,
)
from anyio import CapacityLimiter
from mbmmi.training.parameter.user import UserParameter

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


def mockrun():
    pass


class PreprocessorMock:
    def __init__(
        self,
        shading_exec: bool,
        shading_level: int,
        gauss_exec: bool,
        gauss_kernel: int,
        dyadic_exec: bool,
        crtbrt_area: int = 0,
        crtbrt_th: int = 0,
    ):
        self.shading_exec = shading_exec
        self.shading_level = shading_level
        self.gauss_exec = gauss_exec
        self.gauss_kernel = gauss_kernel
        self.dyadic_exec = dyadic_exec
        self.crtbrt_area = crtbrt_area
        self.crtbrt_th = crtbrt_th
        self.run1st = mockrun


@pytest.mark.anyio
async def test_init(tmp_path, monkeypatch):
    """Preprocessor __init__"""
    monkeypatch.setattr(
        "aiapp.preprocessing.importer_d2db.Preprocessor", PreprocessorMock
    )

    engineer_parameter = EngineerParameter(
        should_use_2_step=False,
        crtbrt_area=1,
        crtbrt_th=2,
        capacity_limiter=CapacityLimiter(3),
        progress_interval=3,
        metrics_output_interval=4,
    )
    preprocessor = PreprocessorD2DB(engineer_parameter, user_parameter)
    mock = preprocessor.preprocessor
    # Preprocessorパラメータ確認
    assert mock.shading_exec == user_parameter.shading_correction
    assert mock.shading_level == user_parameter.shading_level
    assert mock.gauss_exec == user_parameter.gauss_filter
    assert mock.gauss_kernel == user_parameter.gauss_filter_level
    assert mock.dyadic_exec == user_parameter.dyadic
    assert mock.crtbrt_area == 0
    assert mock.crtbrt_th == 0
    # __init__パラメータ確認
    assert isinstance(preprocessor.capacity_limiter, CapacityLimiter) is True
    assert preprocessor.capacity_limiter.total_tokens == 3
    assert preprocessor.run_func.__name__ == preprocessor.preprocessor.run1st.__name__
    assert preprocessor.result_list == []


class RunFuncMock:
    def __init__(self):
        self.arg_called = []

    def run_func_mock_success(
        self,
        sem_image_path,
        design_path,
        matching_result_path,
        output_image_path,
        fill_image_path,
        correction_coefficient,
    ):
        self.arg_called.append(
            [
                sem_image_path,
                design_path,
                matching_result_path,
                output_image_path,
                fill_image_path,
                correction_coefficient,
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
        result.is_success = True
        result.is_error = False
        return result

    def run_func_mock_error(
        self,
        sem_image_path,
        design_path,
        matching_result_path,
        output_image_path,
        fill_image_path,
        correction_coefficient,
    ):
        self.arg_called.append(
            [
                sem_image_path,
                design_path,
                matching_result_path,
                output_image_path,
                fill_image_path,
                correction_coefficient,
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


def assert_arg(param, arg_called_list):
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


def assert_correction_coefficient(
    actual: CorrectionCoefficient, expect: CorrectionCoefficient
):
    assert actual.mag_x == expect.mag_x
    assert actual.mag_y == expect.mag_y
    assert actual.rotation == expect.rotation
    assert actual.matching_area == expect.matching_area


@pytest.mark.anyio
async def test_run_thread(tmp_path):
    """run_thread (成功)"""
    engineer_parameter = EngineerParameter(
        should_use_2_step=False,
        crtbrt_area=1,
        crtbrt_th=2,
        capacity_limiter=CapacityLimiter(3),
        progress_interval=3,
        metrics_output_interval=4,
    )
    preprocessor = PreprocessorD2DB(engineer_parameter, user_parameter)
    run_func_mock = RunFuncMock()
    preprocessor.run_func = run_func_mock.run_func_mock_success
    correction_coefficient = CorrectionCoefficient(
        mag_x=2,
        mag_y=3,
        rotation=180,
        matching_area=-1,
    )
    param = PreprocessorD2DB1stParameter(
        sem_image_path="sem/0000001/002.bmp",
        design_path="ClippiedDesign/00011.poly5",
        matching_result_path="mat/0000001/002.mat",
        output_image_path="output/0000001/002.tif",
        fill_image_path="fill/0000001/002.tif",
        correction_coefficient=correction_coefficient,
    )
    await preprocessor.run_thread(param, limiter=CapacityLimiter(3))
    # 成功の場合は結果に追加されること
    assert len(preprocessor.result_list) == 1
    assert_arg(
        param,
        run_func_mock.arg_called,
    )


@pytest.mark.anyio
async def test_run_thread_error(tmp_path, caplog):
    """run_thread (失敗)"""
    engineer_parameter = EngineerParameter(
        should_use_2_step=False,
        crtbrt_area=1,
        crtbrt_th=2,
        capacity_limiter=CapacityLimiter(3),
        progress_interval=3,
        metrics_output_interval=4,
    )
    preprocessor = PreprocessorD2DB(engineer_parameter, user_parameter)
    run_func_mock = RunFuncMock()
    preprocessor.run_func = run_func_mock.run_func_mock_error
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
    await preprocessor.run_thread(param, limiter=CapacityLimiter(3))
    # 失敗の場合は結果に追加されないこと
    assert len(preprocessor.result_list) == 0
    assert len(caplog.records) == 1
    assert caplog.records[0].levelno == logging.ERROR


@pytest.mark.anyio
async def test_run(tmp_path):
    """run"""
    engineer_parameter = EngineerParameter(
        should_use_2_step=False,
        crtbrt_area=1,
        crtbrt_th=2,
        capacity_limiter=CapacityLimiter(3),
        progress_interval=3,
        metrics_output_interval=4,
    )
    preprocessor = PreprocessorD2DB(engineer_parameter, user_parameter)
    run_func_mock = RunFuncMock()
    preprocessor.run_func = run_func_mock.run_func_mock_success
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
    result = await preprocessor.run(param_list)

    # 結果確認
    assert len(result) == 3
    # マルチスレッドで順番不定のためソートする
    result.sort(key=lambda e: e.result.output_image_path)
    assert result[0].result.output_image_path == "output/0000001/001.tif"
    assert result[1].result.output_image_path == "output/0000001/002.tif"
    assert result[2].result.output_image_path == "output/0000002/001.tif"
    # run_thread 引数確認
    [
        assert_arg(
            param,
            run_func_mock.arg_called,
        )
        for param in param_list
    ]
