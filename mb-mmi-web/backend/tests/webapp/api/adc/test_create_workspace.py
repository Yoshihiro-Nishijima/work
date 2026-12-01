from functools import partial

import anyio
import polars as pl
import pytest
from anyio import to_thread
from fastapi import BackgroundTasks

from mbmmi.adc.workspace import source_result_adc
from mbmmi.env import Settings
from mbmmi.result import ResultPath
from webapp.dependencies import get_adc_workspace
from webapp.routers.api.adc import (
    create_workspace,
)


@pytest.mark.anyio
async def test_create_workspace(tmp_path):
    settings = Settings(
        bin_dir=tmp_path,
        config_dir=tmp_path,
        data_dir=tmp_path,
        log_dir=tmp_path,
        run_dir=tmp_path,
        tmp_dir=tmp_path,
    )
    background_tasks = BackgroundTasks()

    result_dir = ResultPath(tmp_path / "Result" / "aaa")
    await anyio.Path(result_dir).mkdir(parents=True)

    write_database = partial(
        pl.DataFrame(
            schema={"defectId": pl.UInt32, "mFOVno": pl.UInt32, "sFOVno": pl.UInt8},
        ).write_database,
        engine="adbc",
    )
    await to_thread.run_sync(
        write_database, "defects", f"sqlite:///{result_dir.images_db()}"
    )

    adc_id = await create_workspace(settings, background_tasks, "aaa")
    await background_tasks()
    workspace = await get_adc_workspace(adc_id, settings)

    assert await anyio.Path(workspace.defect_features()).exists()
    assert await anyio.Path(
        source_result_adc(workspace).defect_features(".arrows")
    ).exists()
