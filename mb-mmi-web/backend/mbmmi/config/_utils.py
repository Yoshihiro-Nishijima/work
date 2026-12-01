from collections.abc import Mapping, Sequence
from os.path import expanduser
from pathlib import Path
from typing import Any

from pydantic import Field


def filter_by_dataclass_fields(
    fields: Sequence[Field], mapping: Mapping[str, Any] | None
) -> Mapping[str, Any]:
    if not mapping:
        return {}

    # フィールド名が一致するものだけを抽出する
    names = {f.name for f in fields}
    return {key: value for key, value in mapping.items() if key in names}


def validate_directory(path: str) -> Path:
    """ディレクトリ検証
    指定パスのディレクトリが無い場合は作成

    Args:
        path (str): ディレクトリパス文字列

    Returns:
        Path: ディレクトリパス
    """
    target_dir = Path(expanduser(path))
    target_dir.mkdir(parents=True, exist_ok=True)
    return target_dir
