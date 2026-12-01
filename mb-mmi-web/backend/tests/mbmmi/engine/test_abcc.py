import re

import anyio
import pytest
from mbmmi.config.dwa import DWA as DWAConfig  # noqa: N811
from mbmmi.engine.abcc import run_abcc
from mbmmi.engine.dwa import ABCC


@pytest.mark.anyio
async def test_run_abcc(tmp_path) -> None:
    log = anyio.Path(tmp_path, "abcc.log")
    sh = f'{{ echo "$@" && cat; }} >{log}'
    dest = tmp_path / "image.png"

    await run_abcc(
        ABCC("1,3,4,2"), "src", dest, DWAConfig(program="DMS"), ssh=("bash", "-c", sh)
    )

    command, file, dwa = (await log.read_text()).split(maxsplit=2)

    assert command == "DMS"
    assert file == "<(cat)"
    assert re.fullmatch(
        r"""\[Info]
Version=1.01
Code=0

\[Common]
IImagePath=src
OImageOutputPath=.+
ABCC=1,3,4,2
""",
        dwa,
    )
    assert await anyio.Path(dest).exists()
