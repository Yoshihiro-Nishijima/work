import logging
from enum import IntEnum
from pathlib import Path
from typing import Literal

from sqlalchemy.orm import Mapped, mapped_column

from mbmmi.tool_data.table import TOOLData

from ..db import create_engine_readwrite, data
from ..recipe import JobType

logger = logging.getLogger(__name__)


class Status(IntEnum):
    SUCCESS = 0
    ERROR = 1
    CANCELED = 2


class Result(data.Base):
    __tablename__ = "Results"

    name: Mapped[str] = mapped_column(nullable=False, primary_key=True)
    tool_data: Mapped[str] = mapped_column("toolData", nullable=False)
    status: Mapped[int] = mapped_column(nullable=False)  # enum Status
    execution_date: Mapped[int] = mapped_column("executionDate", nullable=False)
    re_executed: Mapped[int] = mapped_column("reExecuted", nullable=False)
    class_: Mapped[str] = mapped_column("class", nullable=False)
    idw: Mapped[str] = mapped_column(nullable=False)
    idp: Mapped[str] = mapped_column(nullable=False)
    recipe: Mapped[str] = mapped_column(nullable=False)
    port: Mapped[str] = mapped_column(nullable=False)
    slot_no: Mapped[int] = mapped_column("slotNo", nullable=False)
    lot_id: Mapped[str] = mapped_column("lotID", nullable=False)
    process_id: Mapped[str] = mapped_column("processID", nullable=False)
    job_type: Mapped[
        Literal[
            JobType.CAMERA,
            JobType.MATCHING,
            JobType.TRAINABLE_D2DB,
            JobType.TRAINABLE_D2D,
            JobType.D2D,
            JobType.C2C,
        ]
    ] = mapped_column("jobType", nullable=False)
    operator: Mapped[str] = mapped_column(nullable=False)
    num_images: Mapped[int] = mapped_column("imageNum", nullable=False)
    has_design: Mapped[int] = mapped_column("hasDesign", nullable=False)
    disk_size: Mapped[int] = mapped_column("diskSize", nullable=False)
    is_locked: Mapped[int] = mapped_column("isLocked", nullable=False)
    comment: Mapped[str] = mapped_column(default="", nullable=False)
    process_time: Mapped[int | None] = mapped_column("processTime", default=None)
    error: Mapped[str | None] = mapped_column(default=None)


def init_data_db(db_path: Path) -> None:
    """Data DB 初期化
    - Result, ToolData テーブルがなければ作成

    """
    # DB保存先ディレクトリを作成
    db_path.parent.mkdir(parents=True, exist_ok=True)

    # DBとDesignInfoテーブルを作成する
    engine = create_engine_readwrite(db_path)
    data.Base.metadata.create_all(
        bind=engine, tables=[Result.__table__, TOOLData.__table__]
    )

    logger.info(f"[Initialized DataDB] {db_path}")
    return None
