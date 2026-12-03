from subprocess import CompletedProcess
from typing import Annotated

from anyio import run_process
from fastapi import APIRouter, Depends, status
from fastapi.responses import Response
from pydantic import BaseModel, Field

from webapp.dependencies import SettingsDep
from webapp.logging import logger

router = APIRouter()


class JobSummary(BaseModel):
    """ジョブ一覧"""

    id: int
    name: str
    status: str
    processStatus: str
    executionDate: int
    jobType: str
    class_: str = Field(alias="class")
    idw: str
    idp: str
    recipe: str
    port: str
    slotNo: int
    lotID: str
    processID: str
    operator: str
    numberOfImages: int
    numberOfFinished: int
    progress: int
    estimatedFinishDate: int
    cancelable: bool


@router.get(
    "",
    response_model=list[JobSummary],
    response_description="ジョブ一覧をJSON形式で返す",
)
def read_jobs(settings: SettingsDep):
    """ジョブ一覧の取得

    **データソース**
        - `run_dir/job-list.json`

    """
    # job-list.json は変化するので FileResponse で ETag を返してはいけない
    try:
        content = settings.job_list.read_bytes()
    except FileNotFoundError:
        content = "[]"

    return Response(content, media_type="application/json")


async def cancel(name: str, settings: SettingsDep) -> CompletedProcess[bytes]:
    return await run_process([settings.mmi_command, "cancel", name], check=False)


@router.post(
    "/{name}/cancel",
    response_class=Response,
    response_description="空レスポンスを返す",
    responses={
        200: {"description": "キャンセル成功"},
        400: {"description": "キャンセル失敗"},
    },
)
async def cancel_job(
    name: str, process: Annotated[CompletedProcess[bytes], Depends(cancel)]
):
    """ジョブのキャンセル

    **処理内容**
        - `mmi_command cancel {name}` を実行してジョブをキャンセルする

    """
    if process.returncode != 0:
        logger.error(f"cancel {name}: {process}")

        return Response(
            process.stdout or process.stderr,
            status.HTTP_400_BAD_REQUEST,
            media_type="text/plain",
        )
