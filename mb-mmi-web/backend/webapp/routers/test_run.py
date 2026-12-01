import os
from os import PathLike
from tempfile import NamedTemporaryFile
from typing import IO, Literal

import anyio
from anyio import create_task_group, open_file, to_thread
from fastapi import APIRouter
from fastapi.responses import FileResponse, HTMLResponse, StreamingResponse
from mbmmi.config.dwa import loadfile as load_dwa_config_file
from mbmmi.engine.abcc import run_abcc
from mbmmi.engine.dwa import ABCC, DWA, load_dwa
from mbmmi.model import load_model_parameters
from PIL import Image
from starlette.background import BackgroundTask

from webapp.dependencies import ConfigPathDep, TESTRunPathDep
from webapp.templates import index_html

router = APIRouter(default_response_class=FileResponse)


@router.get("/{name}/{fov}", tags=["pages"], response_class=HTMLResponse)
async def test_run():
    return FileResponse(index_html)


# Test Run実行毎に画像を更新するので、キャッシュしないようにStreamingResponseを使用する


@router.get("/{result_name}/{test_run_id}/preprocessed-sem.png", tags=["images"])
async def preprocessed_sem_image(
    test_run_path: TESTRunPathDep,
    config_path: ConfigPathDep,
    run_abcc=run_abcc,
):
    dwa, abcc = await to_thread.run_sync(_load_parameters, test_run_path.dwa())
    sem = test_run_path.sem()

    try:
        f = await open_file(sem, "rb")
    except OSError:
        # 初回のみ画像を作成する
        # 2回目以降はTest Runで画像を作成する
        if abcc.is_enabled():
            config = await to_thread.run_sync(load_dwa_config_file, config_path.dwa())
            await run_abcc(abcc, dwa.input_image_path, sem, config)
        else:
            await to_thread.run_sync(_convert_bmp_to_png, dwa.input_image_path, sem)

        f = await open_file(sem, "rb")

    return StreamingResponse(
        f, media_type="image/png", background=BackgroundTask(f.aclose)
    )


@router.get(
    "/{result_name}/{test_run_id}/preprocessed-ref{ref_no}.png", tags=["images"]
)
async def preprocessed_reference_image(
    test_run_path: TESTRunPathDep,
    ref_no: Literal["1", "2"],
    config_path: ConfigPathDep,
    run_abcc=run_abcc,
):
    dwa, abcc = await to_thread.run_sync(_load_parameters, test_run_path.dwa())
    image = test_run_path.reference(ref_no)

    try:
        f = await open_file(image, "rb")
    except OSError:
        pass
    else:
        # モデルがあるときはABCCパラメータは不変なので、最初に作った画像を再利用できる
        if dwa.model_parameters_file_path:
            return StreamingResponse(
                f, media_type="image/png", background=BackgroundTask(f.aclose)
            )

        try:
            prev = await anyio.Path(test_run_path.abcc()).read_text()
        except OSError:
            pass
        except Exception:
            await f.aclose()
            raise
        else:
            # 前回とABCCパラメータが同じときは、画像を再利用する
            if abcc.parameters == prev:
                return StreamingResponse(
                    f, media_type="image/png", background=BackgroundTask(f.aclose)
                )

        await f.aclose()

    if abcc.is_enabled():
        config = await to_thread.run_sync(load_dwa_config_file, config_path.dwa())
        args = lambda s, d: (run_abcc, abcc, s, d, config)  # noqa: E731
    else:
        args = lambda s, d: (to_thread.run_sync, _convert_bmp_to_png, s, d)  # noqa: E731

    # 参照画像を表示するのであれば、もうひとつの参照画像を表示する可能性が高い。
    # よって、両方の画像を作成する。
    async with create_task_group() as tg:
        if src := dwa.reference_image_path1:
            tg.start_soon(*args(src, test_run_path.reference(1)))
        if src := dwa.reference_image_path2:
            tg.start_soon(*args(src, test_run_path.reference(2)))

    await anyio.Path(test_run_path.abcc()).write_text(abcc.parameters)

    return StreamingResponse(
        f := await open_file(image, "rb"),
        media_type="image/png",
        background=BackgroundTask(f.aclose),
    )


@router.get(
    "/{result_name}/{test_run_id}/defects.bmp",
    tags=["images"],
)
async def defects_image(test_run_path: TESTRunPathDep):
    f = await open_file(test_run_path.defects(), "rb")

    return StreamingResponse(
        f, media_type="image/bmp", background=BackgroundTask(f.aclose)
    )


@router.get(
    "/{result_name}/{test_run_id}/overlay.png",
    tags=["images"],
)
async def overlay_image(test_run_path: TESTRunPathDep):
    f = await open_file(test_run_path.overlay(), "rb")

    return StreamingResponse(
        f, media_type="image/png", background=BackgroundTask(f.aclose)
    )


@router.get(
    "/{result_name}/{test_run_id}/potential.png",
    tags=["images"],
)
async def potential_map_image(test_run_path: TESTRunPathDep):
    f = await open_file(test_run_path.potential(), "rb")

    return StreamingResponse(
        f, media_type="image/png", background=BackgroundTask(f.aclose)
    )


@router.get(
    "/{result_name}/{test_run_id}/intermediate.png",
    tags=["images"],
)
async def intermediate_map_image(test_run_path: TESTRunPathDep):
    f = await open_file(test_run_path.intermediate(), "rb")

    return StreamingResponse(
        f, media_type="image/png", background=BackgroundTask(f.aclose)
    )


def _load_parameters(dwa_path: str | PathLike[str]) -> tuple[DWA, ABCC]:
    with open(dwa_path) as f:
        dwa = load_dwa(f)

    abcc = dwa.abcc

    if path := dwa.model_parameters_file_path:
        with open(path) as f:
            abcc = load_model_parameters(f).abcc

    return dwa, abcc


def _convert_bmp_to_png(
    src: str | bytes | PathLike[str] | PathLike[bytes] | IO[bytes],
    dest: str | bytes | PathLike[str] | PathLike[bytes],
) -> None:
    with (
        Image.open(src, formats=("BMP",)) as image,
        NamedTemporaryFile(dir=os.path.dirname(dest)) as temp,
    ):
        image.save(temp.name, "PNG")
        os.rename(temp.name, dest)
