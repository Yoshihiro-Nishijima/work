from io import BytesIO
from zipfile import ZipFile

import pytest
from anyio import to_thread
from mbmmi.tool_data.image import zip_sfov_thumbnails

# noinspection SpellCheckingInspection
pytestmark = pytest.mark.anyio


async def test_zip_sfov_thumbnails(tmp_path):
    def write_files():
        mfov_dir = tmp_path / "0000001"
        mfov_dir.mkdir()
        (mfov_dir / "001.png").write_bytes(b"")
        (mfov_dir / "003.png").write_bytes(b"")

    await to_thread.run_sync(write_files)

    with BytesIO() as f:
        await zip_sfov_thumbnails(f, tmp_path, 1)

        f.seek(0)

        with ZipFile(f) as zf:
            assert zf.namelist() == ["mFOV/0000001/001.png", "mFOV/0000001/003.png"]


async def test_zip_error_sfov_thumbnails(tmp_path):
    def write_files():
        mfov_dir = tmp_path / "0000001_error"
        mfov_dir.mkdir()
        (mfov_dir / "091.png").write_bytes(b"")

    await to_thread.run_sync(write_files)

    with BytesIO() as f:
        await zip_sfov_thumbnails(f, tmp_path, 1)

        f.seek(0)

        with ZipFile(f) as zf:
            assert zf.namelist() == ["mFOV/0000001/091.png"]
