import logging
from enum import IntEnum, StrEnum
from pathlib import Path
from typing import Literal

import orjson
from sqlalchemy import Connection, Integer, delete, or_, select, text, tuple_
from sqlalchemy.dialects.sqlite import insert
from sqlalchemy.orm import Mapped, Session, mapped_column

from mbmmi.db import create_engine_readwrite, data
from mbmmi.env import Settings
from mbmmi.model.record import ModelRecord

# ADCモデル管理DB用テーブル定義
# env.py#Settings.model_db  (~/mb/master/model.db)

logger = logging.getLogger(__name__)


class ModelType(StrEnum):
    ADC = "ADC"
    TrainableD2D = "Trainable D2D"
    TrainableD2DB = "Trainable D2DB"


class Status(IntEnum):
    QUEUED = 0
    PROCESSING = 1
    SUCCESS = 2
    ERROR = 3
    CANCELED = 4


class Model(data.Base):
    """ADCモデル管理用テーブル."""

    __tablename__ = "Models"

    # モデル名
    model_name: Mapped[str] = mapped_column("modelName", primary_key=True)
    # モデルタイプ
    type: Mapped[
        Literal[ModelType.ADC, ModelType.TrainableD2D, ModelType.TrainableD2DB]
    ] = mapped_column("type", primary_key=True)
    # モデル作成日時(Epoch秒)
    created_date: Mapped[int] = mapped_column("createdDate")
    # 紐付けDataset名
    dataset_name: Mapped[str] = mapped_column("datasetName")
    # Dataset最終更新日時(Epoch秒)
    last_modified_date: Mapped[int] = mapped_column("lastModifiedDate")
    # モデル状態
    status: Mapped[Status] = mapped_column("status", Integer)


def init_model_db(settings: Settings) -> int:
    """Model DB を初期化する.

    既存の model.db を保持し、record.json から UPSERT で更新する.
    パターン: adc_model_path/{model_name}/record.json (ADC タイプのみ)

    Args:
        settings: Settings インスタンス

    Returns:
        読み込んだレコード件数
    """
    model_db_path = Path(settings.model_db)
    logger.info("[InitializingModelDB] %s", model_db_path)

    # DBを作成（既存の場合は何もしない）
    engine = create_engine_readwrite(model_db_path)
    data.Base.metadata.create_all(bind=engine, tables=[Model.__table__])

    # record.json を探索
    adc_model_dir = Path(settings.adc_model_path())
    record_count = 0
    scanned_keys: set[tuple[str, str]] = set()

    # adc_model_path/{model_name}/record.json を探索
    try:
        with engine.begin() as conn:
            for model_dir in adc_model_dir.iterdir():
                if not model_dir.is_dir():
                    continue

                record_path = model_dir / "record.json"
                record = ModelRecord.read(record_path)
                if record is None:
                    logger.warning(
                        "[InitializingModelDB] Record file missing: %s",
                        record_path,
                    )

                    # DB にレコードがあるならファイルを再作成する
                    if not _recreate_record_from_db(conn, model_dir, record_path):
                        continue
                else:
                    # DB に UPSERT
                    upsert_model_from_record(conn, record)

                scanned_keys.add((model_dir.name, "ADC"))
                record_count += 1

            # スキャン結果に基づいて孤立レコードを削除
            logger.info(
                "[InitializingModelDB] Scanned directories: %d", len(scanned_keys)
            )
            if scanned_keys:
                # DELETE WHERE (modelName, type) NOT IN (...)
                # 複合キーペアで正確に判定
                result = conn.execute(
                    delete(Model).where(
                        tuple_(Model.model_name, Model.type).notin_(scanned_keys)
                    )
                )
                logger.info(
                    "[InitializingModelDB] Deleted orphaned records: %d",
                    result.rowcount,
                )
            else:
                # スキャンで何も見つからなかった場合は全削除
                logger.warning(
                    "[InitializingModelDB] No directories found, deleting all records"
                )
                conn.execute(delete(Model))
    except FileNotFoundError:
        logger.info("[InitializingModelDB] Model directory missing: %s", adc_model_dir)
        return record_count

    try:
        with engine.connect() as conn:
            conn.execute(text("VACUUM"))
    except Exception:
        logger.exception("[InitializingModelDB] VACUUM failed")

    logger.info(
        "[InitializingModelDB] Model DB initialized with %s records", record_count
    )
    return record_count


def upsert_model_from_record(conn: Connection, record: ModelRecord) -> None:
    """record.json から Model レコードを DB に UPSERT する.

    複合キー (modelName, type) で競合判定。
    変更があった場合（いずれかのフィールドが異なる）のみ更新。
    変更を検出した場合はすべてのフィールドを更新。

    Args:
        conn: DB 接続
        record: ModelRecord インスタンス
    """
    stmt = insert(Model).values(
        {
            "modelName": record.model_name,
            "type": record.type,
            "createdDate": record.created_date,
            "datasetName": record.dataset_name,
            "lastModifiedDate": record.last_modified_date,
            "status": int(record.status),
        }
    )
    excluded = stmt.excluded

    conn.execute(
        stmt.on_conflict_do_update(
            [Model.model_name, Model.type],
            set_={
                "createdDate": excluded["createdDate"],
                "datasetName": excluded["datasetName"],
                "lastModifiedDate": excluded["lastModifiedDate"],
                "status": excluded["status"],
            },
            where=or_(
                Model.created_date != excluded["createdDate"],
                Model.dataset_name != excluded["datasetName"],
                Model.last_modified_date != excluded["lastModifiedDate"],
                Model.status != excluded["status"],
            ),
        )
    )


def _recreate_record_from_db(
    conn: Connection, model_dir: Path, record_path: Path
) -> bool:
    """DB の Model レコードから record.json を再作成する。作成に成功したら True を返す。"""
    try:
        with Session(conn) as session:
            model = session.scalar(
                select(Model).where(
                    Model.model_name == model_dir.name,
                    Model.type == ModelType.ADC,
                )
            )
    except Exception:
        logger.exception(
            "[InitializingModelDB] DB lookup failed for missing record: %s",
            model_dir.name,
        )
        return False

    if model is None:
        return False

    try:
        payload = orjson.dumps(
            ModelRecord.from_model(model).to_dict(), option=orjson.OPT_INDENT_2
        )

        try:
            with record_path.open("xb") as f:
                f.write(payload)
        except FileExistsError:
            logger.warning(
                "[InitializingModelDB] Record file already exists (race): %s",
                record_path,
            )
        else:
            logger.info(
                "[InitializingModelDB] Recreated missing record file: %s",
                record_path,
            )
        return True
    except Exception:
        logger.exception(
            "[InitializingModelDB] Failed to recreate record file: %s",
            record_path,
        )
        return False
