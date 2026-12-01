import os

import anyio
import pytest
from mbmmi.config import ConfigPath
from mbmmi.result.testrun import TESTRunPath
from webapp.routers.test_run import (
    preprocessed_reference_image,
    preprocessed_sem_image,
)


async def write_dwa_file(path: os.PathLike[str], abcc: str) -> TESTRunPath:
    path_ = TESTRunPath(path, "")

    await anyio.Path(path_).mkdir(exist_ok=True)
    await anyio.Path(path_.dwa()).write_text(f"""\
[Common]
IImagePath=sem.bmp
ABCC={abcc}

[ADR]
IRefImgPath=ref1.bmp
IRefImgPath2=ref2.bmp
""")

    return path_


@pytest.mark.anyio
async def test_abcc_sem_image(tmp_path):
    async def run_abcc(_abcc, _src, dest, _config):
        await anyio.Path(dest).write_text("")

    test_run_path = await write_dwa_file(tmp_path, "1,2,3,4,5")
    await preprocessed_sem_image(test_run_path, ConfigPath(tmp_path), run_abcc=run_abcc)

    assert await anyio.Path(test_run_path.sem()).exists()


@pytest.mark.anyio
async def test_abcc_reference_image(tmp_path):
    async def run_abcc(_abcc, _src, dest, _config):
        await anyio.Path(dest).write_text("")

    test_run_path = await write_dwa_file(tmp_path, "1,2,3,4,5")
    await preprocessed_reference_image(
        test_run_path, "1", ConfigPath(tmp_path), run_abcc=run_abcc
    )

    ref1 = anyio.Path(test_run_path.reference(1))
    ref2 = anyio.Path(test_run_path.reference(2))
    assert await ref1.exists()
    assert await ref2.exists()

    # ABCCパラメータに変更ないとき、ABCCをスキップするのでref2は存在しない
    await ref2.unlink()
    await write_dwa_file(tmp_path, "1,2,3,4,5")
    await preprocessed_reference_image(
        test_run_path, "1", ConfigPath(tmp_path), run_abcc=run_abcc
    )

    assert not await ref2.exists()

    # ABCCパラメータを変更すると、ref2が作成される
    await write_dwa_file(tmp_path, "1,2,3,4,6")
    await preprocessed_reference_image(
        test_run_path, "1", ConfigPath(tmp_path), run_abcc=run_abcc
    )

    assert await ref2.exists()
