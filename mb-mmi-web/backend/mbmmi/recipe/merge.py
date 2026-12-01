import os
from contextlib import suppress
from enum import IntEnum
from typing import Any, Callable

import anyio
import orjson
from pydantic import ValidationError
from pydantic_core import InitErrorDetails
from webapp.logging import logger

from mbmmi.env import Settings
from mbmmi.model.list import ModelListsContext
from mbmmi.recipe.adc import ensure_adc_compatibility
from mbmmi.recipe.common import Common
from mbmmi.recipe.design import design_imported_context
from mbmmi.recipe.mode import Mode
from mbmmi.result.path import ResultPath
from mbmmi.util.async_shutils import copy_file


class MergeStatus(IntEnum):
    SUCCESS = 0
    PARSE_MERGING_RECIPE_ERROR = 1
    READING_COMMON_ERROR = 2
    VALIDATION_COMMON_ERROR = 3
    PARSE_AREA_ERROR = 4
    READING_MODE_ERROR = 5
    VELIDATION_MODE_ERROR = 6


_MESSAGE_DICT = {
    MergeStatus.SUCCESS: "",
    MergeStatus.PARSE_MERGING_RECIPE_ERROR: "Failed to parse merging recipe",
    MergeStatus.READING_COMMON_ERROR: "Failed to read common params",
    MergeStatus.VALIDATION_COMMON_ERROR: "Validation failed for common params",
    MergeStatus.PARSE_AREA_ERROR: "Failed to parse the areas to update",
    MergeStatus.READING_MODE_ERROR: "Failed to read mode param",
    MergeStatus.VELIDATION_MODE_ERROR: "Validation failed for mode params",
}


class RecipeMergeError(Exception):
    def __init__(self, error_status: MergeStatus, area_no: int = 0):
        """初期化

        Args:
            error_status (MergeStatus): エラーステータスコード
            area_no (int): エリアNo.(modeのマージでエラーが発生した場合設定する)
        """
        message = _MESSAGE_DICT[error_status] + (
            f" (area_no={area_no})" if area_no != 0 else ""
        )
        super().__init__(message)
        self.message = message


async def read_json_file(path: str | os.PathLike) -> Any:
    """json 読み込み

    Args:
        path (str|os.PathLike): jsonファイルパス

    Returns:
        Any: jsonファイルの内容
    """
    try:
        json_obj = orjson.loads(await anyio.Path(path).read_bytes())
    except FileNotFoundError:
        logger.exception(f"File not found: {path}")
        raise
    except orjson.JSONDecodeError:
        logger.exception(f"Failed to decode JSON: {path}")
        raise
    return json_obj


async def read_area_nums(result: ResultPath) -> list[int]:
    """resultのareaNoを取得

    Args:
        result (ResultPath): resultパス

    Returns:
        list[int]: areaNoのリスト
    """

    return [
        area["areaNo"]
        for area in await read_json_file(result.area_list())
        if "areaNo" in area
    ]


def deep_merge_dicts(src: dict, update: dict):
    """srcのdictの内容をupdateの内容で更新する

    Args:
        src (dict): ベースとする辞書
        update (dict): 更新内容
    """
    for k, v in update.items():
        if k in src and isinstance(src[k], dict):
            # srcにキーが存在し、値がdictである場合には再帰
            deep_merge_dicts(src[k], v)
        else:
            # それ以外の場合には普通に上書き
            src[k] = v


async def merge(
    src: str,
    dest: str,
    settings: Settings,
    update_str: str,
    model_lists: ModelListsContext,
    *,
    is_design_imported: Callable[[str], bool] = lambda _: True,
) -> MergeStatus:
    """srcで指定されたResultのレシピをupdate_strの内容で更新しdestに配置する

    Args:
        src (str): 元にするresult_name
        dest (str): マージ先result_name
        setting (Setting): APP設定
        update_str (str): 更新レシピ
        model_lists (ModelListsContext): modelリスト

    Returns:
        MergeStatus: 0ならば成功
    """
    src_result = ResultPath(settings.result_path(src))
    src_recipe = src_result.recipe()

    # 空文字列やキー不足に対処
    update_recipe: dict
    if update_str == "":
        update_recipe = {}
    else:
        try:
            update_recipe = orjson.loads(update_str)
        except orjson.JSONDecodeError as e:
            raise RecipeMergeError(MergeStatus.PARSE_MERGING_RECIPE_ERROR) from e
    if "common" not in update_recipe:
        update_recipe["common"] = {}
    if "modes" not in update_recipe:
        update_recipe["modes"] = {}

    ### mmi_common_param
    # オリジナルのcommonをdictとして読み込む
    common: dict
    try:
        common = await read_json_file(src_recipe.common())
    except Exception as e:
        raise RecipeMergeError(MergeStatus.READING_COMMON_ERROR) from e

    # 更新する
    deep_merge_dicts(common, update_recipe["common"])

    # バリデーション & json文字列化
    common_model: Common

    # upload.jsonからサーバ一覧を取得してバリデーションContextに指定
    upload: dict = []
    try:
        upload = await read_json_file(settings.config_path().upload())
    except Exception as e:
        # upload.json取得失敗
        # (定義なしでもUpload自体使用していない場合もあるので終了にはしない)
        logger.warning(e)

    validate_context = {
        "upload_servers": [
            server.get("name", "") for server in upload.get("servers", [])
        ],
    }

    with design_imported_context(is_design_imported):
        # ValidationErrorはそのままraise
        common_model = Common.model_validate(common, context=validate_context)

    merged_common_str = common_model.model_dump_json(by_alias=True)

    # 出力
    dest_result = ResultPath(settings.result_path(dest))
    os.makedirs(dest_result.recipe(), exist_ok=True)
    await anyio.Path(dest_result.recipe().common()).write_bytes(
        merged_common_str.encode()
    )

    ### mmi_mode_param
    # 更新すべきエリアをまとめる
    update_areas: dict[int, dict] = {}
    try:
        for a in update_recipe["modes"]:
            update_areas[a["no"]] = a["mode"]
    except Exception as e:
        raise RecipeMergeError(MergeStatus.PARSE_AREA_ERROR) from e

    # 存在しているエリアをarea_list.jsonから読み込む
    area_nos = await read_area_nums(src_result)

    # 存在しているエリアそれぞれについて、
    for area_no in area_nos:
        # mmi_mode_paramをdictとして読み込む
        mode_param: dict
        try:
            mode_param = await read_json_file(src_recipe.mode(area_no))
            ensure_adc_compatibility(mode_param)
        except Exception as e:
            raise RecipeMergeError(MergeStatus.READING_MODE_ERROR, area_no) from e

        # 更新する内容があるなら更新する
        if area_no in update_areas.keys():
            deep_merge_dicts(mode_param, update_areas[area_no])
            area_index = list(update_areas.keys()).index(area_no)
        else:
            area_index = "unknown"

        # バリデーション & json文字列化
        mode: Mode
        try:
            mode = Mode.model_validate(
                mode_param, context={"common": common_model, "model_lists": model_lists}
            )
        except ValidationError as e:
            logger.exception(f"Validation failed for mode params(area={area_no})")
            # ValidationErrorのlocにarea_indexを追加してraise
            new_errors = []
            for err in e.errors():
                new_loc = ("body", "modes", area_index, "mode", *tuple(err["loc"]))
                new_errors.append(
                    InitErrorDetails(
                        type=err["type"],
                        loc=new_loc,
                        msg=err["msg"],
                        input=err.get("input", None),
                        ctx=err.get("ctx", None),
                    )
                )
            raise ValidationError.from_exception_data(
                title="Mode", line_errors=new_errors, input_type="python"
            ) from e

        merged_mode_str = mode.model_dump_json(by_alias=True)

        # エリアのディレクトリ(MMIP0000)に書き込む
        await anyio.Path(dest_result.recipe().mode(area_no)).write_bytes(
            merged_mode_str.encode()
        )

    # mmi_defect_class_lut.csv をコピーする
    with suppress(FileNotFoundError):
        await copy_file(
            src_recipe.defect_class_lookup(),
            dest_result.recipe().defect_class_lookup(),
        )

    return MergeStatus.SUCCESS
