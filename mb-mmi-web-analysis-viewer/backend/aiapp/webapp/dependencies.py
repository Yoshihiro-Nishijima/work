from functools import lru_cache
from http import HTTPStatus
from os import PathLike, fspath
from pathlib import Path
from typing import Annotated

from fastapi import Cookie, Depends, HTTPException
from sqlalchemy import Connection, Engine, NullPool, select
from sqlalchemy.event import listen

from aiapp.model.path import TrainingDataPath
from mbmmi.adc.path import ADCPath
from mbmmi.adc.workspace import ADC_WORKSPACE_PREFIX
from mbmmi.config import ConfigPath
from mbmmi.db import (
    create_engine_immutable,
    create_engine_readonly,
    create_engine_readwrite,
    tune_connection,
)
from mbmmi.env import Settings, aget_settings, get_settings, init_settings
from mbmmi.model import D2DModelPath
from mbmmi.recipe import HOSTRecipe, load_host_recipe
from mbmmi.result import Result, ResultPath, ResultRecord
from mbmmi.result.testrun import TESTRunPath
from mbmmi.tool_data import TOOLDataPath, TOOLDataRecord
from mbmmi.user import tmpdir_manage
from mbmmi.user.session_manage import get_valid_session
from mbmmi.util import async_shutils

_data_db: Engine
_design_db: Engine


def init():
    init_settings()

    global _data_db, _design_db

    settings = get_settings()
    _data_db = create_engine_readonly(settings.data_db)
    _design_db = create_engine_readonly(settings.design_db)

    listen(_data_db, "connect", tune_connection)
    listen(_design_db, "connect", tune_connection)


SettingsDep = Annotated[Settings, Depends(aget_settings)]


async def get_config_path(settings: SettingsDep):
    return settings.config_path()


ConfigPathDep = Annotated[ConfigPath, Depends(get_config_path)]


def get_data_db():
    with _data_db.connect() as conn:
        yield conn


DataDBDep = Annotated[Connection, Depends(get_data_db)]


def get_design_db():
    with _design_db.connect() as conn:
        yield conn


DesignDBDep = Annotated[Connection, Depends(get_design_db)]


def get_images_db(name: str, settings: SettingsDep):
    engine = create_engine_immutable(
        settings.result_path(name).images_db(), poolclass=NullPool
    )

    with engine.connect() as conn:
        yield conn


ImagesDBDep = Annotated[Connection, Depends(get_images_db)]


async def get_d2d_model_path(name: str, settings: SettingsDep):
    return settings.d2d_model_path(name)


D2DModelPathDep = Annotated[D2DModelPath, Depends(get_d2d_model_path)]


async def get_result_path(name: str, settings: SettingsDep):
    return settings.result_path(name)


ResultPathDep = Annotated[ResultPath, Depends(get_result_path)]


async def get_result_record(result_path: ResultPathDep) -> ResultRecord:
    return await async_shutils.read_json(Path(result_path.record()))


ResultRecordDep = Annotated[ResultRecord, Depends(get_result_record)]


async def get_tool_data_path(name: str, settings: SettingsDep):
    return settings.tool_data_path(name)


TOOLDataPathDep = Annotated[TOOLDataPath, Depends(get_tool_data_path)]


async def get_tool_data_record(tool_data_path: TOOLDataPathDep) -> TOOLDataRecord:
    return await async_shutils.read_json(Path(tool_data_path.record()))


TOOLDataRecordDep = Annotated[TOOLDataRecord, Depends(get_tool_data_record)]


@lru_cache
def _load_host_recipe(
    tool_data_path: str,
    class_name: str,
    idw: str,
    idp: str,
) -> HOSTRecipe:
    return load_host_recipe(tool_data_path, class_name, idw, idp)


async def get_host_recipe(tool_data_path: TOOLDataPathDep) -> HOSTRecipe:
    # キャッシュするため素のstrを使用する
    record = await get_tool_data_record(tool_data_path)
    return _load_host_recipe(
        fspath(tool_data_path),
        record["class"],
        record["idw"],
        record["idp"],
    )


HOSTRecipeDep = Annotated[HOSTRecipe, Depends(get_host_recipe)]


def get_tool_data_name_from_result_name(name: str, conn: DataDBDep) -> str:
    tool_data_name = conn.scalar(select(Result.tool_data).where(Result.name == name))

    if not tool_data_name:
        raise HTTPException(
            status_code=HTTPStatus.NOT_FOUND, detail=f"MMI Result {name} not found"
        )

    return tool_data_name


TOOLDataNameFromResultNameDep = Annotated[
    str, Depends(get_tool_data_name_from_result_name)
]


def get_tool_data_path_from_result_name(
    name: str, conn: DataDBDep, settings: SettingsDep
) -> TOOLDataPath:
    """Result名からToolDataのディレクトリパスを取得

    Args:
        name (str) : Result名

    Returns:
        TOOLDataPath: Resultに対応したToolDataのディレクトリパス
    """
    tool_data_name = get_tool_data_name_from_result_name(name, conn)

    return settings.tool_data_path(tool_data_name)


TOOLDataPathFromResultNameDep = Annotated[
    TOOLDataPath, Depends(get_tool_data_path_from_result_name)
]


async def get_test_run_path(result_name: str, test_run_id: str, settings: SettingsDep):
    return TESTRunPath(settings.result_path(result_name), test_run_id)


TESTRunPathDep = Annotated[TESTRunPath, Depends(get_test_run_path)]


async def get_tmpdir_path(session_id: str | None = Cookie(default=None)) -> str | None:
    """セッション毎の一時ディレクトリパス取得

    Args:
        session_id(str): Cookieから取得したセッションID

    Returns:
        str | None: 現在のセッションの一時ディレクトリパス、セッション無効の場合はNone
    """

    if session_id is None:
        return None
    session = get_valid_session(session_id)
    if session is None:
        return None
    return tmpdir_manage.get_tmpdir_path(session_id)


async def get_adc_workspace(adc_id: str, settings: SettingsDep):
    return ADCPath(settings.tmp_dir / f"{ADC_WORKSPACE_PREFIX}{adc_id}")


TmpDirPathDep = Annotated[PathLike[str] | None, Depends(get_tmpdir_path)]
ADCWorkspaceDep = Annotated[ADCPath, Depends(get_adc_workspace)]


def get_model_db(settings: SettingsDep):
    with create_engine_readwrite(
        TrainingDataPath(settings.training_data_dir).model_db_path()
    ).connect() as conn:
        yield conn


ModelsDBDep = Annotated[Connection, Depends(get_model_db)]
