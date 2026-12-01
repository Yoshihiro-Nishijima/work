"""非同期ファイル操作ユーティリティ.

``anyio`` を使用した非同期ファイル操作関数を提供する。
同期的なファイルI/Oをブロッキングせずに実行できる。
"""

from __future__ import annotations

import logging
import shutil
import tomllib
from configparser import RawConfigParser
from pathlib import Path
from typing import Any

import anyio
import orjson

logger = logging.getLogger(__name__)


async def copy_file(src: Path, dst: Path) -> None:
    """ファイルをコピーする (非同期)

    Args:
        src: コピー元ファイルパス
        dst: コピー先ファイルパス
    """
    await anyio.to_thread.run_sync(shutil.copy, src, dst)


async def remove_tree(path: Path) -> None:
    """ディレクトリツリーを削除する (非同期)

    Args:
        path: 削除するディレクトリパス
    """
    await anyio.to_thread.run_sync(shutil.rmtree, path)


async def makedirs(dirpath: Path, exist_ok: bool = True) -> None:
    """ディレクトリを作成する (非同期)

    Args:
        dirpath: 作成するディレクトリパス
        exist_ok: 既に存在する場合にエラーを出さない
    """

    def _mkdir_sync() -> None:
        dirpath.mkdir(parents=True, exist_ok=exist_ok)

    await anyio.to_thread.run_sync(_mkdir_sync)


# ========================================
# テキストファイル読み書き (3種類の読み取り方法)
# ========================================


async def read(filepath: Path, encoding: str = "utf-8") -> str:
    """テキストファイル全体を1つの文字列として読み込む (非同期)

    Args:
        filepath: 読み込むファイルパス
        encoding: 文字エンコーディング

    Returns:
        ファイル全体の内容
    """
    async with await anyio.open_file(filepath, "r", encoding=encoding) as f:
        return await f.read()


async def readline(filepath: Path, encoding: str = "utf-8") -> str:
    """テキストファイルから1行だけ読み込む (非同期)

    Args:
        filepath: 読み込むファイルパス
        encoding: 文字エンコーディング

    Returns:
        ファイルの最初の1行 (改行文字を含む)
    """
    async with await anyio.open_file(filepath, "r", encoding=encoding) as f:
        return await f.readline()


async def readlines(filepath: Path, encoding: str = "utf-8") -> list[str]:
    """テキストファイルの全行をリストとして読み込む (非同期)

    Args:
        filepath: 読み込むファイルパス
        encoding: 文字エンコーディング

    Returns:
        各行を要素とするリスト (各要素は改行文字を含む)
    """
    async with await anyio.open_file(filepath, "r", encoding=encoding) as f:
        return await f.readlines()


async def write(
    filepath: Path,
    content: str,
    encoding: str = "utf-8",
    mode: str = "w",
) -> None:
    """テキストファイルに書き込む (非同期)

    Args:
        filepath: 書き込むファイルパス
        content: 書き込む内容
        encoding: 文字エンコーディング
        mode: ファイルモード
    """
    async with await anyio.open_file(filepath, mode, encoding=encoding) as f:
        await f.write(content)


async def write_config(
    filepath: Path,
    config: RawConfigParser,
    space_around_delimiters: bool = True,
) -> None:
    """ConfigParserの内容をファイルに非同期で書き込む

    Args:
        filepath: 書き込むファイルパス
        config: 書き込む設定
        space_around_delimiters: 区切り文字の周りにスペースを入れるか
    """

    def _write_sync() -> None:
        with open(filepath, "w") as f:
            config.write(f, space_around_delimiters=space_around_delimiters)

    await anyio.to_thread.run_sync(_write_sync)


# ========================================
# TOML ファイル読み込み
# ========================================


async def read_toml(filepath: Path) -> dict:
    """TOMLファイルを非同期で読み込む

    Args:
        filepath: 読み込むTOMLファイルパス

    Returns:
        TOMLファイルの内容を辞書として返す

    Raises:
        FileNotFoundError: ファイルが存在しない場合
        tomllib.TOMLDecodeError: TOML形式が不正な場合
    """
    content = await read(filepath)
    return tomllib.loads(content)


# ========================================
# JSON ファイル読み書き (orjson使用)
# ========================================


async def read_json(filepath: Path) -> Any:
    """JSONファイルを読み込む (非同期)

    Args:
        filepath: 読み込むJSONファイルパス

    Returns:
        パースされたJSONデータ

    Raises:
        FileNotFoundError: ファイルが存在しない場合
        orjson.JSONDecodeError: JSON形式が不正な場合
    """
    async with await anyio.open_file(filepath, "rb") as f:
        return orjson.loads(await f.read())


async def write_json(
    filepath: Path,
    data: Any,
    indent: bool = True,
) -> None:
    """JSONファイルに書き込む (非同期)

    Args:
        filepath: 書き込むJSONファイルパス
        data: 書き込むデータ
        indent: インデント付きで整形するか
    """

    # ディレクトリが存在しない場合は作成
    apath = anyio.Path(filepath)
    await apath.parent.mkdir(parents=True, exist_ok=True)

    try:
        option = orjson.OPT_INDENT_2 if indent else 0
        json_bytes = orjson.dumps(data, option=option)
        async with await anyio.open_file(filepath, "wb") as f:
            await f.write(json_bytes)
    except Exception:
        logger.exception(f"Failed to write JSON file: {filepath}")
        raise
