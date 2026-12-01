from pathlib import PurePath
from typing import Annotated

from anyio import CapacityLimiter
from pydantic import PlainValidator
from pydantic.dataclasses import dataclass

from mbmmi.util import async_shutils


def capacity_limiter_validator(value: CapacityLimiter):
    if isinstance(value, CapacityLimiter):
        return value
    msg = f"Expected capacity_limiter, CapacityLimiter:{type(value)}"
    raise TypeError(msg)


@dataclass(frozen=True)
class EngineerParameter:
    # D2DB 2 step
    should_use_2_step: bool
    crtbrt_area: int
    crtbrt_th: int

    # preprocessing
    capacity_limiter: Annotated[
        CapacityLimiter, PlainValidator(capacity_limiter_validator)
    ]

    # training
    progress_interval: int
    metrics_output_interval: int


async def read_engineer_parameter_toml(path: PurePath) -> EngineerParameter:
    """engineer_param.tomlファイルを読み込む

    Args:
        path: engineer_param.tomlのパス

    Returns:
        EngineerParameter: エンジニアパラメータ
    """
    data = await async_shutils.read_toml(path)
    return EngineerParameter(
        should_use_2_step=data["D2DB_2_step"]["should_use"],
        crtbrt_area=data["D2DB_2_step"]["crtbrt_area"],
        crtbrt_th=data["D2DB_2_step"]["crtbrt_th"],
        capacity_limiter=CapacityLimiter(data["preprocessing"]["num_thread"]),
        progress_interval=data["training"]["progress_interval"],
        metrics_output_interval=data["training"]["metrics_output_interval"],
    )
