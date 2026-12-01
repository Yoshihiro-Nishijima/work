import os
import sys
from typing import Any

import orjson
from pydantic import ValidationError

from mbmmi.env import Settings
from mbmmi.recipe.adc import ensure_adc_compatibility
from mbmmi.recipe.common import Common
from mbmmi.recipe.mode import Mode
from mbmmi.result.path import ResultPath


def read_json_file(path: str | os.PathLike) -> Any:
    try:
        with open(path) as f:
            str = f.read()
            json_obj = orjson.loads(str)
    except FileNotFoundError as e:
        print(f"File not found: {path}: {e}")
        raise
    except orjson.JSONDecodeError as e:
        print(f"Failed to decode JSON: {e}")
        raise
    return json_obj


def list_area_nums(area_list: list) -> list[int]:
    areas: list[int] = []
    for area in area_list:
        try:
            areas.append(area["areaNo"])
        except Exception as _:
            pass

    return areas


def read_area_nums(result: ResultPath) -> list[int]:
    area_list: list = read_json_file(result.area_list())
    return list_area_nums(area_list)


def deep_merge_dicts(src: dict, update: dict):
    """srcのdictの内容をupdateの内容で更新する"""
    for k, v in update.items():
        if k in src and isinstance(src[k], dict):
            # srcにキーが存在し、値がdictである場合には再帰
            deep_merge_dicts(src[k], v)
        else:
            # それ以外の場合には普通に上書き
            src[k] = v


def merge(src: str, dest: str, settings: Settings) -> None:
    """srcで指定されたResultのレシピを標準出力の内容で更新しdestに配置する"""
    src_result = ResultPath(settings.result_path(src))
    src_recipe = src_result.recipe()

    # 更新する部分を標準入力から読み込む
    update_str = sys.stdin.read()

    # 空文字列やキー不足に対処
    update_recipe: dict
    if update_str == "":
        update_recipe = {}
    else:
        try:
            update_recipe = orjson.loads(update_str)
        except orjson.JSONDecodeError as e:
            print(f"Failed to parse STDIN recipe!: {e}")
            return
    if "common" not in update_recipe:
        update_recipe["common"] = {}
    if "modes" not in update_recipe:
        update_recipe["modes"] = {}

    ### mmi_common_param
    # オリジナルのcommonをdictとして読み込む
    common: dict
    try:
        common = read_json_file(src_recipe.common())
    except Exception as e:
        print(f"While reading common: {e}")
        return

    # 更新する
    deep_merge_dicts(common, update_recipe["common"])

    # バリデーション & json文字列化
    common_model: Common
    try:
        common_model = Common.model_validate(common)
    except ValidationError as e:
        print(f"Validation failed for common params:\n{e}")
        return
    merged_common_str = common_model.model_dump_json(by_alias=True)

    # 出力
    dest_result = ResultPath(settings.result_path(dest))
    os.makedirs(dest_result.recipe(), exist_ok=True)
    with open(dest_result.recipe().common(), "w") as f:
        f.write(merged_common_str)

    ### mmi_mode_param
    # 更新すべきエリアをまとめる
    update_areas: dict[int, dict] = {}
    try:
        for a in update_recipe["modes"]:
            update_areas[a["no"]] = a["mode"]
    except Exception as _:
        print("Failed to parse the areas to update")
        return

    # 存在しているエリアをarea_list.jsonから読み込む
    area_nos = read_area_nums(src_result)

    # 存在しているエリアそれぞれについて、
    for area_no in area_nos:
        # mmi_mode_paramをdictとして読み込む
        mode_param: dict
        try:
            mode_param = read_json_file(src_recipe.mode(area_no))
            ensure_adc_compatibility(mode_param)
        except Exception as e:
            print(f"While reading mode param(area={area_no}): {e}")
            return

        # 更新する内容があるなら更新する
        if area_no in update_areas.keys():
            deep_merge_dicts(mode_param, update_areas[area_no])

        # バリデーション & json文字列化
        mode: Mode
        try:
            mode = Mode.model_validate(mode_param, context={"common": common_model})
        except ValidationError as e:
            print(f"Validation failed for mode params:\n{e}")
            return
        merged_mode_str = mode.model_dump_json(by_alias=True)

        # エリアのディレクトリ(MMIP0000)を作って書き込む
        os.makedirs(dest_result.recipe().mode(area_no).parent, exist_ok=True)
        with open(dest_result.recipe().mode(area_no), "w") as f:
            f.write(merged_mode_str)
