import os

import pytest

import aiapp.parameter.preprocessing.d2db as parameter_preprocessing_d2db
from aiapp.mb_lib._preprocessing._ail.d2db import (  # type: ignore 外部ライブラリのため
    CorrectionCoefficient,
)
from aiapp.parameter.preprocessing.d2db import (
    PreprocessorD2DB1stParameter,
    PreprocessorD2DB2ndParameter,
    get_correction_coefficient,
    get_enable_mask,
    write_parameter_file,
)
from aiapp.path import AiAppPath
from aiapp.preprocessing.common import FovSummary
from aiapp.preprocessing.mock.d2db import PreprocessingResult
from aiapp.preprocessing.result import D2DBRun1stResult
from mbmmi.env import Settings, init_settings
from mbmmi.result.path import ResultPath
from mbmmi.tool_data.path import TOOLDataPath
from mbmmi.training.parameter.user import UserParameter

user_parameter_for_prm_file = UserParameter(
    training_type="D2DB",
    model_name="test_model",
    result_name="test_result",
    shading_correction=True,
    shading_level=4,
    gauss_filter=False,
    gauss_filter_level=5,
    dyadic=True,
)

param_list_1st_for_prm_file = [
    PreprocessorD2DB1stParameter(
        "/path/to/sem_image_1",
        "/path/to/design_1",
        "/path/to/matching_result_1",
        "/path/to/output_image_1",
        "/path/to/fill_image_1",
        CorrectionCoefficient(
            mag_x=2.2,
            mag_y=3.3,
            rotation=180.1,
            matching_area=-1,
        ),
    ),
    PreprocessorD2DB1stParameter(
        "/path/to/sem_image_2",
        "/path/to/design_2",
        "/path/to/matching_result_2",
        "/path/to/output_image_2",
        "/path/to/fill_image_2",
        CorrectionCoefficient(
            mag_x=12,
            mag_y=13,
            rotation=360,
            matching_area=1,
        ),
    ),
]
param_list_2nd_for_prm_file = [
    PreprocessorD2DB2ndParameter(
        "/path/to/sem_image_1",
        "/path/to/design_1",
        "/path/to/matching_result_1",
        "division_image_prefix_1",
    ),
    PreprocessorD2DB2ndParameter(
        "/path/to/sem_image_2",
        "/path/to/design_2",
        "/path/to/matching_result_2",
        "division_image_prefix_2",
    ),
]


def assert_preprocessor_d2db_1st_parameter(
    actual: PreprocessorD2DB1stParameter, expect: PreprocessorD2DB1stParameter
):
    assert actual.sem_image_path == expect.sem_image_path
    assert actual.design_path == expect.design_path
    assert actual.matching_result_path == expect.matching_result_path
    assert actual.correction_coefficient.mag_x == expect.correction_coefficient.mag_x
    assert actual.correction_coefficient.mag_y == expect.correction_coefficient.mag_y
    assert (
        actual.correction_coefficient.rotation == expect.correction_coefficient.rotation
    )
    assert (
        actual.correction_coefficient.matching_area
        == expect.correction_coefficient.matching_area
    )


@pytest.mark.anyio
async def test_compose_preprocessor_d2db_1st_parameter(tmp_path, monkeypatch):
    """compose_preprocessor_d2db_1st_parameter と
    get_correction_coefficient(値設定、変換)"""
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

    mode_param_dir_6 = result_dir / "recipe" / "MMIP0006"
    os.makedirs(mode_param_dir_6, exist_ok=True)
    mode_param_path_6 = mode_param_dir_6 / "mmi_mode_param.json"
    mode_param_6 = """{
        "matching":{
            "matchingArea":"Original"
        },
        "correction":{
            "correctionMagX":2,
            "correctionMagY":3,
            "correctionRotation":180
        }
    }"""
    mode_param_path_6.write_text(mode_param_6)

    mode_param_dir_2 = result_dir / "recipe" / "MMIP0002"
    os.makedirs(mode_param_dir_2, exist_ok=True)
    mode_param_path_2 = mode_param_dir_2 / "mmi_mode_param.json"
    mode_param_2 = """{
        "matching":{
            "matchingArea": 4
        },
        "correction":{
            "correctionMagX":5,
            "correctionMagY":6,
            "correctionRotation":270
        }
    }"""
    mode_param_path_2.write_text(mode_param_2)

    ai_app_path = AiAppPath(tmp_path)
    user_parameter = UserParameter(
        training_type="D2DB",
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

    param_list = await parameter_preprocessing_d2db.compose_1st(
        ai_app_path, user_parameter, fov_list
    )

    assert len(param_list) == 2
    assert_preprocessor_d2db_1st_parameter(
        param_list[0],
        PreprocessorD2DB1stParameter(
            sem_image_path=str(tmp_path / "Tool" / tool_name / "0000002" / "004.bmp"),
            design_path=str(
                tmp_path / "Result" / result_name / "ClippiedDesign" / "00011.poly5"
            ),
            matching_result_path=str(
                tmp_path / "Result" / result_name / "0000002" / "004.mat"
            ),
            output_image_path=str(
                tmp_path / "output_image" / tool_name / "0000002" / "004.tif"
            ),
            fill_image_path=str(
                tmp_path / "fill_image" / tool_name / "0000002" / "004.tif"
            ),
            correction_coefficient=CorrectionCoefficient(
                mag_x=2,
                mag_y=3,
                rotation=180,
                matching_area=-1,
            ),
        ),
    )
    assert_preprocessor_d2db_1st_parameter(
        param_list[1],
        PreprocessorD2DB1stParameter(
            sem_image_path=str(
                tmp_path / "Tool" / "tool_name_test" / "0000003" / "003.bmp"
            ),
            design_path=str(
                tmp_path / "Result" / result_name / "ClippiedDesign" / "00013.poly5"
            ),
            matching_result_path=str(
                tmp_path / "Result" / result_name / "0000003" / "003.mat"
            ),
            output_image_path=str(
                tmp_path / "output_image" / tool_name / "0000003" / "003.tif"
            ),
            fill_image_path=str(
                tmp_path / "fill_image" / tool_name / "0000003" / "003.tif"
            ),
            correction_coefficient=CorrectionCoefficient(
                mag_x=5,
                mag_y=6,
                rotation=270,
                matching_area=4,
            ),
        ),
    )


def test_compose_preprocessor_d2db_2nd_parameter():
    """compose_preprocessor_d2db_2nd_parameter"""

    result_list = [
        D2DBRun1stResult(
            sem_image_path="test/001.bmp",
            result=PreprocessingResult(
                1,
                2,
                "test/design",
                "test/matching_result",
                "prefix",
                "test/image",
                4,
                "test/output_image_path",
                "test/fill_imge_path",
            ),
        ),
        D2DBRun1stResult(
            sem_image_path="test/002.bmp",
            result=PreprocessingResult(
                11,
                12,
                "test/design2",
                "test/matching_result2",
                "prefix2",
                "test/image2",
                14,
                "test/output_image_path2",
                "test/fill_imge_path2",
            ),
        ),
    ]
    param_list = parameter_preprocessing_d2db.compose_2nd(result_list)
    assert len(param_list) == 2
    assert param_list[0] == PreprocessorD2DB2ndParameter(
        sem_image_path="test/001.bmp",
        design_path="test/design",
        matching_result_path="test/matching_result",
        division_image_prefix="test/output_image_path",
    )
    assert param_list[1] == PreprocessorD2DB2ndParameter(
        sem_image_path="test/002.bmp",
        design_path="test/design2",
        matching_result_path="test/matching_result2",
        division_image_prefix="test/output_image_path2",
    )


@pytest.mark.anyio
async def test_get_correction_coefficient(tmp_path):
    """get_correction_coefficient 成功"""

    area_no = 1
    mode_param_dir = tmp_path / "MMIP0001"
    os.makedirs(mode_param_dir, exist_ok=True)
    mode_param_path = mode_param_dir / "mmi_mode_param.json"
    mode_param = """{
        "matching":{
            "matchingArea": 4
        },
        "correction":{
            "correctionMagX":5,
            "correctionMagY":6,
            "correctionRotation":270
        }
    }"""
    mode_param_path.write_text(mode_param)
    coefficient = await get_correction_coefficient(tmp_path, area_no)
    assert coefficient.mag_x == 5
    assert coefficient.mag_y == 6
    assert coefficient.rotation == 270
    assert coefficient.matching_area == 4


# TODO ABCCは顧客回答待ち
@pytest.mark.parametrize(
    ("user_parameter", "expected_text"),
    [
        (
            UserParameter(
                training_type="D2DB",
                model_name="test_model",
                result_name="test_result",
                shading_correction=True,
                shading_level=4,
                gauss_filter=False,
                gauss_filter_level=5,
                dyadic=False,
            ),
            """Shade_Flag=1,4
Gauss_Fillter=0,5
EnableMask=2
Dyadic=0
CtrContrast=0,0,0
ImgDivide=0
ABCC=
""",
        ),
        (
            UserParameter(
                training_type="D2DB",
                model_name="test_model",
                result_name="test_result",
                shading_correction=False,
                shading_level=4,
                gauss_filter=True,
                gauss_filter_level=5,
                dyadic=False,
            ),
            """Shade_Flag=0,4
Gauss_Fillter=1,5
EnableMask=2
Dyadic=0
CtrContrast=0,0,0
ImgDivide=0
ABCC=
""",
        ),
        (
            UserParameter(
                training_type="D2DB",
                model_name="test_model",
                result_name="test_result",
                shading_correction=False,
                shading_level=4,
                gauss_filter=False,
                gauss_filter_level=5,
                dyadic=True,
            ),
            """Shade_Flag=0,4
Gauss_Fillter=0,5
EnableMask=2
Dyadic=1
CtrContrast=0,0,0
ImgDivide=0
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

    await write_parameter_file(prm_path, user_parameter, 2)

    assert prm_path.read_text() == expected_text


@pytest.mark.anyio
async def test_write_preprocessing_parameter_file_error(tmp_path):
    """write_preprocessing_parameter_file エラー"""
    prm_path = tmp_path / "write_prm.txt"
    os.makedirs(prm_path, exist_ok=True)

    with pytest.raises(IsADirectoryError):
        await write_parameter_file(prm_path, user_parameter_for_prm_file, "1")


@pytest.mark.anyio
async def test_get_enable_mask(tmp_path):
    """get_enable_mask 成功"""
    file_path = tmp_path / "system.txt"
    file_path.write_text("""TestItem1=10
TestItem2=20
EnableMask=1
TestItem3=30
""")
    enable_mask = await get_enable_mask(file_path)
    assert enable_mask == 1


@pytest.mark.anyio
async def test_get_enable_mask_no_enable_mask(tmp_path):
    """get_enable_mask enable_mask設定なし"""
    file_path = tmp_path / "system.txt"
    file_path.write_text("""TestItem1=10
TestItem2=20
TestItem3=30
""")
    enable_mask = await get_enable_mask(file_path)
    assert enable_mask == 0


@pytest.mark.anyio
async def test_get_enable_mask_not_number(tmp_path):
    """get_enable_mask enable_maskが数値でない"""
    file_path = tmp_path / "system.txt"
    file_path.write_text("""TestItem1=10
TestItem2=20
EnableMask=test_string
TestItem3=30
""")
    enable_mask = await get_enable_mask(file_path)
    assert enable_mask == 0


@pytest.mark.anyio
async def test_get_enable_mask_no_file(tmp_path):
    """get_enable_mask fileなし"""
    file_path = tmp_path / "system.txt"
    with pytest.raises(FileNotFoundError):
        await get_enable_mask(file_path)
