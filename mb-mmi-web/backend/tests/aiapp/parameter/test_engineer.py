import pytest
from aiapp.parameter.engineer import EngineerParameter, read_engineer_parameter_toml
from anyio import CapacityLimiter


def assert_engineer_parameter(param: EngineerParameter):
    assert param.should_use_2_step is True
    assert param.crtbrt_area == 30
    assert param.crtbrt_th == 20
    assert isinstance(param.capacity_limiter, CapacityLimiter) is True
    assert param.capacity_limiter.total_tokens == 10
    assert param.progress_interval == 40
    assert param.metrics_output_interval == 50


@pytest.mark.anyio
async def test_read_engineer_parameter_json(tmp_path):
    """read_engineer_parameter_json"""
    param_toml = """
        [D2DB_2_step]
        should_use = true
        crtbrt_area = 30
        crtbrt_th = 20
        [preprocessing]
        num_thread = 10
        [training]
        progress_interval = 40
        metrics_output_interval = 50
    """
    toml_path = tmp_path / "engineer_param.toml"
    toml_path.write_text(param_toml)

    result_toml = await read_engineer_parameter_toml(toml_path)

    assert_engineer_parameter(result_toml)


@pytest.mark.anyio
async def test_read_engineer_parameter_json_no_item(tmp_path):
    """read_engineer_parameter_json 未入力項目がある場合"""
    param_toml = """
        [dummy]
        should_use = true
        crtbrt_area = 10
        crtbrt_th = 20
        [preprocessing]
        num_thread = 10
        [training]
        progress_interval = 40
        metrics_output_interval = 50
    """
    toml_path = tmp_path / "engineer_param.toml"
    toml_path.write_text(param_toml)

    with pytest.raises(KeyError):
        await read_engineer_parameter_toml(toml_path)


@pytest.mark.anyio
async def test_read_engineer_parameter_json_no_file(tmp_path):
    """read_engineer_parameter_json エンジニアパラメータファイルなし"""
    toml_path = tmp_path / "engineer_param.toml"

    with pytest.raises(FileNotFoundError):
        await read_engineer_parameter_toml(toml_path)
