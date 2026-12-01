import os

import pytest
from click.testing import CliRunner
from mbmmi.recipe_cli.__main__ import (
    EXIT_CODE_VALIDATION_ERROR_COMMON,
    EXIT_CODE_VALIDATION_ERROR_MODE,
    recipe_cli,
)
from mbmmi.result import ResultPath

MMI_COMMON_PARAM_MATCHING = """
{
    "fileID":"MB-MMI-Common",
    "version":1,
    "revision":1,
    "comment":"",
    "upload":[{
        "enabled":false,
        "server":"FooServer2",
        "defectImages":false,
        "umMarker":false
    },{
        "enabled":true,
        "server":"SubA",
        "defectImages":false,
        "umMarker":false
    }],
    "jobType":"Matching",
    "design":{
        "designType":"Imported",
        "designData":"A1_161017_2121",
        "cellName":"",
        "offsetX":9955.335,
        "offsetY":10267.022,
        "designLayer":[{
            "layerID":1,
            "type":"Target",
            "tone":"Clear",
            "process":"Normal",
            "layers":[{
                "layerNo":12,
                "dataType":0,
                "filterDilationX":0,
                "filterDilationY":0
            }]
        }],
        "manualLayout":{
            "tone":"Dark",
            "category":"Hole",
            "sizeX":10.0,
            "sizeY":10.0,
            "pitchX":25.0,
            "pitchY":25.0,
            "shiftX":12.5,
            "shiftY":12.5
        }
    }
}
"""

MMI_COMMON_PARAM_TRAINABLE_D2D = """
{
    "fileID":"MB-MMI-Common",
    "version":1,
    "revision":1,
    "comment":"",
    "upload":[{
        "enabled":false,
        "server":"",
        "defectImages":false,
        "umMarker":false
    }, {
        "enabled":false,
        "server":"",
        "defectImages":false,
        "umMarker":false
    }],
    "jobType":"Trainable D2D",
    "design":{
        "designType":"Imported",
        "designData":"A1_161017_2121",
        "cellName":"",
        "offsetX":9959.335,
        "offsetY":10267.022,
        "designLayer":[{
            "layerID":1,
            "type":"Target",
            "tone":"Clear",
            "process":"Normal",
            "layers":[{
                "layerNo":12,
                "dataType":0,
                "filterDilationX":0,
                "filterDilationY":0
            }]
        }],
        "manualLayout":{
            "tone":"Dark",
            "category":"Hole",
            "sizeX":10.0,
            "sizeY":10.0,
            "pitchX":25.0,
            "pitchY":25.0,
            "shiftX":12.5,
            "shiftY":12.5
        }
    }
}
"""

AREA_LIST = """[{"areaNo":1,"fovWidth":12.44,"fovHeight":10.8}]"""

MMI_MODE_PARAM_MATCHING = """
{
    "fileID":"MB-MMI-Mode",
    "version":1,
    "revision":1,
    "comment":"",
    "matching":{
        "layerType":"All",
        "searchArea":96,
        "matchingArea":"Original",
        "matchingMethod":"Unique Plane",
        "erosionMitigation":"Off",
        "alignmentMode":"Auto",
        "reductionRatio":"1/2"
    },
    "inspection":{
        "detection":{
            "model":"test_d2db",
            "threshold":5,
            "toleranceDistance":1,
            "positiveGain":100,
            "negativeGain":100
        },
        "defectGroup":{
            "grouping":false,
            "distance":10
        },
        "defectFilters":[
            {
                "abnormality":5.9,
                "width":{"min":0,"max":12000},
                "height":{"min":0,"max":12000},
                "grayscale":{"min":0,"max":255},
                "grayscaleDiff":{"min":-255,"max":255},
                "layer":[1]
            },{
                "abnormality":5.5,
                "width":{"min":0,"max":12000},
                "height":{"min":0,"max":12000},
                "grayscale":{"min":0,"max":255},
                "grayscaleDiff":{"min":-255,"max":255},
                "layer":[1]
            },{
                "abnormality":5,
                "width":{"min":0,"max":12000},
                "height":{"min":0,"max":12000},
                "grayscale":{"min":0,"max":255},
                "grayscaleDiff":{"min":-255,"max":255},
                "layer":[1]
            },{
                "abnormality":4.75,
                "width":{"min":0,"max":12000},
                "height":{"min":0,"max":12000},
                "grayscale":{"min":0,"max":255},
                "grayscaleDiff":{"min":-255,"max":255},
                "layer":[1]
            },{
                "abnormality":4.5,
                "width":{"min":0,"max":12000},
                "height":{"min":0,"max":12000},
                "grayscale":{"min":0,"max":255},
                "grayscaleDiff":{"min":-255,"max":255},
                "layer":[1]
            },{
                "abnormality":4.25,
                "width":{"min":0,"max":12000},
                "height":{"min":0,"max":12000},
                "grayscale":{"min":0,"max":255},
                "grayscaleDiff":{"min":-255,"max":255},
                "layer":[1]
            },{
                "abnormality":4,
                "width":{"min":0,"max":12000},
                "height":{"min":0,"max":12000},
                "grayscale":{"min":0,"max":255},
                "grayscaleDiff":{"min":-255,"max":255},
                "layer":[1]
            },{
                "abnormality":3,
                "width":{"min":0,"max":12000},
                "height":{"min":0,"max":12000},
                "grayscale":{"min":0,"max":255},
                "grayscaleDiff":{"min":-255,"max":255},
                "layer":[1]
            }
        ],
        "clipping":{
            "fov":1.024
        },
        "segSensitivity":[]
    },
    "correction":{
        "correctionMagX":1,
        "correctionMagY":1,
        "correctionRotation":180
    }
}
"""

MMI_MODE_PARAM_TRAINABLE_D2D = """
{
    "fileID":"MB-MMI-Mode",
    "version":1,
    "revision":1,
    "comment":"",
    "matching":{
        "layerType":"All",
        "searchArea":96,
        "matchingArea":"Original",
        "matchingMethod":"Grad-DL",
        "erosionMitigation":"Off",
        "alignmentMode":"Auto",
        "reductionRatio":"1/2"
    },
    "inspection":{
        "detection":{
            "model":"test_td2d_4",
            "threshold":3.5,
            "toleranceDistance":1,
            "positiveGain":100,
            "negativeGain":100
        },
        "defectGroup":{
            "grouping":false,
            "distance":10
        },
        "defectFilters":[{
            "abnormality":5.0,
            "width":{"min":0.0,"max":12000.0},
            "height":{"min":0.0,"max":12000.0},
            "grayscale":{"min":0,"max":255},
            "grayscaleDiff":{"min":-255,"max":255},
            "layer":[1]
        },{
            "abnormality":4.5,
            "width":{"min":0.0,"max":12000.0},
            "height":{"min":0.0,"max":12000.0},
            "grayscale":{"min":0,"max":255},
            "grayscaleDiff":{"min":-255,"max":255},
            "layer":[1]
        },{
            "abnormality":4.0,
            "width":{"min":0.0,"max":12000.0},
            "height":{"min":0.0,"max":12000.0},
            "grayscale":{"min":0,"max":255},
            "grayscaleDiff":{"min":-255,"max":255},
            "layer":[1]
        },{
            "abnormality":0.0,
            "width":{"min":40.0,"max":12000.0},
            "height":{"min":40.0,"max":12000.0},
            "grayscale":{"min":0,"max":255},
            "grayscaleDiff":{"min":-255,"max":255},
            "layer":[1]
        },{
            "abnormality":0.0,
            "width":{"min":0.0,"max":12000.0},
            "height":{"min":0.0,"max":12000.0},
            "grayscale":{"min":100,"max":130},
            "grayscaleDiff":{"min":-255,"max":255},
            "layer":[1]
        },{
            "abnormality":0.0,
            "width":{"min":0.0,"max":12000.0},
            "height":{"min":0.0,"max":12000.0},
            "grayscale":{"min":0,"max":255},
            "grayscaleDiff":{"min":60,"max":100},
            "layer":[1]
        },{
            "abnormality":0.0,
            "width":{"min":0.0,"max":12000.0},
            "height":{"min":0.0,"max":12000.0},
            "grayscale":{"min":0,"max":255},
            "grayscaleDiff":{"min":-255,"max":40},
            "layer":[1]
        },{
            "abnormality":0.0,
            "width":{"min":0.0,"max":12000.0},
            "height":{"min":0.0,"max":12000.0},
            "grayscale":{"min":0,"max":255},
            "grayscaleDiff":{"min":-255,"max":255},
            "layer":[1]
        }],
        "clipping":{"fov":1.024},
        "segSensitivity":[0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,10.0]
    },
    "correction":{
        "correctionMagX":1.0,
        "correctionMagY":1.0,
        "correctionRotation":0.0
    }
}
"""

MMI_PARAM_ERROR = """{"fileID":"MB-MMI-ERROR"}"""


@pytest.fixture
def runner():
    return CliRunner()


def test_validate_all_matching(tmp_path, runner):
    result_path = ResultPath(tmp_path)
    recipe_path = result_path.recipe()
    os.makedirs(recipe_path.mode(1).parent, exist_ok=True)

    with open(result_path.area_list(), "w") as f:
        f.write(AREA_LIST)

    with open(recipe_path.common(), "w") as f:
        f.write(MMI_COMMON_PARAM_MATCHING)

    with open(recipe_path.mode(1), "w") as f:
        f.write(MMI_MODE_PARAM_MATCHING)

    result = runner.invoke(recipe_cli, ["validate-all", result_path.__fspath__()])

    assert result.output == ""
    assert result.exit_code == 0


def test_validate_all_trainable_d2d(tmp_path, runner):
    result_path = ResultPath(tmp_path)
    recipe_path = result_path.recipe()
    os.makedirs(recipe_path.mode(1).parent, exist_ok=True)

    with open(result_path.area_list(), "w") as f:
        f.write(AREA_LIST)

    with open(recipe_path.common(), "w") as f:
        f.write(MMI_COMMON_PARAM_TRAINABLE_D2D)

    with open(recipe_path.mode(1), "w") as f:
        f.write(MMI_MODE_PARAM_TRAINABLE_D2D)

    result = runner.invoke(recipe_cli, ["validate-all", result_path.__fspath__()])

    assert result.output == ""
    assert result.exit_code == 0


def test_validate_all_common_error(tmp_path, runner):
    result_path = ResultPath(tmp_path)
    recipe_path = result_path.recipe()
    os.makedirs(recipe_path.mode(1).parent, exist_ok=True)

    with open(result_path.area_list(), "w") as f:
        f.write(AREA_LIST)

    with open(recipe_path.common(), "w") as f:
        f.write(MMI_PARAM_ERROR)

    with open(recipe_path.mode(1), "w") as f:
        f.write(MMI_MODE_PARAM_MATCHING)

    result = runner.invoke(recipe_cli, ["validate-all", result_path.__fspath__()])

    assert result.exit_code == EXIT_CODE_VALIDATION_ERROR_COMMON


def test_validate_all_mode_error(tmp_path, runner):
    result_path = ResultPath(tmp_path)
    recipe_path = result_path.recipe()
    os.makedirs(recipe_path.mode(1).parent, exist_ok=True)

    with open(result_path.area_list(), "w") as f:
        f.write(AREA_LIST)

    with open(recipe_path.common(), "w") as f:
        f.write(MMI_COMMON_PARAM_MATCHING)

    with open(recipe_path.mode(1), "w") as f:
        f.write(MMI_PARAM_ERROR)

    result = runner.invoke(recipe_cli, ["validate-all", result_path.__fspath__()])

    assert result.exit_code == EXIT_CODE_VALIDATION_ERROR_MODE


def test_validate_matching(tmp_path, runner):
    result_path = ResultPath(tmp_path)
    recipe_path = result_path.recipe()
    os.makedirs(recipe_path.mode(1).parent, exist_ok=True)

    with open(recipe_path.common(), "w") as f:
        f.write(MMI_COMMON_PARAM_MATCHING)

    with open(recipe_path.mode(1), "w") as f:
        f.write(MMI_MODE_PARAM_MATCHING)

    result = runner.invoke(
        recipe_cli,
        [
            "validate",
            recipe_path.common().__fspath__(),
            recipe_path.mode(1).__fspath__(),
        ],
    )

    assert result.output == ""
    assert result.exit_code == 0


def test_validate_trainable_d2d(tmp_path, runner):
    result_path = ResultPath(tmp_path)
    recipe_path = result_path.recipe()
    os.makedirs(recipe_path.mode(1).parent, exist_ok=True)

    with open(recipe_path.common(), "w") as f:
        f.write(MMI_COMMON_PARAM_TRAINABLE_D2D)

    with open(recipe_path.mode(1), "w") as f:
        f.write(MMI_MODE_PARAM_TRAINABLE_D2D)

    result = runner.invoke(
        recipe_cli,
        [
            "validate",
            recipe_path.common().__fspath__(),
            recipe_path.mode(1).__fspath__(),
        ],
    )

    assert result.output == ""
    assert result.exit_code == 0


def test_validate_common_error(tmp_path, runner):
    result_path = ResultPath(tmp_path)
    recipe_path = result_path.recipe()
    os.makedirs(recipe_path.mode(1).parent, exist_ok=True)

    with open(recipe_path.common(), "w") as f:
        f.write(MMI_PARAM_ERROR)

    with open(recipe_path.mode(1), "w") as f:
        f.write(MMI_MODE_PARAM_MATCHING)

    result = runner.invoke(
        recipe_cli,
        [
            "validate",
            recipe_path.common().__fspath__(),
            recipe_path.mode(1).__fspath__(),
        ],
    )

    assert result.exit_code == EXIT_CODE_VALIDATION_ERROR_COMMON


def test_validate_mode_error(tmp_path, runner):
    result_path = ResultPath(tmp_path)
    recipe_path = result_path.recipe()
    os.makedirs(recipe_path.mode(1).parent, exist_ok=True)

    with open(recipe_path.common(), "w") as f:
        f.write(MMI_COMMON_PARAM_MATCHING)

    with open(recipe_path.mode(1), "w") as f:
        f.write(MMI_PARAM_ERROR)

    result = runner.invoke(
        recipe_cli,
        [
            "validate",
            recipe_path.common().__fspath__(),
            recipe_path.mode(1).__fspath__(),
        ],
    )

    assert result.exit_code == EXIT_CODE_VALIDATION_ERROR_MODE
