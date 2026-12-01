import pytest
from aiapp.parameter.configure import Configure, is_valid_gpu_id, read_configure_json


@pytest.mark.anyio
async def test_read_configure_json(tmp_path):
    """read_configure_json"""
    param_json = """{
        "General": {
            "GPU": 8
        }
    }"""
    json_path = tmp_path / "configure.json"
    json_path.write_text(param_json)

    result = await read_configure_json(json_path)

    assert result == Configure(gpu_id=8)


@pytest.mark.anyio
async def test_read_configure_json_null(tmp_path):
    """read_configure_json 未入力項目がある場合"""
    param_json = """{
        "dummy": {
            "GPU": 8
        }
    }"""
    json_path = tmp_path / "configure.json"
    json_path.write_text(param_json)

    with pytest.raises(KeyError):
        await read_configure_json(json_path)


@pytest.mark.anyio
async def test_read_configure_json_no_file(tmp_path):
    """read_configure_json 設定ファイルなし"""
    json_path = tmp_path / "configure.json"

    with pytest.raises(FileNotFoundError):
        await read_configure_json(json_path)


def test_is_valid_gpu_id():
    """is_valid_gpu_id"""
    configure = Configure(gpu_id=4)
    assert is_valid_gpu_id(configure, -1) is False
    assert is_valid_gpu_id(configure, 0) is True
    assert is_valid_gpu_id(configure, 3) is True
    assert is_valid_gpu_id(configure, 4) is False
