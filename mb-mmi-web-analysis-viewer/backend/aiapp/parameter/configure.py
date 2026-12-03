from pathlib import PurePath

from pydantic.dataclasses import dataclass

import mbmmi.util.async_shutils as async_shutils


@dataclass(frozen=True)
class Configure:
    gpu_id: int


async def read_configure_json(path: PurePath) -> Configure:
    """Configure.jsonファイルを読み込む

    Args:
        path (PurePath): Configure.jsonのパス
    Returns:
        Configure: 設定ファイル
    """
    data = await async_shutils.read_json(path)
    return Configure(gpu_id=data["General"]["GPU"])


def is_valid_gpu_id(configure: Configure, gpu_id: int) -> bool:
    """GPU IDを検査する

    Args:
        configure (Configure): 設定
        gpu_id (int): GPU ID
    Returns:
        bool: 合法なGPU IDならばTrue
    """
    return 0 <= gpu_id < configure.gpu_id
