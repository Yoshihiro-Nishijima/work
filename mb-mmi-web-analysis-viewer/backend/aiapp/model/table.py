import pathlib
from pathlib import Path, PurePath
from typing import TypedDict

from sqlalchemy import (
    Connection,
    Engine,
    RowMapping,
    and_,
    delete,
    desc,
    func,
    or_,
    select,
    text,
    update,
)
from sqlalchemy.dialects.sqlite import insert
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import (
    DeclarativeBase,
    Mapped,
    MappedAsDataclass,
    Session,
    mapped_column,
)

import aiapp.model.cli_log as cli_log
from aiapp.model.deleted_model_list import GenerationItem
from aiapp.model.model_state import ModelState
from aiapp.model.path import TrainingDataPath, get_generation_info_from_path
from aiapp.path import AiAppPath
from mbmmi.db import create_engine_readwrite
from mbmmi.db.query import (
    SearchModel,
    searchAndCount,
)
from mbmmi.env import Settings, get_settings
from mbmmi.training.parameter.request_training import TrainingType
from mbmmi.training.parameter.user import read_user_parameter_json
from mbmmi.training.training_model import TrainingModelPage
from mbmmi.util.async_shutils import read_json


class Base(MappedAsDataclass, DeclarativeBase):
    pass


class Model(Base):
    __tablename__ = "Models"

    model_name: Mapped[str] = mapped_column("modelName", primary_key=True)
    generation_name: Mapped[str] = mapped_column("generationName", primary_key=True)
    type: Mapped[str] = mapped_column("type")
    dir_path: Mapped[str] = mapped_column("dirPath", unique=True)
    execution_date: Mapped[int] = mapped_column("executionDate")
    status: Mapped[int] = mapped_column("status")
    job_type: Mapped[str] = mapped_column("jobType")
    process_time: Mapped[int] = mapped_column("processTime")
    error: Mapped[str | None] = mapped_column("error")
    image_num: Mapped[int] = mapped_column("imageNum")
    recipe: Mapped[str] = mapped_column("recipe")
    result_name: Mapped[int] = mapped_column("resultName")


class ModelLock(Base):
    __tablename__ = "ModelLocks"

    model_name: Mapped[str] = mapped_column("modelName", primary_key=True)
    lock: Mapped[int] = mapped_column("lock", default=0)


class ModelView(Base):
    __tablename__ = "ModelView"

    model_name: Mapped[str] = mapped_column("modelName", primary_key=True)
    generation_name: Mapped[str] = mapped_column("generationName", primary_key=True)
    type: Mapped[str] = mapped_column("type")
    execution_date: Mapped[int] = mapped_column("executionDate")
    dir_path: Mapped[str] = mapped_column("dirPath")
    lock: Mapped[int] = mapped_column("lock")
    status: Mapped[int] = mapped_column("status")
    job_type: Mapped[str] = mapped_column("jobType")
    process_time: Mapped[int] = mapped_column("processTime")
    error: Mapped[str] = mapped_column("error")
    image_num: Mapped[int] = mapped_column("imageNum")
    recipe: Mapped[str] = mapped_column("recipe")
    result_name: Mapped[int] = mapped_column("resultName")


LatestTrainingModelRecord = TypedDict(
    "LatestTrainingModelRecord",
    {"modelName": str, "generationDirPath": str},
)

ModelRecord = TypedDict(
    "ModelRecord",
    {
        "modelName": str,
        "generationName": str,
        "type": str,
    },
)


def _create_views(engine: Engine):
    """ビュー作成

    modelViewを作成する

    Args:
        engine (Engine): DBエンジン
    """
    model_view_def = select(
        Model.model_name.label("modelName"),
        Model.generation_name.label("generationName"),
        Model.type.label("type"),
        Model.execution_date.label("executionDate"),
        Model.dir_path.label("dirPath"),
        ModelLock.lock.label("lock"),
        Model.status.label("status"),
        Model.job_type.label("jobType"),
        Model.process_time.label("processTime"),
        Model.error.label("error"),
        Model.image_num.label("imageNum"),
        Model.recipe.label("recipe"),
        Model.result_name.label("resultName"),
    ).join(Model, Model.model_name == ModelLock.model_name)

    with Session(engine) as session:
        try:
            session.execute(
                text(f"CREATE VIEW '{ModelView.__tablename__}' AS {model_view_def}")
            )
            session.commit()

        except SQLAlchemyError:
            session.rollback()
            raise


def init_model_db(settings: Settings):
    """モデルDB初期化

    DBファイルを削除、再作成する。

    Args:
        setting (Settings): APP設定
    """
    model_db_path = pathlib.Path(
        TrainingDataPath(settings.training_data_dir).model_db_path()
    )
    model_db_path.unlink(missing_ok=True)

    engine = create_engine_readwrite(model_db_path)
    # ModelView は View であるため、作成対象テーブルに含めない
    Base.metadata.create_all(bind=engine, tables=[Model.__table__, ModelLock.__table__])
    _create_views(engine)


async def add_model(conn: Connection, generation_path: str, is_exist: bool = False):
    """ディレクトリを指定してモデルをDBに追加

    Args:
        conn (Connection): モデルDBへの接続
        generation_path (str): 世代まで含めたモデルディレクトリのパス
        is_exists (boolean): 既存のモデル追加時はTrue
    """
    (training_type, model_name, generation, model_path, execution_date) = (
        get_generation_info_from_path(generation_path)
    )

    # result_name は user_param.jsonから取得
    user_parameter = await read_user_parameter_json(
        PurePath(generation_path) / "user_param.json"
    )

    # job_type, recipeは record.jsonから取得
    settings = get_settings()
    result_path = settings.result_path(user_parameter.result_name)
    record_json = await read_json(Path(result_path.record()))

    # imageNum は image_id_list.jsonから取得
    image_id_list_json = await read_json(Path(generation_path) / "image_id_list.json")

    status = 0
    process_time = 0
    message = ""

    # 既存モデル復元時は、ログファイルからprocess_time, message, statusを取得する
    if is_exist:
        _, process_time, message, status = await cli_log.read_cli_log(
            AiAppPath(generation_path).cli_log_path()
        )

    try:
        conn.execute(
            insert(Model).values(
                modelName=model_name,
                generationName=generation,
                type=training_type,
                dirPath=generation_path,
                executionDate=execution_date,
                status=status,
                jobType=record_json["jobType"],
                processTime=process_time if process_time else 0,
                error=message,
                imageNum=len(image_id_list_json["image_id_list"]),
                recipe=record_json["recipe"],
                resultName=user_parameter.result_name,
            )
        )
        conn.execute(
            insert(ModelLock)
            .values(modelName=model_name)
            .on_conflict_do_nothing(
                index_elements=[ModelLock.model_name],
            )
        )

        conn.commit()

    except SQLAlchemyError:
        conn.rollback()
        raise


def get_deletable_models(
    conn: Connection, target_list: list[GenerationItem]
) -> tuple[list[ModelRecord]]:
    """削除可能なモデルの一覧を取得する

    Args:
        conn (Connection): モデルDBへの接続
        target_list (list[GenerationItem]): モデル名リスト

    Results:
        tuple[list[ModelRecord]:
            削除可能なモデル名リスト, 削除可能な世代名リスト,
            ロックされたモデル名リスト, ロックされた世代名リスト
    """

    model_cond = [
        target.modelName for target in target_list if target.generationName == ""
    ]

    deletable_model_result = []
    locked_model_result = []
    if model_cond:
        deletable_model_result = [
            ModelRecord(
                type=record["type"], modelName=record["modelName"], generationName=""
            )
            for record in conn.execute(
                select(ModelView.model_name, ModelView.type)
                .where(
                    and_(
                        ModelView.lock == 0,
                        ModelView.model_name.in_(model_cond),
                    )
                )
                .distinct()
            ).mappings()
        ]

        locked_model_result = [
            ModelRecord(
                type=record["type"], modelName=record["modelName"], generationName=""
            )
            for record in conn.execute(
                select(ModelView.model_name, ModelView.type)
                .where(
                    and_(
                        ModelView.lock > 0,
                        ModelView.model_name.in_(model_cond),
                    )
                )
                .distinct()
            ).mappings()
        ]

    generation_cond = [
        and_(
            ModelView.model_name == target.modelName,
            ModelView.generation_name == target.generationName,
        )
        for target in target_list
        if target.generationName != ""
    ]

    deletable_generation_result = []
    locked_generation_result = []
    if generation_cond:
        deletable_generation_result = [
            ModelRecord(
                type=record["type"],
                modelName=record["modelName"],
                generationName=record["generationName"],
            )
            for record in conn.execute(
                select(ModelView.model_name, ModelView.type, ModelView.generation_name)
                .where(and_(ModelView.lock == 0, or_(*generation_cond)))
                .distinct()
            ).mappings()
        ]
        locked_generation_result = [
            ModelRecord(
                type=record["type"],
                modelName=record["modelName"],
                generationName=record["generationName"],
            )
            for record in conn.execute(
                select(ModelView.model_name, ModelView.type, ModelView.generation_name)
                .where(and_(ModelView.lock > 0, or_(*generation_cond)))
                .distinct()
            ).mappings()
        ]

    return (
        deletable_model_result,
        deletable_generation_result,
        locked_model_result,
        locked_generation_result,
    )


_total = 0


def _remove_total(row):
    global _total
    row_dict = dict(row)
    _total = row_dict.pop("total")
    return row_dict


def _get_generations(
    conn: Connection,
    search_model: SearchModel,
) -> TrainingModelPage:
    """条件に一致するモデル・世代を取得

    Args:
        conn (Connection): モデルDBへの接続
        search_model (SearchModel): 検索条件

    Returns:
        TrainingModelPage: 検索結果

    """

    search_stmt, count_stmt = searchAndCount(ModelView.__table__, search_model)
    trainings = [dict(row) for row in conn.execute(search_stmt).mappings()]
    total: int = conn.execute(count_stmt).scalar_one()
    return TrainingModelPage(total=total, trainings=trainings)


def get_generations(
    conn: Connection,
    search_model: SearchModel,
) -> TrainingModelPage:
    """条件に一致するモデル・世代を取得

    Args:
        conn (Connection): モデルDBへの接続
        search_model (SearchModel): 検索条件

    Returns:
        TrainingModelPage: 検索結果
    """
    return _get_generations(conn, search_model)


def _get_latest_generations(
    conn: Connection, search_model: SearchModel, training_type: TrainingType
) -> TrainingModelPage:
    """最新の世代を取得(内部関数)

    Args:
        conn (Connection): モデルDBへの接続
        search_model (SearchModel): 検索条件
        training_type (TrainingType): トレーニングタイプ

    Returns:
        TrainingModelPage: 検索結果
    """
    max_stmt = (
        select(
            ModelView.model_name.label("modelName"),
            func.max(ModelView.execution_date).label("maxDate"),
        )
        .where(
            and_(
                ModelView.status != ModelState.QUEUED,
                ModelView.status != ModelState.PROCESSING,
                ModelView.type == training_type,
            )
        )
        .group_by(ModelView.model_name)
        .subquery()
    )

    sub_stmt = (
        select(ModelView.__table__)
        .join(
            max_stmt,
            and_(
                ModelView.model_name == max_stmt.c.modelName,
                ModelView.execution_date == max_stmt.c.maxDate,
            ),
        )
        .subquery()
    )

    search_stmt, count_stmt = searchAndCount(sub_stmt, search_model)
    trainings = [dict(row) for row in conn.execute(search_stmt).mappings()]
    total: int = conn.execute(count_stmt).scalar_one()
    return TrainingModelPage(total=total, trainings=trainings)


def get_d2d_latest_generations(
    conn: Connection,
    search_model: SearchModel,
) -> TrainingModelPage:
    """D2Dについて最新の世代を取得

    Args:
        conn (Connection): モデルDBへの接続
        search_model (SearchModel): 検索条件

    Returns:
        TrainingModelPage: 検索結果
    """
    return _get_latest_generations(conn, search_model, "D2D")


def get_d2db_latest_generations(
    conn: Connection,
    search_model: SearchModel,
) -> TrainingModelPage:
    """D2DBについて最新の世代を取得

    Args:
        conn (Connection): モデルDBへの接続
        search_model (SearchModel): 検索条件

    Returns:
        TrainingModelPage: 検索結果
    """
    return _get_latest_generations(conn, search_model, "D2DB")


def lock_model(conn: Connection, model_name: str):
    """指定のモデルをロックする

    Args:
        conn (Connection): モデルDBへの接続
        model_name (str): モデル名
    """
    try:
        conn.execute(
            update(ModelLock)
            .where(ModelLock.model_name == model_name)
            .values(lock=ModelLock.lock + 1)
        )
        conn.commit()

    except SQLAlchemyError:
        conn.rollback()
        raise


def unlock_model(conn: Connection, model_name: str):
    """指定のモデルをロック解除する

    Args:
        conn (Connection): モデルDBへの接続
        model_name (str): モデル名
    """
    try:
        conn.execute(
            update(ModelLock)
            .where(ModelLock.model_name == model_name)
            .values(lock=func.max(ModelLock.lock - 1, 0))
        )
        conn.commit()

    except SQLAlchemyError:
        conn.rollback()
        raise


def _get_model(conn: Connection, model_name: str) -> RowMapping | None:
    """指定のモデルを取得する

    Args:
        conn (Connection): モデルDBへの接続
        model_name (str): モデル名

    Returns:
        RowMapping | None: モデル
    """
    return (
        conn.execute(
            select(ModelView)
            .where(ModelView.model_name == model_name)
            .order_by(desc(ModelView.execution_date))
            .limit(1)
        )
        .mappings()
        .one_or_none()
    )


def _count_generation(conn: Connection, model_name: str) -> int:
    """指定のモデルに含まれる世代の数を取得する

    Args:
        conn (Connection): モデルDBへの接続
        model_name (str): モデル名

    Returns:
        int: 世代数
    """
    return conn.execute(
        select(func.count()).select_from(Model).where(Model.model_name == model_name)
    ).scalar()


def delete_model(conn: Connection, model_name: str) -> bool:
    """指定のモデルを削除する

    Args:
        conn (Connection): モデルDBへの接続
        model_name (str): モデル名

    Returns:
        bool:
            削除成功ならばTrue
            ロックされているため削除失敗ならばFalse
    """
    try:
        model = _get_model(conn, model_name)

        if model is None:
            return True
        if model["lock"] > 0:
            return False

        conn.execute(delete(Model).where(Model.model_name == model_name))
        conn.execute(delete(ModelLock).where(ModelLock.model_name == model_name))
        conn.commit()

    except SQLAlchemyError:
        conn.rollback()
        raise

    return True


def delete_generation(conn: Connection, model_name: str, generation_name: str) -> bool:
    """指定のモデルの世代を削除する

    Modelにレコードがなくなれば、ModelLockも併せて削除する

    Args:
        conn (Connection): モデルDBへの接続
        model_name (str): モデル名
        generation_name (str): 世代名

    Returns:
        bool:
            削除成功ならばTrue
            ロックされているため削除失敗ならばFalse
    """
    try:
        model = _get_model(conn, model_name)
        if model is None:
            return True
        if model["lock"] > 0:
            return False

        conn.execute(
            delete(Model).where(
                and_(
                    Model.model_name == model_name,
                    Model.generation_name == generation_name,
                )
            )
        )
        if _count_generation(conn, model_name) == 0:
            conn.execute(delete(ModelLock).where(ModelLock.model_name == model_name))
        conn.commit()

    except SQLAlchemyError:
        conn.rollback()
        raise

    return True


def set_model_to_processing(
    conn: Connection, model_name: str, generation_name: str, execution_date: int
):
    """指定のモデルを実行中に更新する

    Args:
        conn (Connection): モデルDBへの接続
        model_name (str): モデル名
        generation_name (str): 世代名
        execution_date (int): 開始時間
    """
    try:
        conn.execute(
            update(Model)
            .where(
                and_(
                    Model.model_name == model_name,
                    Model.generation_name == generation_name,
                )
            )
            .values(status=ModelState.PROCESSING, execution_date=execution_date)
        )
        conn.commit()

    except SQLAlchemyError:
        conn.rollback()
        raise


def set_model_to_finished(
    conn: Connection, model_name: str, generation_name: str, process_time: int
):
    """指定のモデルを正常終了に更新する

    Args:
        conn (Connection): モデルDBへの接続
        model_name (str): モデル名
        generation_name (str): 世代名
        process_time (int): 処理時間
    """
    try:
        conn.execute(
            update(Model)
            .where(
                and_(
                    Model.model_name == model_name,
                    Model.generation_name == generation_name,
                )
            )
            .values(status=ModelState.FINISHED, process_time=process_time)
        )
        conn.commit()

    except SQLAlchemyError:
        conn.rollback()
        raise


def set_model_to_error(
    conn: Connection,
    model_name: str,
    generation_name: str,
    process_time: int,
    error: str,
    execution_date: int = 0,
):
    """指定のモデルを異常終了に更新する

    Args:
        conn (Connection): モデルDBへの接続
        model_name (str): モデル名
        generation_name (str): 世代名
        process_time (int): 処理時間
        error (str): エラーメッセージ
        execution_date (int): 開始時間
    """
    try:
        where_stmt = update(Model).where(
            and_(
                Model.model_name == model_name,
                Model.generation_name == generation_name,
            )
        )
        if execution_date:
            stmt = where_stmt.values(
                status=ModelState.ERROR,
                process_time=process_time,
                error=error,
                execution_date=execution_date,
            )
        else:
            stmt = where_stmt.values(
                status=ModelState.ERROR, process_time=process_time, error=error
            )

        conn.execute(stmt)
        conn.commit()

    except SQLAlchemyError:
        conn.rollback()
        raise


def set_model_to_cancel(
    conn: Connection,
    model_name: str,
    generation_name: str,
    process_time: int,
    error: str,
):
    """指定のモデルをキャンセルに更新する

    Args:
        conn (Connection): モデルDBへの接続
        model_name (str): モデル名
        generation_name (str): 世代名
        process_time (int): 処理時間
        error (str): エラーメッセージ
    """
    try:
        conn.execute(
            update(Model)
            .where(
                and_(
                    Model.model_name == model_name,
                    Model.generation_name == generation_name,
                )
            )
            .values(status=ModelState.CANCEL, process_time=process_time, error=error)
        )
        conn.commit()

    except SQLAlchemyError:
        conn.rollback()
        raise
