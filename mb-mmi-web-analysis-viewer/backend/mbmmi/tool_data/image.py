import os
from functools import partial
from os import O_DIRECTORY, O_PATH, PathLike
from os.path import join as join_path
from queue import SimpleQueue
from typing import BinaryIO
from zipfile import ZipFile

from anyio import to_thread


async def zip_sfov_thumbnails(
    file: str | PathLike[str] | BinaryIO, tool_data: str | PathLike[str], mfov_no: int
) -> None:
    mfov_dir = join_path(tool_data, mfov := f"{mfov_no:0>7}")
    flags = O_PATH | O_DIRECTORY

    try:
        dir_fd = await to_thread.run_sync(os.open, mfov_dir, flags)
    except FileNotFoundError:
        dir_fd = await to_thread.run_sync(os.open, mfov_dir + "_error", flags)

    try:
        queue = SimpleQueue[tuple[str, bytes] | None]()

        def write():
            with ZipFile(file, "w") as zf:
                while tup := queue.get():
                    zf.writestr(join_path("mFOV", mfov, tup[0]), tup[1])

        writing = to_thread.run_sync(write)
    except Exception:
        await to_thread.run_sync(os.close, dir_fd)
        raise

    try:
        opener = partial(os.open, dir_fd=dir_fd)

        def read(sfov: str) -> tuple[str, bytes]:
            with open(sfov, "rb", opener=opener) as f:
                return sfov, f.read()

        readings = [to_thread.run_sync(read, f"{no:0>3}.png") for no in range(1, 92)]
        readings.reverse()  # メモリをすぐ解放するためにpopを使いたいので逆順にする

        while readings:
            try:
                queue.put_nowait(await readings.pop())
            except FileNotFoundError:
                pass
    finally:
        queue.put_nowait(None)

        try:
            await to_thread.run_sync(os.close, dir_fd)
        finally:
            await writing
