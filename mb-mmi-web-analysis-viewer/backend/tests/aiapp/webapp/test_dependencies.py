"""aiapp.webapp.dependencies のテスト"""

from pathlib import Path

import pytest

from aiapp.webapp import dependencies


class DummyResultPath:
    """ResultPath のスタブ"""

    def __init__(self, record_path: Path) -> None:
        self._record_path = record_path

    def record(self) -> str:
        return str(self._record_path)


class DummyToolDataPath:
    """TOOLDataPath のスタブ"""

    def __init__(self, record_path: Path) -> None:
        self._record_path = record_path

    def record(self) -> str:
        return str(self._record_path)


@pytest.fixture(autouse=True)
def clear_host_recipe_cache():
    """各テスト後に HOSTRecipe キャッシュをクリアする"""
    yield
    dependencies._load_host_recipe.cache_clear()  # noqa: SLF001


@pytest.mark.anyio
async def test_get_result_record(tmp_path: Path):
    """ResultRecord 読み込みが成功する"""
    record_path = tmp_path / "result.json"
    record_path.write_text('{"value": 1}')

    result = await dependencies.get_result_record(DummyResultPath(record_path))

    assert result == {"value": 1}


@pytest.mark.anyio
async def test_get_tool_data_record(tmp_path: Path):
    """TOOLDataRecord 読み込みが成功する"""
    record_path = tmp_path / "tool.json"
    record_path.write_text('{"class": "cls", "idw": "idw", "idp": "idp"}')

    result = await dependencies.get_tool_data_record(DummyToolDataPath(record_path))

    assert result == {"class": "cls", "idw": "idw", "idp": "idp"}


@pytest.mark.anyio
async def test_load_host_recipe_uses_cache(monkeypatch, tmp_path: Path):
    """_load_host_recipe が同一キーをキャッシュする"""
    calls = {"record": 0, "load": 0}

    async def fake_get_tool_data_record(tool_data_path):
        calls["record"] += 1
        return {"class": "cls", "idw": "idw", "idp": "idp"}

    def fake_load_host_recipe(tool_data_path, class_name, idw, idp):
        calls["load"] += 1
        return {
            "path": tool_data_path,
            "class": class_name,
            "idw": idw,
            "idp": idp,
        }

    monkeypatch.setattr(dependencies, "get_tool_data_record", fake_get_tool_data_record)
    monkeypatch.setattr(dependencies, "load_host_recipe", fake_load_host_recipe)

    tool_data_path = str(tmp_path / "tool-data")
    first = await dependencies.get_host_recipe(tool_data_path)
    second = await dependencies.get_host_recipe(tool_data_path)

    assert first is second
    assert calls == {"record": 2, "load": 1}
