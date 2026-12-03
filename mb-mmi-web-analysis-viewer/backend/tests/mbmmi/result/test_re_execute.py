import os
from pathlib import Path

import pytest
from mbmmi.env import get_settings, init_settings
from mbmmi.result.path import ResultPath
from mbmmi.result.re_execute import make_mode_dirs, re_execute
from orjson import JSONDecodeError


class CompletedProcessMock:
    called = False

    def __init__(self, returncode=0):
        self.returncode = returncode


@pytest.mark.anyio
async def test_re_execute(monkeypatch):
    """re_execute"""
    run_process_args = []

    async def run_process_mock(actual_command, check):
        assert check is False
        nonlocal run_process_args
        run_process_args = actual_command
        return CompletedProcessMock(returncode=0)

    monkeypatch.setattr("anyio.run_process", run_process_mock)

    init_settings()

    tool_data = "tool_data"
    oringal_path = "/path/to/original"
    new_path = "/path/to/new"
    settings = get_settings()

    await re_execute(tool_data, oringal_path, new_path, settings)

    assert run_process_args[0] == settings.mmi_command
    assert run_process_args[1] == "re-execute"
    assert run_process_args[2] == tool_data
    assert run_process_args[3] == new_path
    assert run_process_args[4] == oringal_path


@pytest.mark.anyio
async def test_make_mode_dirs(tmp_path):
    """make_mode_dirs 成功"""
    original_result_path = ResultPath(tmp_path / "original")
    os.makedirs(original_result_path, exist_ok=True)
    new_result_path = ResultPath(tmp_path / "new")
    os.makedirs(new_result_path, exist_ok=True)
    with open(original_result_path.area_list(), "w") as f:
        f.write('[{"areaNo":1},{"areaNo":3}]')

    await make_mode_dirs(original_result_path, new_result_path)

    assert Path(new_result_path.recipe().mode(1).parent).exists() is True
    assert Path(new_result_path.recipe().mode(3).parent).exists() is True


@pytest.mark.anyio
async def test_make_mode_dirs_bad_format(tmp_path):
    """make_mode_dirs area_list.jsonフォーマット異常"""
    original_result_path = ResultPath(tmp_path / "original")
    os.makedirs(original_result_path, exist_ok=True)
    new_result_path = ResultPath(tmp_path / "new")
    os.makedirs(new_result_path, exist_ok=True)
    with open(original_result_path.area_list(), "w") as f:
        f.write('{"areaNo":1},{"areaNo":3}]')

    with pytest.raises(JSONDecodeError):
        await make_mode_dirs(original_result_path, new_result_path)


@pytest.mark.anyio
async def test_make_mode_dirs_no_file(tmp_path):
    """make_mode_dirs area_list.jsonなし"""
    original_result_path = ResultPath(tmp_path / "original")
    os.makedirs(original_result_path, exist_ok=True)
    new_result_path = ResultPath(tmp_path / "new")
    os.makedirs(new_result_path, exist_ok=True)

    with pytest.raises(FileNotFoundError):
        await make_mode_dirs(original_result_path, new_result_path)
