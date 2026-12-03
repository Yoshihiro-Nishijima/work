from __future__ import annotations

import re
from os import PathLike
from pathlib import Path
from typing import Annotated, Any

from pydantic import PlainValidator
from pydantic.dataclasses import dataclass

from aiapp.mb_lib._preprocessing._ail.d2db import (  # type: ignore 外部ライブラリのため
    CorrectionCoefficient,
)
from aiapp.path import AiAppPath
from aiapp.preprocessing.common import FovSummary, get_tool_name
from aiapp.preprocessing.result import D2DBRun1stResult
from mbmmi.env import get_settings
from mbmmi.recipe.path import RecipePath
from mbmmi.training.parameter.user import UserParameter
from mbmmi.util import async_shutils


def _int_validator(name: str, value: Any) -> None:
    """int型の値を検証する

    Args:
        name: 検証対象のフィールド名
        value: 検証する値

    Raises:
        TypeError: 値がint型でない場合
    """
    if isinstance(value, int):
        return
    msg = f"Expected {name}, int:{type(value)}"
    raise TypeError(msg)


def _float_validator(name: str, value: Any) -> None:
    """float型の値を検証する

    Args:
        name: 検証対象のフィールド名
        value: 検証する値

    Raises:
        TypeError: 値がfloat型でない場合
    """
    if isinstance(value, float):
        return
    msg = f"Expected {name}, float:{type(value)}"
    raise TypeError(msg)


def _correction_coefficient_validator(
    value: CorrectionCoefficient,
) -> CorrectionCoefficient:
    """補正係数の各フィールドの型を検証する

    mag_x、mag_y、rotationがfloat型、matching_areaがint型であることを確認する。

    Args:
        value: 検証する補正係数

    Returns:
        検証済みの補正係数

    Raises:
        TypeError: いずれかのフィールドが期待される型でない場合
    """
    _float_validator("mag_x", value.mag_x)
    _float_validator("mag_y", value.mag_y)
    _float_validator("rotation", value.rotation)
    _int_validator("matching_area", value.matching_area)
    return value


@dataclass(frozen=True)
class PreprocessorD2DB1stParameter:
    """前処理(1段階目)パラメータのデータクラス"""

    sem_image_path: str | bytes
    design_path: str | bytes
    matching_result_path: str | bytes
    output_image_path: str | bytes
    fill_image_path: str | bytes
    correction_coefficient: Annotated[
        CorrectionCoefficient, PlainValidator(_correction_coefficient_validator)
    ]


async def compose_1st(
    ai_app_path: AiAppPath, user_parameter: UserParameter, fov_list: list[FovSummary]
) -> list[PreprocessorD2DB1stParameter]:
    """前処理(1段階目)パラメータを組み立てる

    Args:
        ai_app_path: AiAppパス管理
        user_parameter: ユーザパラメータ
        fov_list: fov情報

    Returns:
        前処理パラメータのリスト
    """
    settings = get_settings()
    result_path = settings.result_path(user_parameter.result_name)
    tool_name = await get_tool_name(result_path.record())
    tool_path = settings.tool_data_path(tool_name)
    return [
        PreprocessorD2DB1stParameter(
            sem_image_path=str(tool_path.sem(fov.mfov_no, fov.sfov_no)),
            design_path=str(result_path.design(fov.poly_no)),
            matching_result_path=str(
                result_path.matching_result(fov.mfov_no, fov.sfov_no)
            ),
            output_image_path=str(
                ai_app_path.output_image_path(tool_name, fov.mfov_no, fov.sfov_no)
            ),
            fill_image_path=str(
                ai_app_path.fill_image_path(tool_name, fov.mfov_no, fov.sfov_no)
            ),
            correction_coefficient=await get_correction_coefficient(
                result_path.recipe(), fov.area_no
            ),
        )
        for fov in fov_list
    ]


@dataclass(frozen=True)
class PreprocessorD2DB2ndParameter:
    """前処理(2段階目)パラメータのデータクラス"""

    sem_image_path: str | bytes
    design_path: str | bytes
    matching_result_path: str | bytes
    division_image_prefix: str | bytes


def compose_2nd(
    result_list: list[D2DBRun1stResult],
) -> list[PreprocessorD2DB2ndParameter]:
    """前処理(2段階目)パラメータを組み立てる

    Args:
        result_list: 1回目学習結果

    Returns:
        前処理パラメータのリスト
    """
    return [
        PreprocessorD2DB2ndParameter(
            sem_image_path=result.sem_image_path,
            design_path=str(result.result.design_path),
            matching_result_path=str(result.result.matching_result_path),
            division_image_prefix=str(result.result.output_image_path),
        )
        for result in result_list
    ]


async def get_correction_coefficient(
    recipe_path: str | bytes | PathLike[str] | PathLike[bytes], area_no: int
) -> CorrectionCoefficient:
    """補正係数とマッチングパラメータを取得する

    Args:
        recipe_path: Recipeディレクトリパス
        area_no: エリアNo.

    Returns:
        補正係数とマッチングパラメータ
    """
    mode_path = Path(RecipePath(recipe_path).mode(area_no))
    data = await async_shutils.read_json(mode_path)
    matching_area = (
        -1
        if data["matching"]["matchingArea"] == "Original"
        else int(data["matching"]["matchingArea"])
    )
    return CorrectionCoefficient(
        mag_x=data["correction"]["correctionMagX"],
        mag_y=data["correction"]["correctionMagY"],
        rotation=data["correction"]["correctionRotation"],
        matching_area=matching_area,
    )


# TODO 以下、顧客回答待ち
async def _write_initial_parameter(
    path: str, user_parameter: UserParameter, enable_mask: str
) -> None:
    """前処理クラスの初期化パラメータをファイルに出力する(1段階学習)

    Args:
        path: 前処理パラメータファイルのパス
        user_parameter: ユーザパラメータ
        enable_mask: EnableMask
    """
    # TODO ABCC の出力内容は問い合わせ中
    content = f"""Shade_Flag={int(user_parameter.shading_correction)},{user_parameter.shading_level}
Gauss_Fillter={int(user_parameter.gauss_filter)},{user_parameter.gauss_filter_level}
EnableMask={int(enable_mask) if enable_mask else 0}
Dyadic={int(user_parameter.dyadic)}
CtrContrast=0,0,0
ImgDivide=0
ABCC=
"""
    await async_shutils.write(Path(path), content)


async def write_parameter_file(
    path: str, user_parameter: UserParameter, enable_mask: str
) -> None:
    """前処理パラメータをファイルに出力する(1段階学習)

    Args:
        path: 前処理パラメータファイルのパス
        user_parameter: ユーザパラメータ
        enable_mask: EnableMask
    """
    await _write_initial_parameter(path, user_parameter, enable_mask)


async def get_enable_mask(file_path: str) -> int:
    """EnableMaskを取得する

    Args:
        file_path: システム設定ファイルパス

    Returns:
        enable_mask
    """
    lines = await async_shutils.readlines(Path(file_path))
    line = next(
        (
            line[len("EnableMask=") :].replace("\n", "")
            for line in lines
            if line.startswith("EnableMask=")
        ),
        None,
    )
    if line and re.fullmatch(r"-?\d+", line):
        return int(line)
    return 0
