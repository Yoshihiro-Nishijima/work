import os

import pytest

import aiapp.parameter.preprocessing.d2d as parameter_preprocessing_d2d
from aiapp.parameter.preprocessing.d2d import (
    PreprocessorD2DParameter,
    write_parameter_file,
)
from aiapp.path import AiAppPath
from aiapp.preprocessing.common import FovSummary
from mbmmi.env import Settings, init_settings
from mbmmi.result.path import ResultPath
from mbmmi.tool_data.path import TOOLDataPath
from mbmmi.training.parameter.user import UserParameter

user_parameter_for_prm_file = UserParameter(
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


@pytest.mark.anyio
async def test_compose_preprocessor_d2d_parameter(tmp_path, monkeypatch):
    result_name = "test_result"
    result_dir = tmp_path / "Result" / result_name
    os.makedirs(result_dir, exist_ok=True)
    tool_name = "tool_name_test"
    tool_dir = tmp_path / "Tool" / tool_name
    os.makedirs(tool_dir, exist_ok=True)

    monkeypatch.setattr(
        Settings,
        "result_path",
        lambda self, name: ResultPath(tmp_path / "Result" / name),
    )
    monkeypatch.setattr(
        Settings,
        "tool_data_path",
        lambda self, name: TOOLDataPath(tmp_path / "Tool" / name),
    )
    init_settings()

    record_path = result_dir / "record.json"
    record_json = """{
        "toolData": "tool_name_test"
    }"""
    record_path.write_text(record_json)

    ai_app_path = AiAppPath(tmp_path)
    user_parameter = UserParameter(
        training_type="D2D",
        model_name="model_name",
        result_name=result_name,
    )
    fov_list = [
        FovSummary(
            image_no=2,
            mfov_no=2,
            sfov_no=4,
            area_no=6,
            poly_no=11,
        ),
        FovSummary(
            image_no=4,
            mfov_no=3,
            sfov_no=3,
            area_no=2,
            poly_no=13,
        ),
    ]

    param_list = await parameter_preprocessing_d2d.compose(
        ai_app_path, user_parameter, fov_list
    )

    assert len(param_list) == 2
    assert param_list[0] == PreprocessorD2DParameter(
        sem_image_path=str(tmp_path / "Tool" / tool_name / "0000002" / "004.bmp"),
        output_image_path=str(
            tmp_path / "output_image" / tool_name / "0000002" / "004.tif"
        ),
    )
    assert param_list[1] == PreprocessorD2DParameter(
        sem_image_path=str(tmp_path / "Tool" / tool_name / "0000003" / "003.bmp"),
        output_image_path=str(
            tmp_path / "output_image" / tool_name / "0000003" / "003.tif"
        ),
    )


# TODO ABCCは顧客回答待ち
@pytest.mark.parametrize(
    ("user_parameter", "expected_text"),
    [
        (
            UserParameter(
                training_type="D2D",
                model_name="test_model",
                result_name="test_result",
                is_segmentation_training=True,
                brightness=False,
                blur=False,
                zoom=False,
                clip_limit=4,
                block_size=5,
                sigma_color=6,
                sigma_space=7,
                ratio=8.1,
            ),
            """CLAHE=0,4,5
Bilateral=0,6,7
Zoom=0,8.1
Segmentation=1
ABCC=
""",
        ),
        (
            UserParameter(
                training_type="D2D",
                model_name="test_model",
                result_name="test_result",
                is_segmentation_training=False,
                brightness=True,
                blur=False,
                zoom=False,
                clip_limit=4,
                block_size=5,
                sigma_color=6,
                sigma_space=7,
                ratio=8.1,
            ),
            """CLAHE=1,4,5
Bilateral=0,6,7
Zoom=0,8.1
Segmentation=0
ABCC=
""",
        ),
        (
            UserParameter(
                training_type="D2D",
                model_name="test_model",
                result_name="test_result",
                is_segmentation_training=False,
                brightness=False,
                blur=True,
                zoom=False,
                clip_limit=4,
                block_size=5,
                sigma_color=6,
                sigma_space=7,
                ratio=8.1,
            ),
            """CLAHE=0,4,5
Bilateral=1,6,7
Zoom=0,8.1
Segmentation=0
ABCC=
""",
        ),
        (
            UserParameter(
                training_type="D2D",
                model_name="test_model",
                result_name="test_result",
                is_segmentation_training=False,
                brightness=False,
                blur=False,
                zoom=True,
                clip_limit=4,
                block_size=5,
                sigma_color=6,
                sigma_space=7,
                ratio=8.1,
            ),
            """CLAHE=0,4,5
Bilateral=0,6,7
Zoom=1,8.1
Segmentation=0
ABCC=
""",
        ),
    ],
)
@pytest.mark.anyio
async def test_write_preprocessing_parameter_file(
    tmp_path, user_parameter, expected_text
):
    """write_preprocessing_parameter_file 成功"""
    prm_path = tmp_path / "write_prm.txt"

    await write_parameter_file(prm_path, user_parameter)

    assert prm_path.read_text() == expected_text


@pytest.mark.anyio
async def test_write_preprocessing_parameter_file_error(tmp_path):
    """write_preprocessing_parameter_file 失敗"""
    prm_path = tmp_path / "write_prm.txt"
    os.makedirs(prm_path, exist_ok=True)

    with pytest.raises(IsADirectoryError):
        await write_parameter_file(prm_path, user_parameter_for_prm_file)
