import anyio
import pytest

from mbmmi.adc.path import ADCPath
from mbmmi.adc.workspace import source_result_adc
from mbmmi.config import ConfigPath
from webapp.routers.api.adc import (
    run_training,
)


@pytest.mark.anyio
async def test_run_training(tmp_path):
    workspace = ADCPath(tmp_path)
    config_path = ConfigPath("")
    result_adc = source_result_adc(workspace)

    await anyio.Path(result_adc).mkdir(parents=True)
    await anyio.Path(workspace.annotation()).write_bytes(bytes([2]))

    async def nop(*_):
        pass

    await run_training(
        workspace,
        config_path,
        train_adc=nop,
        validate_adc=lambda *_: anyio.Path(workspace.result()).write_bytes(b"1\n"),
    )

    assert await anyio.Path(result_adc.annotation(".csv")).read_bytes() == b"2\n"
    assert await anyio.Path(result_adc.result()).read_bytes() == b"1\n"
