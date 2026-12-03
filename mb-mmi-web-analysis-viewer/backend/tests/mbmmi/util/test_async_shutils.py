"""async_shutils ユーティリティのテスト"""

from __future__ import annotations

from configparser import RawConfigParser
from pathlib import Path

import orjson
import pytest

from mbmmi.util.async_shutils import (
    copy_file,
    makedirs,
    read,
    read_json,
    read_toml,
    readline,
    readlines,
    remove_tree,
    write,
    write_config,
    write_json,
)


@pytest.mark.anyio
async def test_copy_file(tmp_path: Path) -> None:
    """copy_file: ファイルコピーが正常に動作する"""
    src = tmp_path / "source.txt"
    dst = tmp_path / "destination.txt"

    src.write_text("test content")

    await copy_file(src, dst)

    assert dst.exists()
    assert dst.read_text() == "test content"


@pytest.mark.anyio
async def test_remove_tree(tmp_path: Path) -> None:
    """remove_tree: ディレクトリツリーの削除が正常に動作する"""
    target_dir = tmp_path / "test_dir"
    target_dir.mkdir()
    (target_dir / "file.txt").write_text("content")

    await remove_tree(target_dir)

    assert not target_dir.exists()


@pytest.mark.anyio
async def test_read(tmp_path: Path) -> None:
    """read: テキストファイル読み込みが正常に動作する"""
    file_path = tmp_path / "test.txt"
    file_path.write_text("Hello, World!", encoding="utf-8")

    content = await read(file_path)

    assert content == "Hello, World!"


@pytest.mark.anyio
async def test_read_with_encoding(tmp_path: Path) -> None:
    """read: エンコーディング指定が正常に動作する"""
    file_path = tmp_path / "test_sjis.txt"
    file_path.write_text("こんにちは", encoding="shift_jis")

    content = await read(file_path, encoding="shift_jis")

    assert content == "こんにちは"


@pytest.mark.anyio
async def test_write(tmp_path: Path) -> None:
    """write: テキストファイル書き込みが正常に動作する"""
    file_path = tmp_path / "output.txt"

    await write(file_path, "Test content")

    assert file_path.read_text() == "Test content"


@pytest.mark.anyio
async def test_write_with_encoding(tmp_path: Path) -> None:
    """write: エンコーディング指定が正常に動作する"""
    file_path = tmp_path / "output_sjis.txt"

    await write(file_path, "日本語", encoding="shift_jis")

    assert file_path.read_text(encoding="shift_jis") == "日本語"


@pytest.mark.anyio
async def test_readline(tmp_path: Path) -> None:
    """readline: ファイルから1行だけ読み込む"""
    file_path = tmp_path / "test.txt"
    file_path.write_text("First line\nSecond line\nThird line\n", encoding="utf-8")

    line = await readline(file_path)

    assert line == "First line\n"


@pytest.mark.anyio
async def test_readlines(tmp_path: Path) -> None:
    """readlines: ファイルの全行をリストとして読み込む"""
    file_path = tmp_path / "test.txt"
    file_path.write_text("Line 1\nLine 2\nLine 3\n", encoding="utf-8")

    lines = await readlines(file_path)

    assert lines == ["Line 1\n", "Line 2\n", "Line 3\n"]


@pytest.mark.anyio
async def test_read_json(tmp_path: Path) -> None:
    """read_json: JSON読み込みが正常に動作する"""
    file_path = tmp_path / "test.json"
    test_data = {"name": "test", "value": 123}
    file_path.write_bytes(orjson.dumps(test_data))

    data = await read_json(file_path)

    assert data == test_data


@pytest.mark.anyio
async def test_read_json_file_not_found(tmp_path: Path) -> None:
    """read_json: ファイルが存在しない場合は例外を発生させる"""
    file_path = tmp_path / "nonexistent.json"

    with pytest.raises(FileNotFoundError):
        await read_json(file_path)


@pytest.mark.anyio
async def test_read_json_invalid_format(tmp_path: Path) -> None:
    """read_json: 不正なJSON形式の場合は例外を発生させる"""
    file_path = tmp_path / "invalid.json"
    file_path.write_text("{ invalid json }", encoding="utf-8")

    with pytest.raises(orjson.JSONDecodeError):
        await read_json(file_path)


@pytest.mark.anyio
async def test_write_json(tmp_path: Path) -> None:
    """write_json: JSON書き込みが正常に動作する"""
    file_path = tmp_path / "output.json"
    test_data = {"name": "test", "value": 456}

    await write_json(file_path, test_data)

    written_data = orjson.loads(file_path.read_bytes())
    assert written_data == test_data


@pytest.mark.anyio
async def test_write_json_with_indent(tmp_path: Path) -> None:
    """write_json: インデント指定が正常に動作する"""
    file_path = tmp_path / "output.json"
    test_data = {"name": "test"}

    await write_json(file_path, test_data, indent=True)

    content = file_path.read_text()
    assert "\n" in content  # インデントがあることを確認
    assert "  " in content  # 2スペースインデント


@pytest.mark.anyio
async def test_write_json_without_indent(tmp_path: Path) -> None:
    """write_json: インデントなしで正常に動作する"""
    file_path = tmp_path / "output.json"
    test_data = {"name": "test"}

    await write_json(file_path, test_data, indent=False)

    content = file_path.read_text()
    assert "\n" not in content  # インデントがないことを確認


@pytest.mark.anyio
async def test_write_json_creates_directory(tmp_path: Path) -> None:
    """write_json: ディレクトリが存在しない場合は自動作成する"""
    file_path = tmp_path / "subdir" / "nested" / "test.json"
    test_data = {"key": "value", "number": 42}

    await write_json(file_path, test_data)

    assert file_path.exists()
    written_data = orjson.loads(file_path.read_bytes())
    assert written_data == test_data


@pytest.mark.anyio
async def test_read_toml(tmp_path: Path) -> None:
    """read_toml: TOML読み込みが正常に動作する"""
    file_path = tmp_path / "test.toml"
    file_path.write_text(
        """[section]
value = 123
name = "test"
""",
        encoding="utf-8",
    )

    data = await read_toml(file_path)

    assert data == {"section": {"value": 123, "name": "test"}}


@pytest.mark.anyio
async def test_read_toml_invalid_format(tmp_path: Path) -> None:
    """read_toml: 不正なTOML形式の場合は例外を発生させる"""
    file_path = tmp_path / "invalid.toml"
    file_path.write_text("[section\nvalue=1", encoding="utf-8")

    with pytest.raises(Exception):
        await read_toml(file_path)


@pytest.mark.anyio
async def test_write_config(tmp_path: Path) -> None:
    """write_config: ConfigParser書き込み (現在の実装では空ファイルになる)"""
    file_path = tmp_path / "test.ini"
    config = RawConfigParser()
    config.optionxform = lambda option: option
    config["Common"] = {
        "Iteration": 100,
        "GPU": 1,
    }

    await write_config(file_path, config, space_around_delimiters=False)

    content = await read(file_path)
    assert (
        content
        == """[Common]
Iteration=100
GPU=1

"""
    )


@pytest.mark.anyio
async def test_makedirs_creates_dir(tmp_path: Path) -> None:
    """ディレクトリ作成確認"""
    target_dir = tmp_path / "a" / "b" / "c"

    await makedirs(target_dir)

    assert target_dir.exists()
    assert target_dir.is_dir()
