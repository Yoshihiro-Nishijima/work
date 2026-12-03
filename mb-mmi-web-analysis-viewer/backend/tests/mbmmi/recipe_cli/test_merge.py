import io
import json
from pathlib import Path

from mbmmi.env import Settings
from mbmmi.recipe.common import Common, JobType
from mbmmi.recipe.mode import Mode
from mbmmi.recipe_cli.merge import deep_merge_dicts, list_area_nums, merge
from mbmmi.result.path import ResultPath


def test_deep_merge():
    a = {
        "x": 1,
        "y": 2,
        "z": 3,
        "inner": {"ix": 10, "iy": 11, "iz": 12},
        "arr": [20, 21, 22],
    }
    b = {"w": 1, "x": 2, "inner": {"ix": 20}, "arr": [30, 31]}
    deep_merge_dicts(a, b)

    assert a == {
        "w": 1,
        "x": 2,
        "y": 2,
        "z": 3,
        "inner": {"ix": 20, "iy": 11, "iz": 12},
        "arr": [30, 31],
    }


def test_parse_area_nos():
    area_list = [{"areaNo": 1}, {"areaNo": 2}, {"areaNo": 5}, {"areaNo": 9}]
    areas = list_area_nums(area_list)
    assert areas == [1, 2, 5, 9]


def my_default_common() -> dict:
    return {
        "jobType": JobType.TRAINABLE_D2DB,
        "design": {
            "designType": "Imported",
            "designData": "Amy_design",
            "designLayer": [
                {
                    "layerID": 1,
                    "type": "Target",
                    "tone": "Clear",
                    "process": "Normal",
                    "layers": [
                        {
                            "layerNo": 12,
                            "dataType": 0,
                            "filterDilationX": 0,
                            "filterDilationY": 0,
                        }
                    ],
                }
            ],
        },
    }


def my_default_mode() -> dict:
    return {
        "fileID": "MB-MMI-Mode",
        "version": 1,
        "revision": 1,
        "comment": "",
        "matching": {
            "layerType": "All",
            "searchArea": 96,
            "matchingArea": "Original",
            "matchingMethod": "Grad-DL",
            "erosionMitigation": "Off",
            "alignmentMode": "Auto",
            "reductionRatio": "1/1",
        },
        "inspection": {
            "detection": {
                "model": "td2d_model",
                "threshold": 3.0,
                "toleranceDistance": 1,
                "positiveGain": 100,
                "negativeGain": 100,
            },
            "defectGroup": {"grouping": False, "distance": 10},
            "defectFilters": [
                {
                    "abnormality": 0.0,
                    "width": {"min": 0.0, "max": 12000.0},
                    "height": {"min": 0.0, "max": 12000.0},
                    "grayscale": {"min": 0, "max": 255},
                    "grayscaleDiff": {"min": -255, "max": 255},
                    "layer": [],
                }
            ],
            "clipping": {"fov": 1.024},
            "segSensitivity": [],
        },
        "correction": {
            "correctionMagX": 1.0,
            "correctionMagY": 1.0,
            "correctionRotation": 0.0,
        },
    }


def create_recipe(result_path: ResultPath):
    recipe_dir = result_path.recipe()
    Path(recipe_dir).mkdir(parents=True)

    common_path = recipe_dir.common()
    with open(common_path, "w") as f:
        common = Common.model_validate(my_default_common())
        json = common.model_dump_json(by_alias=True)
        f.write(json)

    for area_no in range(1, 4):
        mode_path = recipe_dir.mode(area_no)
        Path(mode_path.parent).mkdir()

        with open(mode_path, "w") as f:
            mode = Mode.model_validate(my_default_mode())
            json = mode.model_dump_json(by_alias=True)
            f.write(json)

    with open(result_path.area_list(), "w") as f:
        f.write(r'[{"areaNo":1},{"areaNo":2},{"areaNo":3}]')


def test_recipe_merge(tmp_path, monkeypatch):
    original_result_name = "20240101_123000_20240101_122500_result"
    merged_result_name = "merged"

    settings = Settings(data_dir=tmp_path)
    original_result_dir = settings.result_path(original_result_name)
    create_recipe(original_result_dir)

    # 更新部分をstdinに注入する
    updater = {
        "common": {
            "design": {
                "designLayer": [
                    {
                        "layerID": 10,
                        "type": "Target",
                        "tone": "Clear",
                        "process": "Normal",
                        "layers": [
                            {
                                "layerNo": 1,
                                "dataType": 1,
                                "filterDilationX": 0,
                                "filterDilationY": 0,
                            }
                        ],
                    }
                ]
            }
        }
    }
    monkeypatch.setattr(
        "sys.stdin",
        io.StringIO(json.dumps(updater)),
    )

    merge(original_result_name, merged_result_name, settings)

    merged_dir = settings.result_path(merged_result_name)
    recipe_dir = merged_dir.recipe()

    with open(recipe_dir.common()) as f:
        merged_common = Common.model_validate_json(f.read())
        expected_common = my_default_common()
        expected_common["design"]["designLayer"][0] = {
            "layerID": 10,
            "type": "Target",
            "tone": "Clear",
            "process": "Normal",
            "layers": [
                {
                    "layerNo": 1,
                    "dataType": 1,
                    "filterDilationX": 0,
                    "filterDilationY": 0,
                }
            ],
        }
        assert merged_common == Common.model_validate(expected_common)

    for area_no in range(1, 4):
        with open(recipe_dir.mode(area_no)) as f:
            file_string = f.read()
            expected_string = Mode.model_validate(my_default_mode()).model_dump_json(
                by_alias=True
            )
            assert file_string == expected_string
