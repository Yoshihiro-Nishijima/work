from pathlib import Path

from pydantic.dataclasses import dataclass

from aiapp.path import AiAppPath
from aiapp.preprocessing.common import FovSummary, get_tool_name
from mbmmi.env import get_settings
from mbmmi.training.parameter.user import UserParameter
from mbmmi.util import async_shutils


@dataclass(frozen=True)
class PreprocessorD2DParameter:
    sem_image_path: str | bytes
    output_image_path: str | bytes


async def compose(
    ai_app_path: AiAppPath,
    user_parameter: UserParameter,
    fov_list: list[FovSummary],
) -> list[PreprocessorD2DParameter]:
    """前処理パラメータを組み立てる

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
        PreprocessorD2DParameter(
            sem_image_path=str(tool_path.sem(fov.mfov_no, fov.sfov_no)),
            output_image_path=str(
                ai_app_path.output_image_path(tool_name, fov.mfov_no, fov.sfov_no)
            ),
        )
        for fov in fov_list
    ]


# TODO 以下、顧客回答待ち
async def _write_initial_parameter(path: str, user_parameter: UserParameter) -> None:
    """前処理クラスの初期化パラメータをファイルに出力する

    Args:
        path: 前処理パラメータファイルのパス
        user_parameter: ユーザパラメータ
    """
    # TODO ABCC の出力内容は問い合わせ中
    content = f"""CLAHE={int(user_parameter.brightness)},{user_parameter.clip_limit},{user_parameter.block_size}
Bilateral={int(user_parameter.blur)},{user_parameter.sigma_color},{user_parameter.sigma_space}
Zoom={int(user_parameter.zoom)},{user_parameter.ratio}
Segmentation={int(user_parameter.is_segmentation_training)}
ABCC=
"""
    await async_shutils.write(Path(path), content)


async def write_parameter_file(path: str, user_parameter: UserParameter) -> None:
    """前処理パラメータをファイルに出力する

    Args:
        path: 前処理パラメータファイルのパス
        user_parameter: ユーザパラメータ
    """
    await _write_initial_parameter(path, user_parameter)
