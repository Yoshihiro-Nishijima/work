from collections.abc import Sequence

from sqlalchemy import JSON, PrimaryKeyConstraint
from sqlalchemy.orm import DeclarativeBase, Mapped, MappedAsDataclass, mapped_column


class Base(MappedAsDataclass, DeclarativeBase):
    pass


class MP(Base):
    __tablename__ = "mps"

    area_no: Mapped[int] = mapped_column("areaNo", nullable=False, primary_key=True)
    fov_width: Mapped[float] = mapped_column("fovWidth", nullable=False)
    fov_height: Mapped[float] = mapped_column("fovHeight", nullable=False)
    nm_per_pixel: Mapped[float] = mapped_column(nullable=False)


class MSR(Base):
    __tablename__ = "msrs"

    seq_no: Mapped[int] = mapped_column("seqNo", nullable=False, primary_key=True)
    area_no: Mapped[int] = mapped_column("areaNo", nullable=False)
    chip_x: Mapped[int] = mapped_column("chipX", nullable=False)
    chip_y: Mapped[int] = mapped_column("chipY", nullable=False)


class MFov(Base):
    __tablename__ = "mfovs"

    mfov_no: Mapped[int] = mapped_column("mfovNo", nullable=False, primary_key=True)
    seq_no: Mapped[int] = mapped_column("seqNo", nullable=False)
    mfov_x: Mapped[int] = mapped_column("mfovX", nullable=False)
    mfov_y: Mapped[int] = mapped_column("mfovY", nullable=False)
    image_shift_x: Mapped[int] = mapped_column("imageShiftX", nullable=False)
    image_shift_y: Mapped[int] = mapped_column("imageShiftY", nullable=False)
    chip_x: Mapped[int] = mapped_column("chipX", nullable=False)
    chip_y: Mapped[int] = mapped_column("chipY", nullable=False)


class Fov(Base):
    __tablename__ = "fovs"

    image_no: Mapped[int] = mapped_column("imageNo", nullable=False, primary_key=True)
    mfov_no: Mapped[int] = mapped_column("mfovNo", nullable=False)
    sfov_no: Mapped[int] = mapped_column("sfovNo", nullable=False)
    seq_no: Mapped[int] = mapped_column("seqNo", nullable=False)
    area_no: Mapped[int] = mapped_column("areaNo", nullable=False)
    poly_no: Mapped[int] = mapped_column("polyNo", nullable=False)
    side: Mapped[int] = mapped_column("side", nullable=False)
    chip_x: Mapped[int] = mapped_column("chipX", nullable=False)
    chip_y: Mapped[int] = mapped_column("chipY", nullable=False)
    mfov_x: Mapped[int] = mapped_column("mfovX", nullable=False)
    mfov_y: Mapped[int] = mapped_column("mfovY", nullable=False)
    sfov_x: Mapped[int] = mapped_column("sfovX", nullable=False)
    sfov_y: Mapped[int] = mapped_column("sfovY", nullable=False)
    stage_x: Mapped[int] = mapped_column("stageX", nullable=False)
    stage_y: Mapped[int] = mapped_column("stageY", nullable=False)
    image_shift_x: Mapped[int] = mapped_column("imageShiftX", nullable=False)
    image_shift_y: Mapped[int] = mapped_column("imageShiftY", nullable=False)
    frame: Mapped[str] = mapped_column("frame", nullable=False)


class RawResult(Base):
    __tablename__ = "results"

    image_id: Mapped[int] = mapped_column("imageid", nullable=False, primary_key=True)
    mfov_no: Mapped[int] = mapped_column("mfovNo", nullable=False)
    num_defects: Mapped[int] = mapped_column("defectNum")


class ResultImage(Base):
    __tablename__ = "images"

    image_id: Mapped[int] = mapped_column("imageid", nullable=False, primary_key=True)
    mfov_no: Mapped[int] = mapped_column("mfovno", nullable=False)
    sfov_no: Mapped[int] = mapped_column("sfovno", nullable=False)
    area_no: Mapped[int] = mapped_column("areano", nullable=False)
    seq_no: Mapped[int] = mapped_column("seqno", nullable=False)
    index_x: Mapped[int] = mapped_column("indexX", nullable=False)
    index_y: Mapped[int] = mapped_column("indexY", nullable=False)
    coord_x: Mapped[float] = mapped_column("coordX", nullable=False)
    coord_y: Mapped[float] = mapped_column("coordY", nullable=False)
    num_defects: Mapped[int] = mapped_column("defectNum")


class Defect(Base):
    __tablename__ = "defects"

    defect_id: Mapped[int] = mapped_column("defectId", nullable=False, primary_key=True)
    chip_x: Mapped[int] = mapped_column("chipX", nullable=False)
    chip_y: Mapped[int] = mapped_column("chipY", nullable=False)
    coord_x: Mapped[float] = mapped_column("coordX", nullable=False)
    coord_y: Mapped[float] = mapped_column("coordY", nullable=False)
    abnormality: Mapped[float] = mapped_column(nullable=False)
    defect_class: Mapped[int] = mapped_column("defectClass", nullable=False)
    mfov_no: Mapped[int] = mapped_column("mFOVno", nullable=False)
    sfov_no: Mapped[int] = mapped_column("sFOVno", nullable=False)
    defect_no: Mapped[int] = mapped_column("defectNo", nullable=False)
    size_x: Mapped[int] = mapped_column("sizeX", nullable=False)
    size_y: Mapped[int] = mapped_column("sizeY", nullable=False)
    area: Mapped[int] = mapped_column(nullable=False)
    caught_by: Mapped[int] = mapped_column("caughtBy", nullable=False)
    top_left_x: Mapped[int] = mapped_column("topLeftX", nullable=False)
    top_left_y: Mapped[int] = mapped_column("topLeftY", nullable=False)
    bottom_right_x: Mapped[int] = mapped_column("bottomRightX", nullable=False)
    bottom_right_y: Mapped[int] = mapped_column("bottomRightY", nullable=False)
    grayscale: Mapped[int] = mapped_column("gray", nullable=False)
    grayscale_diff: Mapped[int] = mapped_column("grayDiff", nullable=False)
    layers: Mapped[Sequence[int]] = mapped_column(JSON, nullable=False)


class SFovs(Base):
    __tablename__ = "sfovs"
    sfov_no: Mapped[int] = mapped_column("sfovNo", nullable=False, primary_key=True)
    x: Mapped[int] = mapped_column("x", nullable=False)
    y: Mapped[int] = mapped_column("y", nullable=False)


class ReferenceMFov(Base):
    __tablename__ = "referenceMfovs"

    target: Mapped[int] = mapped_column(nullable=False)
    ref_no: Mapped[int] = mapped_column("refNo", nullable=False)
    mfov_no: Mapped[int] = mapped_column("mfovNo", nullable=False)

    __table_args__ = (PrimaryKeyConstraint("target", "refNo"),)
