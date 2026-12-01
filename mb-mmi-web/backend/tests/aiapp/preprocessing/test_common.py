import os

import pytest
from sqlalchemy import create_engine
from sqlalchemy.exc import OperationalError
from sqlalchemy.pool import StaticPool

from aiapp.preprocessing.common import get_fov_summary_list, get_tool_name
from mbmmi.env import Settings, init_settings
from mbmmi.result.path import ResultPath
from mbmmi.training.parameter.image_id_list import ImageIdList
from tests.dbutils import create_fovs


def test_get_image_info(tmp_path, monkeypatch):
    """get_image_info"""
    result_name = "test_result"
    target_dir = tmp_path / result_name
    os.makedirs(target_dir, exist_ok=True)

    monkeypatch.setattr(
        Settings,
        "result_path",
        lambda self, result_name: ResultPath(target_dir),
    )
    init_settings()
    # インメモリSQLiteエンジンを作成し、読み取り専用エンジン生成をモック
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    create_fovs(engine)
    monkeypatch.setattr(
        "aiapp.preprocessing.common.create_engine_readonly",
        lambda _db_path: engine,
    )

    image_id_list = ImageIdList(result_name=result_name, image_id_list=[4, 2])

    fov_list = get_fov_summary_list(image_id_list)
    assert len(fov_list) == 2
    assert fov_list[0] == {
        "image_no": 2,
        "mfov_no": 2,
        "sfov_no": 4,
        "area_no": 6,
        "poly_no": 11,
    }
    assert fov_list[1] == {
        "image_no": 4,
        "mfov_no": 3,
        "sfov_no": 3,
        "area_no": 2,
        "poly_no": 13,
    }


def test_get_image_info_error(tmp_path, monkeypatch):
    """get_image_info DBなし"""
    result_name = "test_result"
    target_dir = tmp_path / result_name
    os.makedirs(target_dir, exist_ok=True)

    monkeypatch.setattr(
        Settings,
        "result_path",
        lambda self, result_name: ResultPath(target_dir),
    )
    init_settings()

    image_id_list = ImageIdList(result_name=result_name, image_id_list=[4, 2])

    with pytest.raises(OperationalError):
        get_fov_summary_list(image_id_list)


@pytest.mark.anyio
async def test_get_tool_name(tmp_path):
    """get_tool_name"""
    tool_name = "tool_name_test"
    json_path = tmp_path / "record.json"
    json_data = """{
        "toolData": "tool_name_test"
    }"""
    json_path.write_text(json_data)

    assert await get_tool_name(json_path) == tool_name


@pytest.mark.anyio
async def test_get_tool_name_no_file(tmp_path):
    """get_tool_name ファイルなし"""
    json_path = tmp_path / "record.json"

    with pytest.raises(FileNotFoundError):
        await get_tool_name(json_path)


@pytest.mark.anyio
async def test_get_tool_name_key_error(tmp_path):
    """get_tool_name toolDataなし"""
    json_path = tmp_path / "record.json"
    json_data = """{
        "toolName": "tool_name_test"
    }"""
    json_path.write_text(json_data)

    with pytest.raises(KeyError):
        await get_tool_name(json_path)
