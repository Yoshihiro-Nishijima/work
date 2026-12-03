from typing import TypedDict

import anyio
from fastapi import (
    APIRouter,
    Response,
    status,
)
from fastapi.responses import ORJSONResponse
from sqlalchemy import Connection, select, update
from sqlalchemy.exc import SQLAlchemyError

from mbmmi.db.query import SearchModel, searchAndCount
from mbmmi.env import Settings
from mbmmi.tool_data.table import TOOLData
from webapp.dependencies import (
    DataDBDep,
    HOSTRecipeDep,
    SettingsDep,
)
from webapp.logging import logger

router = APIRouter()


TOOLDataRecord = TypedDict(  # type: ignore[misc]
    "TOOLDataRecord",
    {str(c.name): c.type.python_type for c in TOOLData.__mapper__.c},  # type: ignore
)
TOOLDataPage = TypedDict(
    "TOOLDataPage", {"total": int, "toolData": list[TOOLDataRecord]}
)


@router.post("/search", summary="Search TOOL Data", response_model=TOOLDataPage)
def search_tool_data(model: SearchModel, conn: DataDBDep):
    search_stmt, count_stmt = searchAndCount(
        TOOLData.__table__,
        model,
    )
    toolData = [dict(row) for row in conn.execute(search_stmt).mappings()]
    total = conn.execute(count_stmt).scalar_one()
    return ORJSONResponse({"total": total, "toolData": toolData})


@router.get("/{name}/idw", summary="Read IDW")
async def read_idw(host_recipe: HOSTRecipeDep):
    return ORJSONResponse(host_recipe.to_full_idw_dict())


@router.post(
    "/{name}/lock",
    summary="Lock TOOLData",
    responses={
        200: {"description": "ロック成功(ロック中含む)"},
        401: {"description": "セッション不正"},
        404: {"description": "対象TOOLDataなし"},
    },
)
async def lock(name: str, conn: DataDBDep, settings: SettingsDep):
    """TOOLDataロック

    Args:
        name (str): TOOLData名
        conn (Connection): data.db接続DI
        settings (Settings): 設定情報DI
    """
    return await _update_tool_data_lock(name, conn, settings)


@router.delete(
    "/{name}/lock",
    summary="Unlock TOOLData",
    responses={
        200: {"description": "アンロック成功(アンロック中含む)"},
        401: {"description": "セッション不正"},
        404: {"description": "対象TOOLDataなし"},
    },
)
async def unlock(name: str, conn: DataDBDep, settings: SettingsDep):
    """TOOLDataアンロック

    Args:
        name (str): TOOLData名
        conn (Connection): data.db接続DI
        settings (Settings): 設定情報DI
    """
    return await _update_tool_data_lock(name, conn, settings, False)


async def _update_tool_data_lock(
    tool_data_name: str, conn: Connection, settings: Settings, lock: bool = True
) -> ORJSONResponse:
    """TOOLDataロック状態更新
    - ToolDataテーブルのis_locked更新
    - ロックファイルの作成/削除

    Args:
        tool_data_name (str): TOOLData名
        conn (Connection): data.db接続DI
        settings (Settings): 設定情報
        lock (bool, optional): ロックするか否か. Defaults to True.

    Returns:
        ORJSONResponse: 更新結果. (200, 404, 500)
    """
    current_is_locked = conn.execute(
        select(TOOLData.is_locked).where(TOOLData.name == tool_data_name)
    ).scalar_one_or_none()
    if current_is_locked is None:
        # 該当 TOOLData 無し
        return ORJSONResponse(
            {"error": f"TOOLData '{tool_data_name}' not found"},
            status_code=status.HTTP_404_NOT_FOUND,
        )

    # Lock状態が変わらないなら何もしない
    if (lock and current_is_locked == 1) or (not lock and current_is_locked == 0):
        return Response()

    lock_file_action: str | None = None
    try:
        # ToolDataテーブルのis_locked更新
        conn.execute(
            update(TOOLData)
            .where(TOOLData.name == tool_data_name)
            .values(is_locked=1 if lock else 0)
        )

        # ロックファイルの作成/削除
        lock_file_path = settings.tool_data_path(tool_data_name).lock_file()
        if lock:
            # ロックファイル作成
            await anyio.Path(lock_file_path).touch()
            lock_file_action = "created"
        elif not lock:
            # ロックファイル削除
            await anyio.Path(lock_file_path).unlink(missing_ok=True)
            lock_file_action = "deleted"

        conn.commit()
        return Response()
    except (SQLAlchemyError, OSError, ValueError) as e:
        conn.rollback()
        if lock_file_action == "created":
            try:
                await anyio.Path(lock_file_path).unlink(missing_ok=True)
            except Exception as revert_error:
                logger.warning(f"Failed to revert lock file: {revert_error!s}")
        elif lock_file_action == "deleted":
            try:
                await anyio.Path(lock_file_path).touch()
            except Exception as revert_error:
                logger.warning(f"Failed to restore lock file: {revert_error!s}")
        logger.exception(f"{type(e)} {e!s}")
        return ORJSONResponse(
            {"error": f"Failed to lock TOOLData '{tool_data_name}': {e!s}"},
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )
