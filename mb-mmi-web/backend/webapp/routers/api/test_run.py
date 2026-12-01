from subprocess import CompletedProcess
from typing import Annotated, cast

import anyio
from anyio import run_process
from fastapi import APIRouter, Depends, Request, status
from fastapi.responses import ORJSONResponse, PlainTextResponse, Response
from orjson import loads

from mbmmi.result.engine import EngineResult
from webapp.dependencies import SettingsDep, TESTRunPathDep
from webapp.logging import logger

from .results import Defects, DefectSummary, RefType, load_defect_summary, load_defects

router = APIRouter()


async def init(result_name: str, mfov_no: int, sfov_no: int, settings: SettingsDep):
    return await run_process(
        [
            settings.mmi_command,
            "test-run",
            "init",
            result_name,
            str(mfov_no),
            str(sfov_no),
        ],
        check=False,
    )


@router.post("/{result_name}/{mfov_no}-{sfov_no}", response_class=PlainTextResponse)
async def initialize_test_run(
    result_name: str,
    mfov_no: int,
    sfov_no: int,
    process: Annotated[CompletedProcess[bytes], Depends(init)],
):
    if process.returncode == 0:
        return PlainTextResponse(process.stdout.rstrip())

    logger.error(f"test_run init {result_name} {mfov_no} {sfov_no}: {process}")

    error = process.stderr.rstrip()

    if code := loads(error).get("code"):
        return Response(error, code, media_type="application/json")
    else:
        return Response(
            error, status.HTTP_500_INTERNAL_SERVER_ERROR, media_type="application/json"
        )


async def submit(
    result_name: str, test_run_id: str, request: Request, settings: SettingsDep
) -> CompletedProcess[bytes]:
    return await run_process(
        [settings.mmi_command, "test-run", "submit", result_name, test_run_id],
        input=await request.body(),
        check=False,
    )


@router.post("/{result_name}/{test_run_id}/submit", response_class=Response)
async def submit_test_run_job(
    result_name: str,
    test_run_id: str,
    process: Annotated[CompletedProcess[bytes], Depends(submit)],
):
    if process.returncode == 0:
        return Response()

    logger.error(f"test_run submit {result_name} {test_run_id}: {process}")

    error = loads(process.stderr.rstrip())
    error["detail"] = [
        {
            "loc": [],
            "msg": error.pop("message", "?"),
            "type": error.pop("type", "?"),
        }
    ]

    if code := error.get("code"):
        return ORJSONResponse(error, code)
    else:
        return ORJSONResponse(error, status.HTTP_500_INTERNAL_SERVER_ERROR)


@router.get("/{result_name}/{test_run_id}/defects", response_model=Defects)
async def get_defects(test_run_path: TESTRunPathDep):
    return ORJSONResponse(
        await load_defects(
            test_run_path.result_json(), test_run_path.result().recipe().common()
        )
    )


@router.get("/{result_name}/{test_run_id}/summary", response_model=DefectSummary)
async def get_summary(test_run_path: TESTRunPathDep):
    return ORJSONResponse(
        await load_defect_summary(
            test_run_path.result_json(), test_run_path.result().record()
        )
    )


@router.get(
    "/{result_name}/{test_run_id}/{ref_type}/offset",
    responses={
        200: {"description": "該当オフセット情報を返す. 該当がない場合は(0, 0)を返す."}
    },
)
async def get_reference_offset(
    ref_type: RefType,
    test_run_path: TESTRunPathDep,
):
    """Reference画像オフセット取得

    **データソース**
        - ~/mmi/data/Results/{result_name}/test-run/{test_run_id}/result.json
    """
    adr = cast(
        EngineResult,
        loads(await anyio.Path(test_run_path.result_json()).read_bytes()),
    ).get("adr")

    offset = (0, 0)

    if adr:
        match ref_type:
            case "ref1":
                offset = adr.get("shift", offset)
            case "ref2":
                offset = adr.get("shift2", offset)

    return ORJSONResponse(dict(zip(("x", "y"), offset)))
