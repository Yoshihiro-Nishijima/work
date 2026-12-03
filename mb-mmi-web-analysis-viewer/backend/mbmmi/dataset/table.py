import logging
from enum import StrEnum
from pathlib import Path
from typing import Literal

import orjson
from sqlalchemy import Connection, delete, or_, select, text, tuple_
from sqlalchemy.dialects.sqlite import insert
from sqlalchemy.orm import Mapped, Session, mapped_column

from mbmmi.dataset.record import DatasetRecord
from mbmmi.db import create_engine_readwrite, data
from mbmmi.env import Settings

# Dataset管理DB用テーブル定義
# env.py#Settings.dataset_db  (~/mb/master/dataset.db)

logger = logging.getLogger(__name__)


class DatasetType(StrEnum):
    ADC = "ADC"
    TrainableD2D = "Trainable D2D"
    TrainableD2DB = "Trainable D2DB"


class Dataset(data.Base):
    """Dataset管理用テーブル."""

    __tablename__ = "Datasets"

    dataset_name: Mapped[str] = mapped_column("datasetName", primary_key=True)
    dataset_type: Mapped[
        Literal[DatasetType.ADC, DatasetType.TrainableD2D, DatasetType.TrainableD2DB]
    ] = mapped_column("datasetType", primary_key=True)
    created_date: Mapped[int] = mapped_column("createdDate")
    last_modified_date: Mapped[int] = mapped_column("lastModifiedDate")


def init_dataset_db(settings: Settings) -> int:
    """Dataset DB を初期化する.

    既存の dataset.db を保持し、record.json から UPSERT で更新する.
    パターン: dataset_dir/{type}/{name}/record.json

    Args:
        settings: Settings インスタンス

    Returns:
        読み込んだレコード件数
    """
    dataset_db_path = Path(settings.dataset_db)
    logger.info("[InitializingDatasetDB] %s", dataset_db_path)

    # DBを作成（既存の場合は何もしない）
    engine = create_engine_readwrite(dataset_db_path)
    data.Base.metadata.create_all(bind=engine, tables=[Dataset.__table__])

    # record.json を探索
    dataset_dir = Path(settings.dataset_dir)
    record_count = 0
    scanned_keys: set[tuple[str, str]] = set()

    # dataset_dir/{type}/{name}/record.json を探索
    try:
        with engine.begin() as conn:
            for type_dir in dataset_dir.iterdir():
                if not type_dir.is_dir():
                    continue

                for name_dir in type_dir.iterdir():
                    if not name_dir.is_dir():
                        continue

                    record_path = name_dir / "record.json"
                    record = DatasetRecord.read(record_path)
                    if record is None:
                        logger.warning(
                            "[InitializingDatasetDB] Record file missing: %s",
                            record_path,
                        )
                        # record.json が無ければ DB にレコードがあればファイルを再作成
                        if not _recreate_record_from_db(
                            conn, name_dir, type_dir.name, record_path
                        ):
                            continue
                    else:
                        # DB に UPSERT
                        upsert_dataset_from_record(conn, record)

                    scanned_keys.add((name_dir.name, type_dir.name))
                    record_count += 1

            # スキャン結果に基づいて孤立レコードを削除
            logger.info(
                "[InitializingDatasetDB] Scanned directories: %d", len(scanned_keys)
            )
            if scanned_keys:
                # DELETE WHERE (datasetName, datasetType) NOT IN (...)
                # 複合キーペアで正確に判定
                result = conn.execute(
                    delete(Dataset).where(
                        tuple_(Dataset.dataset_name, Dataset.dataset_type).notin_(
                            scanned_keys
                        )
                    )
                )
                logger.info(
                    "[InitializingDatasetDB] Deleted orphaned records: %d",
                    result.rowcount,
                )
            else:
                # スキャンで何も見つからなかった場合は全削除
                logger.warning(
                    "[InitializingDatasetDB] No directories found, deleting all records"
                )
                conn.execute(delete(Dataset))
    except FileNotFoundError:
        logger.info(
            "[InitializingDatasetDB] Dataset directory missing: %s", dataset_dir
        )
        return record_count

    try:
        with engine.connect() as conn:
            conn.execute(text("VACUUM"))
    except Exception:
        logger.exception("[InitializingDatasetDB] VACUUM failed")

    logger.info(
        "[InitializingDatasetDB] Dataset DB initialized with %s records", record_count
    )
    return record_count


def upsert_dataset_from_record(conn: Connection, record: DatasetRecord) -> None:
    """record.json から Dataset レコードを DB に UPSERT する.

    複合キー (datasetName, datasetType) で競合判定。
    変更があった場合 (createdDate または lastModifiedDate が異なる) のみ更新。
    変更を検出した場合は両方のフィールドを更新。

    Args:
        conn: DB 接続
        record: DatasetRecord インスタンス
    """
    stmt = insert(Dataset).values(
        {
            "datasetName": record.dataset_name,
            "datasetType": record.dataset_type,
            "createdDate": record.created_date,
            "lastModifiedDate": record.last_modified_date,
        }
    )
    excluded = stmt.excluded

    conn.execute(
        stmt.on_conflict_do_update(
            [Dataset.dataset_name, Dataset.dataset_type],
            set_={
                "createdDate": excluded["createdDate"],
                "lastModifiedDate": excluded["lastModifiedDate"],
            },
            where=or_(
                Dataset.created_date != excluded["createdDate"],
                Dataset.last_modified_date != excluded["lastModifiedDate"],
            ),
        )
    )


def _recreate_record_from_db(
    conn: Connection, name_dir: Path, type_name: str, record_path: Path
) -> bool:
    """DB の Dataset レコードから record.json を再作成する。作成に成功したら True を返す。"""
    try:
        with Session(conn) as session:
            dataset = session.scalar(
                select(Dataset).where(
                    Dataset.dataset_name == name_dir.name,
                    Dataset.dataset_type == type_name,
                )
            )
    except Exception:
        logger.exception(
            "[InitializingDatasetDB] DB lookup failed for missing record: %s",
            name_dir.name,
        )
        return False

    if dataset is None:
        return False

    try:
        payload = orjson.dumps(
            DatasetRecord.from_dataset(dataset).to_dict(), option=orjson.OPT_INDENT_2
        )

        try:
            with record_path.open("xb") as f:
                f.write(payload)
        except FileExistsError:
            logger.warning(
                "[InitializingDatasetDB] Record file already exists (race): %s",
                record_path,
            )
        else:
            logger.info(
                "[InitializingDatasetDB] Recreated missing record file: %s",
                record_path,
            )
        return True
    except Exception:
        logger.exception(
            "[InitializingDatasetDB] Failed to recreate record file: %s",
            record_path,
        )
        return False
