from dataclasses import dataclass
from os import PathLike
from pathlib import Path

from sqlalchemy import select

from mbmmi.db import create_engine_readonly
from mbmmi.env import get_settings
from mbmmi.result.image import Fov
from mbmmi.training.parameter.image_id_list import ImageIdList
from mbmmi.util import async_shutils


@dataclass(frozen=True)
class FovSummary:
    image_no: int
    mfov_no: int
    sfov_no: int
    area_no: int
    poly_no: int


def get_fov_summary_list(data: ImageIdList) -> list[FovSummary]:
    """画像情報リストを取得する

    Args:
        data (ImageIdList): 画像IDリスト
    Returns:
        list[FovSummary]: 画像情報リスト
    """
    settings = get_settings()
    engine = create_engine_readonly(settings.result_path(data.result_name).images_db())
    with engine.connect() as conn:
        return (
            conn.execute(
                select(
                    Fov.image_no.label("image_no"),
                    Fov.mfov_no.label("mfov_no"),
                    Fov.sfov_no.label("sfov_no"),
                    Fov.poly_no.label("poly_no"),
                    Fov.area_no.label("area_no"),
                )
                .filter(Fov.image_no.in_(data.image_id_list))
                .order_by(Fov.image_no)
            )
            .mappings()
            .all()
        )


async def get_tool_name(
    record_path: str | bytes | PathLike[str] | PathLike[bytes],
) -> str:
    """ツール名取得

    Args:
        record_path: record.jsonのパス

    Returns:
        ツール名
    """
    data = await async_shutils.read_json(Path(record_path))
    return data["toolData"]
