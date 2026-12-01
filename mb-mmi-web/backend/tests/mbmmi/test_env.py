from os import fspath, getenv
from os.path import expanduser
from pathlib import Path

import pytest
from mbmmi.env import Settings, _ValkeySettings, get_settings, init_settings


def test_init_settings():
    try:
        init_settings()
    except OSError:
        pytest.fail("init_setting fail.")


class MockOSError:
    def __init__(self, *args, **kwargs):
        raise OSError("test")


def test_init_settings_fail(monkeypatch):
    # SettingsがOSエラーを返すパッチ
    monkeypatch.setattr(Settings, "__init__", MockOSError)
    with pytest.raises(OSError, match="test"):
        init_settings()


def test_settings_property():
    init_settings()
    settings = get_settings()
    # 各プロパティ検証
    bin_dir = expanduser("~/mb/bin")
    assert settings.mmi_command == f"{bin_dir}/mb-mmi"
    assert settings.mmi_data_command == f"{bin_dir}/mb-mmi-data"
    assert settings.reupload_bin == f"{bin_dir}/re-upload"
    data_dir = expanduser("~/mmi/data")
    assert settings.result_dir == f"{data_dir}/Result"
    assert settings.tool_dir == f"{data_dir}/Tool"
    tmp_dir = expanduser(getenv("MB_MMI_SESSION_DIR", "~/mb/tmp"))
    assert settings.tmp_path == f"{tmp_dir}"
    assert settings.data_db == Path("/run/mmi/data.db")
    assert settings.design_db == Path("/run/mmi/design.db")
    master_dir = expanduser("~/mb/master")
    assert settings.user_db == Path(f"{master_dir}/user.db")
    assert settings.model_db == Path(f"{master_dir}/model.db")
    assert settings.dataset_db == Path(f"{master_dir}/dataset.db")
    assert settings.job_list == Path("/run/mmi/job-list.json")
    assert settings.storage_usage == Path("/run/mmi/storage.json")
    training_data_dir = expanduser("~/mmi/ai_training/data")
    assert settings.training_model_dir == f"{training_data_dir}/Model"
    assert settings.no_auth_clients == ["192.168.254.199"]
    engine_dir = expanduser("~/mb/engine")
    assert settings.trainadc_engine == f"{engine_dir}/train-adc"


def test_settings_config_path():
    init_settings()
    settings = get_settings()
    config_dir = expanduser("~/mb/config")
    assert fspath(settings.config_path()) == f"{config_dir}"


def test_settings_d2db_model_path():
    init_settings()
    settings = get_settings()
    data_dir = expanduser("~/mmi/data")
    assert str(settings.d2db_model_path()) == f"{data_dir}/Model/D2DB"
    assert str(settings.d2db_model_path("hoge")) == f"{data_dir}/Model/D2DB/hoge"


def test_settings_d2d_model_path():
    init_settings()
    settings = get_settings()
    data_dir = expanduser("~/mmi/data")
    assert str(settings.d2d_model_path()) == f"{data_dir}/Model/D2D"
    assert fspath(settings.d2d_model_path("hoge")) == f"{data_dir}/Model/D2D/hoge"


def test_settings_adc_model_path():
    init_settings()
    settings = get_settings()
    data_dir = expanduser("~/mmi/data")
    assert str(settings.adc_model_path()) == f"{data_dir}/Model/ADC"
    assert str(settings.adc_model_path("hoge")) == f"{data_dir}/Model/ADC/hoge"


def test_settings_result_path():
    init_settings()
    settings = get_settings()
    data_dir = expanduser("~/mmi/data")
    assert fspath(settings.result_path("hoge")) == f"{data_dir}/Result/hoge"


def test_settings_tool_data_path():
    init_settings()
    settings = get_settings()
    data_dir = expanduser("~/mmi/data")
    assert fspath(settings.tool_data_path("hoge")) == f"{data_dir}/Tool/hoge"


def test_settings_result_trash_path():
    init_settings()
    settings = get_settings()
    data_dir = expanduser("~/mmi/data")
    assert fspath(settings.result_trash_path("hoge")) == f"{data_dir}/Result/trash/hoge"


def test_settings_tool_data_trash_path():
    init_settings()
    settings = get_settings()
    data_dir = expanduser("~/mmi/data")
    assert (
        fspath(settings.tool_data_trash_path("hoge")) == f"{data_dir}/Tool/trash/hoge"
    )


def test_settings_training_data_dir():
    init_settings()
    settings = get_settings()
    training_data_dir = expanduser("~/mmi/ai_training/data")
    assert fspath(settings.training_data_dir) == training_data_dir


def test_settings_training_model_path():
    init_settings()
    settings = get_settings()
    training_model_dir = expanduser("~/mmi/ai_training/data/Model")
    assert fspath(settings.training_model_path()) == training_model_dir


def test_settings_api_origin():
    init_settings()
    settings = get_settings()
    training_api_origin = "http://127.0.0.1:8090"
    assert settings.training_api_origin == training_api_origin


def test_settings_valkey_config(monkeypatch):
    monkeypatch.setenv("VALKEY_HOST", "valkey.local")
    monkeypatch.setenv("VALKEY_PORT", "6380")
    init_settings()
    settings = get_settings()
    assert settings.valkey_config == {"host": "valkey.local", "port": 6380}


def test_load_valkey_config(monkeypatch):
    monkeypatch.setenv("VALKEY_HOST", "valkey.local")
    monkeypatch.setenv("VALKEY_PORT", "6381")
    valkey_config = Settings.load_valkey_config()
    assert valkey_config == {"host": "valkey.local", "port": 6381}


def test_valkey_config_defaults_when_env_missing(monkeypatch):
    monkeypatch.delenv("VALKEY_HOST", raising=False)
    monkeypatch.delenv("VALKEY_PORT", raising=False)
    defaults = _ValkeySettings()
    valkey_config = Settings.load_valkey_config()
    assert valkey_config == {"host": defaults.host, "port": defaults.port}
