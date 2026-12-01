import json
import os
from logging import ERROR
from pathlib import Path
from unittest.mock import Mock

import anyio
import pytest
from mbmmi.env import Settings
from mbmmi.model.list import ModelList, ModelListsContext
from mbmmi.recipe.common import Common, JobType
from mbmmi.recipe.merge import (
    MergeStatus,
    RecipeMergeError,
    deep_merge_dicts,
    merge,
    read_area_nums,
    read_json_file,
)
from mbmmi.recipe.mode import Mode
from mbmmi.result.path import ResultPath
from mbmmi.result.re_execute import make_mode_dirs
from orjson import JSONDecodeError
from pydantic import ValidationError
from pydantic_core import InitErrorDetails


def _create_model_lists_context(adc_models=None, d2d_models=None, d2db_models=None):
    """Helper to create ModelListsContext for testing."""
    # Create mock ModelList objects
    adc_mock = Mock(spec=ModelList)
    d2d_mock = Mock(spec=ModelList)
    d2db_mock = Mock(spec=ModelList)

    # Configure search/to_list behavior
    adc_mock.search.return_value = adc_models or []
    d2d_mock.search.return_value = d2d_models or []
    d2db_mock.search.return_value = d2db_models or []

    return ModelListsContext(d2db=d2db_mock, d2d=d2d_mock, adc=adc_mock)


@pytest.mark.anyio
async def test_read_json_file(tmp_path):
    """read_json_file 成功"""
    path = tmp_path / "test.json"
    path.write_text('{"item": "value"}')
    data = await read_json_file(path)
    assert data == {"item": "value"}


@pytest.mark.anyio
async def test_read_json_file_no_file(tmp_path, caplog):
    """read_json_file ファイルなし"""
    path = tmp_path / "test.json"

    with pytest.raises(FileNotFoundError):
        await read_json_file(path)
    assert caplog.records[0].message == f"File not found: {path}"
    assert caplog.records[0].levelno == ERROR


@pytest.mark.anyio
async def test_read_json_file_invalid_file(tmp_path, caplog):
    """read_json_file 不正フォーマット"""
    path = tmp_path / "test.json"
    path.write_text('"item": "value"}')

    with pytest.raises(JSONDecodeError):
        await read_json_file(path)
    assert caplog.records[0].message == f"Failed to decode JSON: {path}"
    assert caplog.records[0].levelno == ERROR


@pytest.mark.anyio
async def test_read_area_nums(tmp_path):
    """read_area_nums 成功"""
    result_dir = tmp_path / "Result" / "test"
    result_path = ResultPath(result_dir)
    os.makedirs(result_dir, exist_ok=True)
    Path(result_path.area_list()).write_text(
        '[{"areaNo": 1}, {"areaNo": 2}, {"areaNo": 5}, {"areaNo": 9}]'
    )
    areas = await read_area_nums(result_path)
    assert areas == [1, 2, 5, 9]


@pytest.mark.anyio
async def test_read_area_nums_invalid_format(tmp_path):
    """read_area_nums 不正フォーマット"""
    result_dir = tmp_path / "Result" / "test"
    result_path = ResultPath(result_dir)
    os.makedirs(result_dir, exist_ok=True)
    Path(result_path.area_list()).write_text(
        '[{"areaNo": 1}, {"No": 2}, {"areaNo": 5}, {"areaNo": 9}]'
    )
    areas = await read_area_nums(result_path)
    assert areas == [1, 5, 9]


def test_deep_merge_dicts():
    """deep_merge_dicts 成功"""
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


def my_default_common() -> dict:
    return {
        "jobType": JobType.TRAINABLE_D2DB,
        "design": {
            "designType": "Imported",
            "designData": "Alabama",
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
        "upload": [],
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


updater = json.dumps(
    {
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
            },
        },
        "modes": [
            {
                "no": 1,
                "mode": {
                    "comment": "new_comment",
                },
            }
        ],
    }
)

model_lists = _create_model_lists_context(d2db_models=["td2d_model"])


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
            mode = Mode.model_validate(
                my_default_mode(),
                context={"common": common, "model_lists": model_lists},
            )
            json = mode.model_dump_json(by_alias=True)
            f.write(json)

    with open(result_path.area_list(), "w") as f:
        f.write(r'[{"areaNo":1},{"areaNo":2},{"areaNo":3}]')


@pytest.mark.anyio
async def test_merge(tmp_path):
    """merge 成功"""
    original_result_name = "20240101_123000_20240101_122500_result"
    merged_result_name = "merged"

    settings = Settings(data_dir=tmp_path)
    original_result_dir = settings.result_path(original_result_name)
    create_recipe(original_result_dir)
    merged_result_dir = settings.result_path(merged_result_name)
    await make_mode_dirs(original_result_dir, merged_result_dir)

    status = await merge(
        original_result_name, merged_result_name, settings, updater, model_lists
    )

    assert status == MergeStatus.SUCCESS

    # 変更箇所以外はそのままであること 変更が反映されていること (common)
    recipe_dir = merged_result_dir.recipe()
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

    # 変更が反映されていること(mode)
    with open(recipe_dir.mode(1)) as f:
        merged_area = Mode.model_validate_json(
            f.read(), context={"common": merged_common, "model_lists": model_lists}
        )
        new_mode = my_default_mode()
        new_mode["comment"] = "new_comment"
        assert merged_area.model_dump(by_alias=True) == Mode.model_validate(
            new_mode, context={"common": merged_common, "model_lists": model_lists}
        ).model_dump(by_alias=True)

    # 変更箇所以外はそのままであること(mode)
    for area_no in range(2, 4):
        with open(recipe_dir.mode(area_no)) as f:
            merged_area = Mode.model_validate_json(
                f.read(), context={"common": merged_common, "model_lists": model_lists}
            )
            assert merged_area.model_dump(by_alias=True) == Mode.model_validate(
                my_default_mode(),
                context={"common": merged_common, "model_lists": model_lists},
            ).model_dump(by_alias=True)


@pytest.mark.anyio
async def test_merge_with_defect_class_lookup(tmp_path):
    """merge defect_class_lookup CSVファイルが存在する場合"""
    original_result_name = "20240101_123000_20240101_122500_result"
    merged_result_name = "merged"

    settings = Settings(data_dir=tmp_path)
    original_result_dir = settings.result_path(original_result_name)
    create_recipe(original_result_dir)

    # defect_class_lookup CSVファイルを作成
    csv_content = "class_id,class_name\n1,defect1\n2,defect2\n"
    csv_path = anyio.Path(original_result_dir.recipe().defect_class_lookup())
    await csv_path.write_text(csv_content)

    merged_result_dir = settings.result_path(merged_result_name)
    await make_mode_dirs(original_result_dir, merged_result_dir)

    status = await merge(
        original_result_name, merged_result_name, settings, updater, model_lists
    )

    assert status == MergeStatus.SUCCESS

    # defect_class_lookup CSVファイルがコピーされたことを確認
    merged_csv_path = anyio.Path(merged_result_dir.recipe().defect_class_lookup())
    assert await merged_csv_path.exists()
    assert await merged_csv_path.read_text() == csv_content


@pytest.mark.anyio
async def test_merge_without_defect_class_lookup(tmp_path):
    """merge defect_class_lookup CSVファイルが存在しない場合"""
    original_result_name = "20240101_123000_20240101_122500_result"
    merged_result_name = "merged"

    settings = Settings(data_dir=tmp_path)
    original_result_dir = settings.result_path(original_result_name)
    create_recipe(original_result_dir)

    # defect_class_lookup CSVファイルは作成しない

    merged_result_dir = settings.result_path(merged_result_name)
    await make_mode_dirs(original_result_dir, merged_result_dir)

    status = await merge(
        original_result_name, merged_result_name, settings, updater, model_lists
    )

    # FileNotFoundErrorがsuppressされて成功すること
    assert status == MergeStatus.SUCCESS

    # defect_class_lookup CSVファイルがコピーされていないことを確認
    merged_csv_path = anyio.Path(merged_result_dir.recipe().defect_class_lookup())
    assert not await merged_csv_path.exists()


@pytest.mark.anyio
async def test_merge_parse_merging_recipe_error(tmp_path):
    """merge マージするレシピが不正"""
    original_result_name = "20240101_123000_20240101_122500_result"
    merged_result_name = "merged"

    settings = Settings(data_dir=tmp_path)
    original_result_dir = settings.result_path(original_result_name)
    create_recipe(original_result_dir)
    merged_result_dir = settings.result_path(merged_result_name)
    await make_mode_dirs(original_result_dir, merged_result_dir)
    invalid_update = '"common":0}'

    with pytest.raises(RecipeMergeError) as e:
        await merge(
            original_result_name,
            merged_result_name,
            settings,
            invalid_update,
            model_lists,
        )
    assert e.value.message == "Failed to parse merging recipe"


@pytest.mark.anyio
async def test_merge_reading_common_error(tmp_path):
    """merge 元のmmi_common_param.json 読み込み失敗"""
    original_result_name = "20240101_123000_20240101_122500_result"
    merged_result_name = "merged"

    settings = Settings(data_dir=tmp_path)
    original_result_dir = settings.result_path(original_result_name)
    create_recipe(original_result_dir)
    Path(original_result_dir.recipe().common()).write_text('{"aaa":}')
    merged_result_dir = settings.result_path(merged_result_name)
    await make_mode_dirs(original_result_dir, merged_result_dir)

    with pytest.raises(RecipeMergeError) as e:
        await merge(
            original_result_name, merged_result_name, settings, updater, model_lists
        )
    assert e.value.message == "Failed to read common params"


@pytest.mark.anyio
async def test_merge_validation_common_error(tmp_path, monkeypatch):
    """merge マージ後のmmi_common_param.json が不正"""
    original_result_name = "20240101_123000_20240101_122500_result"
    merged_result_name = "merged"

    settings = Settings(data_dir=tmp_path)
    original_result_dir = settings.result_path(original_result_name)
    create_recipe(original_result_dir)
    merged_result_dir = settings.result_path(merged_result_name)
    await make_mode_dirs(original_result_dir, merged_result_dir)

    def validate_mock(obj, *, strict=None, from_attributes=None, context=None):
        raise ValidationError.from_exception_data("error", [])

    monkeypatch.setattr("mbmmi.recipe.common.Common.model_validate", validate_mock)

    with pytest.raises(ValidationError):
        await merge(
            original_result_name, merged_result_name, settings, updater, model_lists
        )


@pytest.mark.anyio
async def test_merge_parse_area_error(tmp_path):
    """merge マージするレシピのmodes が不正"""
    original_result_name = "20240101_123000_20240101_122500_result"
    merged_result_name = "merged"

    settings = Settings(data_dir=tmp_path)
    original_result_dir = settings.result_path(original_result_name)
    create_recipe(original_result_dir)
    merged_result_dir = settings.result_path(merged_result_name)
    await make_mode_dirs(original_result_dir, merged_result_dir)

    invalid_updater = json.dumps(
        {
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
            },
            "modes": [
                {
                    "no": 1,
                    "mod": {
                        "comment": "new_comment",
                    },
                }
            ],
        }
    )

    with pytest.raises(RecipeMergeError) as e:
        await merge(
            original_result_name,
            merged_result_name,
            settings,
            invalid_updater,
            model_lists,
        )
    assert e.value.message == "Failed to parse the areas to update"


@pytest.mark.anyio
async def test_merge_reading_mode_error(tmp_path):
    """merge 元のmmi_mode_param.json 読み込み失敗"""
    original_result_name = "20240101_123000_20240101_122500_result"
    merged_result_name = "merged"

    settings = Settings(data_dir=tmp_path)
    original_result_dir = settings.result_path(original_result_name)
    create_recipe(original_result_dir)
    merged_result_dir = settings.result_path(merged_result_name)
    await make_mode_dirs(original_result_dir, merged_result_dir)
    os.unlink(original_result_dir.recipe().mode(1))

    with pytest.raises(RecipeMergeError) as e:
        await merge(
            original_result_name, merged_result_name, settings, updater, model_lists
        )
    assert e.value.message == "Failed to read mode param (area_no=1)"


@pytest.mark.anyio
async def test_merge_validateion_mode_error(tmp_path, monkeypatch):
    """merge マージ後のmmi_mode_param.json が不正"""
    original_result_name = "20240101_123000_20240101_122500_result"
    merged_result_name = "merged"

    settings = Settings(data_dir=tmp_path)
    original_result_dir = settings.result_path(original_result_name)
    create_recipe(original_result_dir)
    merged_result_dir = settings.result_path(merged_result_name)
    await make_mode_dirs(original_result_dir, merged_result_dir)

    def validate_mock(cls, obj, *, strict=None, from_attributes=None, context=None):
        errors = []
        errors.append(
            InitErrorDetails(
                type="value_error",
                loc=("name",),
                input="abc",
                ctx={"error": "server is not in server_list"},
            )
        )
        raise ValidationError.from_exception_data("test", errors)

    monkeypatch.setattr(
        "mbmmi.recipe.merge.Mode.model_validate", classmethod(validate_mock)
    )

    with pytest.raises(ValidationError) as e:
        await merge(
            original_result_name, merged_result_name, settings, updater, model_lists
        )
    # locにbody,modes,0,modeが追加されていること
    assert e.value.errors()[0]["loc"] == ("body", "modes", 0, "mode", "name")
    assert e.value.errors()[0]["type"] == "value_error"
    assert e.value.errors()[0]["input"] == "abc"
    assert e.value.errors()[0]["ctx"] == {"error": "server is not in server_list"}
