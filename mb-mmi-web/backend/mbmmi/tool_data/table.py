from sqlalchemy.orm import Mapped, mapped_column

from ..db import data


class TOOLData(data.Base):
    __tablename__ = "ToolData"

    name: Mapped[str] = mapped_column(nullable=False, primary_key=True)
    execution_date: Mapped[int] = mapped_column("executionDate", nullable=False)
    class_: Mapped[str] = mapped_column("class", nullable=False)
    idw: Mapped[str] = mapped_column(nullable=False)
    idp: Mapped[str] = mapped_column(nullable=False)
    recipe: Mapped[str] = mapped_column(nullable=False)
    port: Mapped[str] = mapped_column(nullable=False)
    slot_no: Mapped[int] = mapped_column("slotNo", nullable=False)
    lot_id: Mapped[str] = mapped_column("lotID", nullable=False)
    process_id: Mapped[str] = mapped_column("processID", nullable=False)
    operator: Mapped[str] = mapped_column(nullable=False)
    num_images: Mapped[int] = mapped_column("imageNum", nullable=False)
    disk_size: Mapped[int] = mapped_column("diskSize", nullable=False)
    is_locked: Mapped[int] = mapped_column("isLocked", nullable=False)
    comment: Mapped[str] = mapped_column(default="", nullable=False)
