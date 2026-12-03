import os
from collections.abc import MutableSequence, Sequence
from os import PathLike
from random import shuffle
from subprocess import CalledProcessError

from anyio import NamedTemporaryFile, run_process, to_thread

from ..config.dwa import DWA as DWAConfig  # noqa: N811
from .comp import complist
from .dwa import ABCC


class ABCCError(Exception):
    def __init__(self, dwa: str, error: CalledProcessError):
        super().__init__(
            f"{error} (stdout: {error.stdout}, stderr: {error.stderr})\n{dwa}"
        )


async def run_abcc(
    abcc: ABCC,
    src: str | PathLike[str],
    dest: str | PathLike[str],
    config: DWAConfig,
    comps: MutableSequence[str] | None = None,
    ssh: Sequence[str] = ("ssh", "-o", "BatchMode=yes"),
):
    if not comps:
        comps = complist()

    shuffle(comps)

    async with NamedTemporaryFile(
        dir=os.path.dirname(dest), suffix=os.path.splitext(dest)[1]
    ) as temp:
        dwa = f"""\
[Info]
Version=1.01
Code=0

[Common]
IImagePath={src}
OImageOutputPath={temp.name}
ABCC={abcc.parameters}
""".encode("ascii", "replace")

        exc: CalledProcessError | None = None

        for comp in comps:
            try:
                await run_process([*ssh, comp, config.program, "<(cat)"], input=dwa)
            except CalledProcessError as e:
                if e.returncode != 255:  # remote command error
                    raise ABCCError(dwa.decode(), e) from e
                exc = e
            else:
                await to_thread.run_sync(os.rename, temp.name, dest)
                return

    raise ABCCError(dwa.decode(), exc) from exc  # SSH error
