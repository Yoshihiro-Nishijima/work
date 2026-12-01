import logging
from collections.abc import Mapping, Sequence
from enum import StrEnum
from pathlib import Path

from sqlalchemy import Connection, or_, select
from sqlalchemy.dialects.sqlite import insert
from sqlalchemy.orm import DeclarativeBase, Mapped, MappedAsDataclass, mapped_column

from mbmmi.db import create_engine_readwrite

logger = logging.getLogger(__name__)


class Base(MappedAsDataclass, DeclarativeBase):
    pass


class Status(StrEnum):
    WAIT = "Wait"
    IMPORTING = "Importing"
    IMPORTED = "Imported"
    ERROR = "Error"


class DesignInfo(Base):
    __tablename__ = "DesignInfo"

    name: Mapped[str] = mapped_column(nullable=False, primary_key=True)
    file_type: Mapped[str] = mapped_column("fileType", default="", nullable=False)
    import_date: Mapped[int] = mapped_column("importDate", default=0, nullable=False)
    status: Mapped[str] = mapped_column(default="", nullable=False)
    cell_num: Mapped[int] = mapped_column("cellNum", default=0, nullable=False)
    layer_num: Mapped[int] = mapped_column("layerNum", default=0, nullable=False)
    layer_datatype_csv: Mapped[str] = mapped_column(
        "layerDatatypeCsv", default="", nullable=False
    )


def list_imported_design_names(
    conn: Connection, q: str | None, *, limit: int = 1000
) -> Sequence[str]:
    c = DesignInfo.__table__.c
    name = c.name

    return (
        conn.execute(
            (
                select(name).where(name.istartswith(q, autoescape=True))
                if q
                else select(name)
            )
            .where(c.status.startswith("import"))
            .order_by(name)
            .limit(limit)
        )
        .scalars()
        .all()
    )


def upsert_designs(conn: Connection, designs: Mapping | Sequence) -> None:
    stmt = insert(DesignInfo).values(designs)
    excluded = stmt.excluded

    conn.execute(
        stmt.on_conflict_do_update(
            [DesignInfo.name],
            set_={
                "fileType": excluded["fileType"],
                "importDate": excluded["importDate"],
                "status": excluded["status"],
                "cellNum": excluded["cellNum"],
                "layerNum": excluded["layerNum"],
                "layerDatatypeCsv": excluded["layerDatatypeCsv"],
            },
            where=or_(
                DesignInfo.status != excluded["status"],
                DesignInfo.file_type != excluded["fileType"],
                DesignInfo.import_date != excluded["importDate"],
            ),
        )
    )


def init_design_db(db_path: Path) -> None:
    """Design DB 初期化
    - DesignInfo テーブルがなければ作成

    """
    # DB保存先ディレクトリを作成
    db_path.parent.mkdir(parents=True, exist_ok=True)

    # DBとDesignInfoテーブルを作成する
    engine = create_engine_readwrite(db_path)
    Base.metadata.create_all(bind=engine, tables=[DesignInfo.__table__])

    logger.info(f"[Initialized DesignDB] {db_path}")
    return None
