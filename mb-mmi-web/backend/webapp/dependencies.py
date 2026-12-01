import threading
from concurrent.futures import Future
from functools import lru_cache
from http import HTTPStatus
from os import PathLike, fspath
from typing import Annotated

from fastapi import Cookie, Depends, HTTPException, Query
from orjson import loads
from sqlalchemy import Connection, Engine, Integer, NullPool, desc, func, select
from sqlalchemy.event import listen

from mbmmi.adc.path import ADCPath
from mbmmi.adc.workspace import ADC_WORKSPACE_PREFIX
from mbmmi.config import ConfigPath
from mbmmi.dataset import DatasetManager
from mbmmi.dataset.create_job import JobRegistry, get_job_registry
from mbmmi.dataset.table import Dataset
from mbmmi.db import (
    create_engine_immutable,
    create_engine_readonly,
    create_engine_readwrite,
    tune_connection,
)
from mbmmi.delete_queue.queue_manager import DeleteQueueService
from mbmmi.env import Settings, aget_settings, get_settings, init_settings
from mbmmi.model import D2DModelPath
from mbmmi.model.table import Model
from mbmmi.recipe import HOSTRecipe, load_host_recipe
from mbmmi.result import Result, ResultPath, ResultRecord
from mbmmi.result.image import Defect, RawResult
from mbmmi.result.testrun import TESTRunPath
from mbmmi.tool_data import TOOLDataPath, TOOLDataRecord
from mbmmi.user import tmpdir_manage
from mbmmi.user.session_manage import get_valid_session
from webapp.logging import logger

_data_db: Engine
_design_db: Engine


def init():
    init_settings()

    global _data_db, _design_db

    settings = get_settings()
    # data.db は UIで Resultsのロック更新を行うので読み書き可
    _data_db = create_engine_readwrite(settings.data_db)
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


def get_defect_parquet_path(name: str, settings: SettingsDep):
    return settings.result_path(name).defect_parquet()


DefectParquetPathDep = Annotated[PathLike[str], Depends(get_defect_parquet_path)]


def get_model_db(settings: SettingsDep):
    engine = create_engine_readwrite(settings.model_db, poolclass=NullPool)
    # DB初期化: `Models` テーブルが存在しない場合は作成
    try:
        Model.__table__.create(bind=engine, checkfirst=True)
    except Exception:
        # 作成に失敗しても既存の挙動を壊さない(必要ならログを追加)
        pass
    with engine.connect() as conn:
        yield conn


ModelsDBDep = Annotated[Connection, Depends(get_model_db)]


def get_dataset_db(settings: SettingsDep):
    engine = create_engine_readwrite(settings.dataset_db, poolclass=NullPool)
    # DB初期化: `Dataset` テーブルが存在しない場合は作成
    try:
        Dataset.__table__.create(bind=engine, checkfirst=True)
    except Exception:
        # 作成に失敗しても既存の挙動を壊さない(必要ならログを追加)
        pass
    with engine.connect() as conn:
        yield conn


DatasetsDBDep = Annotated[Connection, Depends(get_dataset_db)]

# 欠陥の異常度閾値: キー (name, rank) ごとに進行中の計算を保持する Future マップ
_LRU_COMPUTE_FUTURES: dict[tuple[str, int], Future] = {}
_LRU_COMPUTE_FUTURES_LOCK = threading.Lock()
RANK_RATIO = [0, 0, 0.1, 0.01, 0.002, 0.001, 0.0005, 0.0002, 0.0001, 0.00005]


@lru_cache(maxsize=2048)
def _compute_threshold_cached(name: str, rank: int) -> int:
    """指定された result name と rank に対する abnormality 閾値を計算して返す
    - キャッシュに存在すればそれを返す
    - 存在しない場合は DB から計算してキャッシュする
    - ランク 3-10以外は 0 を返す

    Args:
        name: ResultName
        rank: ランク

    Returns:
        int: 計算された閾値
    """
    # ランク 3-10 以外は閾値なし
    if rank <= 2 or rank > len(RANK_RATIO):
        return 0

    # 指定された ResultName に対応する imageDB を取得
    settings = get_settings()
    engine = create_engine_readonly(
        settings.result_path(name).images_db(), poolclass=NullPool
    )

    with engine.connect() as conn:
        rank_ratio = RANK_RATIO[rank - 1]
        offset = conn.execute(
            select(func.cast(func.sum(RawResult.num_defects) * rank_ratio, Integer))
        ).scalar()
        threshold = conn.execute(
            select(Defect.abnormality)
            .order_by(desc(Defect.abnormality))
            .offset(offset)
            .limit(1)
        ).scalar()

    # 通常はありえないが、Results テーブルと Defect テーブルの不整合で
    # 値が取得できない場合は 0 を返す
    return threshold or 0


def _get_threshold_with_lock(name: str, rank: int) -> int:
    """キー (name, rank) ごとの Future を用いて異常度閾値を計算または待機する。

    - 既に (name, rank) に対する Future が存在する場合はその完了を待ち、
        結果を返す (例外が発生していれば伝搬する)。
    - 存在しない場合は新しい Future を作成してマップに格納し、
        値を計算して Future に結果 (または例外) を設定し、最後にマップから削除する。

    Args:
        name: ResultName
        rank: ランク

    Returns:
        int: 計算された閾値
    """
    key = (name, rank)

    # キャッシュ計算はロックを利用して並列実行を防ぐ
    with _LRU_COMPUTE_FUTURES_LOCK:
        existing = _LRU_COMPUTE_FUTURES.get(key)
        if existing is not None:
            # 別スレッドが計算中なので結果を待つ
            return existing.result()
        fut: Future = Future()
        _LRU_COMPUTE_FUTURES[key] = fut

    try:
        # Future を作成したスレッドのみが計算実行
        value = _compute_threshold_cached(name, rank)
    except Exception as exc:
        # 待機中の利用者へ例外を伝搬
        fut.set_exception(exc)
        raise
    else:
        fut.set_result(value)
        return value
    finally:
        # Future エントリを削除して無制限増加を防ぐ
        with _LRU_COMPUTE_FUTURES_LOCK:
            cur = _LRU_COMPUTE_FUTURES.get(key)
            if cur is fut:
                _LRU_COMPUTE_FUTURES.pop(key, None)


def get_abnormality_threshold_for_request(
    name: str,
    rank: int = Query(1),
) -> int:
    """指定された ResultName と rank に対する abnormality閾値を返す。

    - キャッシュに存在すればそれを返す。
    - 存在しない場合は DB から計算してキャッシュする。
    - 同一の (name, rank) に対し同時に複数スレッドが計算を行わないよう同期する。

    Args:
        name: ResultName (Images DB を識別するキー)
        rank: ランク (1-10)

    Returns:
        int: 計算された閾値
    """
    return _get_threshold_with_lock(name, rank)


DefectAbnormalityThresholdDep = Annotated[
    int, Depends(get_abnormality_threshold_for_request)
]


async def get_d2d_model_path(name: str, settings: SettingsDep):
    return settings.d2d_model_path(name)


D2DModelPathDep = Annotated[D2DModelPath, Depends(get_d2d_model_path)]


async def get_result_path(name: str, settings: SettingsDep):
    return settings.result_path(name)


ResultPathDep = Annotated[ResultPath, Depends(get_result_path)]


def get_result_record(result_path: ResultPathDep) -> ResultRecord:
    with open(result_path.record()) as f:
        return loads(f.read())


ResultRecordDep = Annotated[ResultRecord, Depends(get_result_record)]


async def get_tool_data_path(name: str, settings: SettingsDep):
    return settings.tool_data_path(name)


TOOLDataPathDep = Annotated[TOOLDataPath, Depends(get_tool_data_path)]


def get_tool_data_record(tool_data_path: TOOLDataPathDep) -> TOOLDataRecord:
    with open(tool_data_path.record()) as f:
        return loads(f.read())


TOOLDataRecordDep = Annotated[TOOLDataRecord, Depends(get_tool_data_record)]


@lru_cache
def _load_host_recipe(tool_data_path: str) -> HOSTRecipe:
    record = get_tool_data_record(TOOLDataPath(tool_data_path))
    return load_host_recipe(
        tool_data_path, record["class"], record["idw"], record["idp"]
    )


def get_host_recipe(tool_data_path: TOOLDataPathDep) -> HOSTRecipe:
    # キャッシュするため素のstrを使用する
    return _load_host_recipe(fspath(tool_data_path))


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


async def get_delete_queue_service() -> DeleteQueueService:
    """削除キュー管理サービス取得"""
    dq = DeleteQueueService()
    # 削除キューDB接続確認
    if not await dq._qm.isAvailable():
        logger.error("Failed to access the deletion information DB.")
        raise HTTPException(
            status_code=HTTPStatus.INTERNAL_SERVER_ERROR,
            detail={"error": "Failed to access the deletion information DB."},
        )
    return dq


DeleteQueueServiceDep = Annotated[DeleteQueueService, Depends(get_delete_queue_service)]


def get_dataset_job_registry() -> JobRegistry:
    """Dataset作成ジョブレジストリ取得"""
    return get_job_registry()


DatasetJobRegistryDep = Annotated[JobRegistry, Depends(get_dataset_job_registry)]


def get_dataset_manager() -> DatasetManager:
    """Datasetマネージャー取得"""
    settings = get_settings()
    return DatasetManager(settings.dataset_dir)


DatasetManagerDep = Annotated[DatasetManager, Depends(get_dataset_manager)]
