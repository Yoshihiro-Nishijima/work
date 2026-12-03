import logging

import pytest
from aiapp.parameter.engineer import EngineerParameter
from aiapp.parameter.preprocessing.d2d import PreprocessorD2DParameter
from aiapp.preprocessing.d2d import PreprocessorD2D
from aiapp.preprocessing.mock.d2d import PreprocessingResult
from anyio import CapacityLimiter
from mbmmi.training.parameter.user import UserParameter

user_parameter = UserParameter(
    training_type="D2D",
    model_name="test_model",
    result_name="test_result",
    brightness=True,
    blur=False,
    zoom=True,
    clip_limit=4,
    block_size=5,
    sigma_color=6,
    sigma_space=7,
    ratio=8.1,
)


def mockrun():
    pass


class PreprocessorMock:
    def __init__(
        self,
        brightness_contrast: bool,
        blur: bool,
        zoom: bool,
        clip_limit: int,
        block_size: int,
        sigma_color: int,
        sigma_space: int,
        zoom_ratio: float,
    ):
        self.brightness_contrast = brightness_contrast
        self.blur = blur
        self.zoom = zoom
        self.clip_limit = clip_limit
        self.block_size = block_size
        self.sigma_color = sigma_color
        self.sigma_space = sigma_space
        self.zoom_ratio = zoom_ratio
        self.run = mockrun


@pytest.mark.anyio
async def test_init(tmp_path, monkeypatch):
    """Preprocessor __init__"""
    monkeypatch.setattr(
        "aiapp.preprocessing.importer_d2d.Preprocessor", PreprocessorMock
    )

    engineer_parameter = EngineerParameter(
        should_use_2_step=False,
        crtbrt_area=1,
        crtbrt_th=2,
        capacity_limiter=CapacityLimiter(3),
        progress_interval=3,
        metrics_output_interval=4,
    )
    preprocessor = PreprocessorD2D(engineer_parameter, user_parameter)
    mock = preprocessor.preprocessor
    # Preprocessorパラメータ確認
    assert mock.brightness_contrast == user_parameter.brightness
    assert mock.blur == user_parameter.blur
    assert mock.zoom == user_parameter.zoom
    assert mock.clip_limit == user_parameter.clip_limit
    assert mock.block_size == user_parameter.block_size
    assert mock.sigma_color == user_parameter.sigma_color
    assert mock.sigma_space == user_parameter.sigma_space
    assert mock.zoom_ratio == user_parameter.ratio
    # __init__パラメータ確認
    assert isinstance(preprocessor.capacity_limiter, CapacityLimiter) is True
    assert preprocessor.capacity_limiter.total_tokens == 3
    assert preprocessor.run_func.__name__ == preprocessor.preprocessor.run.__name__
    assert preprocessor.result_list == []


class RunFuncMock:
    def __init__(self):
        self.arg_called = []

    def run_func_mock_success(self, sem_image_path, output_image_path):
        self.arg_called.append([sem_image_path, output_image_path])
        result = PreprocessingResult(0, 0, output_image_path)
        result.is_success = True
        result.is_error = False
        return result

    def run_func_mock_error(self, sem_image_path, output_image_path):
        self.arg_called.append({sem_image_path, output_image_path})
        result = PreprocessingResult(0, 0, output_image_path)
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
    assert arg_called[0] == [param.sem_image_path, param.output_image_path]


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
    preprocessor = PreprocessorD2D(engineer_parameter, user_parameter)
    run_func_mock = RunFuncMock()
    preprocessor.run_func = run_func_mock.run_func_mock_success
    param = PreprocessorD2DParameter(
        sem_image_path="sem/0000001/002.bmp", output_image_path="output/0000001/002.tif"
    )
    await preprocessor.run_thread(param, limiter=CapacityLimiter(3))
    # 成功の場合は結果に追加されること
    assert len(preprocessor.result_list) == 1
    assert_arg(param, run_func_mock.arg_called)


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
    preprocessor = PreprocessorD2D(engineer_parameter, user_parameter)
    run_func_mock = RunFuncMock()
    preprocessor.run_func = run_func_mock.run_func_mock_error
    param = PreprocessorD2DParameter(
        sem_image_path="sem/0000001/002.bmp", output_image_path="output/0000001/002.tif"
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
    preprocessor = PreprocessorD2D(engineer_parameter, user_parameter)
    run_func_mock = RunFuncMock()
    preprocessor.run_func = run_func_mock.run_func_mock_success
    param_list = [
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
    result = await preprocessor.run(param_list)

    # 結果確認
    assert len(result) == 3
    # マルチスレッドで順番不定のためソートする
    result.sort(key=lambda e: e.output_image_path)
    assert result[0].output_image_path == "output/000001/001.tif"
    assert result[1].output_image_path == "output/000001/002.tif"
    assert result[2].output_image_path == "output/000002/001.tif"

    # run_thread 引数確認
    [assert_arg(param, run_func_mock.arg_called) for param in param_list]
