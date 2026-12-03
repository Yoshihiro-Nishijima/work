from enum import Enum

import anyio

from mbmmi.env import Settings


class DataType(str, Enum):
    """ファイル操作コマンド用データ種別"""

    RESULT = "result-data"
    TOOLDATA = "tool-data"


async def move_result_trash(settings: Settings, result_dir: str) -> bool:
    """Resultデータディレクトリをゴミ箱ディレクトリに移動する

    Args:
        settings (Settings): APP設定
        result_dir (str): Resultデータディレクトリパス
    Returns:
        CompletedProcess[bytes]: 戻り値
    """
    return await _move_trash(settings, result_dir, DataType.RESULT)


async def move_tooldata_trash(settings: Settings, tooldata_dir: str) -> bool:
    """ToolDataデータディレクトリをゴミ箱ディレクトリに移動する

    Args:
        settings (Settings): APP設定
        tooldata_dir (str): ToolDataデータディレクトリパス
    Returns:
        CompletedProcess[bytes]: 戻り値
    """
    return await _move_trash(settings, tooldata_dir, DataType.TOOLDATA)


async def _move_trash(settings: Settings, data_dir: str, data_type: DataType) -> bool:
    """データディレクトリをゴミ箱ディレクトリに移動する
    - mb-mmi-data move コマンドを呼び出す

    Args:
        settings (Settings): APP設定
        data_dir (str): データディレクトリ(Result/ToolData)パス
        data_type (DataType): データ種別
    Returns:
        CompletedProcess[bytes]: 戻り値
    """
    return await anyio.run_process(
        [
            settings.mmi_data_command,
            "move",
            data_dir,
            data_type.value,
        ],
        check=False,
    )


async def restore_result_trash(settings: Settings, result_dir: str) -> bool:
    """Resultデータディレクトリをゴミ箱から復元する

    Args:
        settings (Settings): APP設定
        result_dir (str): Resultデータディレクトリパス
    Returns:
        CompletedProcess[bytes]: 戻り値
    """
    return await _restore_trash(settings, result_dir, DataType.RESULT)


async def restore_tooldata_trash(settings: Settings, tooldata_dir: str) -> bool:
    """ToolDataデータディレクトリをゴミ箱から復元する

    Args:
        settings (Settings): APP設定
        tooldata_dir (str): ToolDataデータディレクトリパス
    Returns:
        CompletedProcess[bytes]: 戻り値
    """
    return await _restore_trash(settings, tooldata_dir, DataType.TOOLDATA)


async def _restore_trash(
    settings: Settings, trash_dir: str, data_type: DataType
) -> bool:
    """ゴミ箱ディレクトリをデータディレクトリに復元する
    - mb-mmi-data restore コマンドを呼び出す

    Args:
        settings (Settings): APP設定
        trash_dir (str): データTrashパス(Result/ToolData)
        data_type (DataType): データ種別
    Returns:
        CompletedProcess[bytes]: 戻り値
    """
    return await anyio.run_process(
        [
            settings.mmi_data_command,
            "restore",
            trash_dir,
            data_type.value,
        ],
        check=False,
    )


async def delete_trash(
    settings: Settings,
    target_dir: str,
) -> bool:
    """ディレクトリを削除する
    - mb-mmi-data delete コマンドを呼び出す

    Args:
        settings (Settings): APP設定
        data_path (str): 元のデータ(Result/ToolData)パス
    Returns:
        CompletedProcess[bytes]: 戻り値
    """
    return await anyio.run_process(
        [
            settings.mmi_data_command,
            "delete",
            target_dir,
        ],
        check=False,
    )
