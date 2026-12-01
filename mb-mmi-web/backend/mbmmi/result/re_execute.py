import os
from subprocess import CompletedProcess

import anyio
from orjson import loads

from mbmmi.env import Settings
from mbmmi.result.path import ResultPath


async def re_execute(
    tool_data: str, original_result_path: str, new_result_path: str, settings: Settings
) -> CompletedProcess[bytes]:
    """再検査起動

    Args:
        tool_data (str): tool名
        original_result_path (str): 元のResultのパス
        new_result_path (str): 新しいResultのパス
        settings (Setting): APP設定
    Returns:
        CompletedProcess[bytes]: 戻り値
    """
    return await anyio.run_process(
        [
            settings.mmi_command,
            "re-execute",
            tool_data,
            new_result_path,
            original_result_path,
        ],
        check=False,
    )


async def make_mode_dirs(original_result_path: ResultPath, new_result_path: ResultPath):
    """エリアNoのディレクトリ({resultName}/recipe/MMIP{areaNo})を作成する

    Args:
        original_result_path (ResultPath): 元にするresultパス
        new_result_path (ResultPath): 作成先のresultパス
    """
    area_no_list = loads(
        await anyio.Path(original_result_path.area_list()).read_bytes()
    )

    for area_no in area_no_list:
        mode_dir = new_result_path.recipe().mode(area_no["areaNo"]).parent
        await anyio.to_thread.run_sync(os.makedirs, mode_dir)
