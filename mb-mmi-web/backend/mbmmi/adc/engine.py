from os import PathLike, fspath
from subprocess import CompletedProcess
from typing import TYPE_CHECKING

from anyio import run_process

from mbmmi.env import Settings

if TYPE_CHECKING:
    from mbmmi.config.dwa import DWA


async def train_adc(
    defect_features_file: str | bytes | PathLike[str] | PathLike[bytes],
    annotation_file: str | bytes | PathLike[str] | PathLike[bytes],
    model_file: str | bytes | PathLike[str] | PathLike[bytes],
    *,
    settings: Settings,
) -> CompletedProcess[bytes]:
    return await run_process(
        (
            settings.trainadc_engine,
            "train",
            fspath(defect_features_file),
            fspath(annotation_file),
            fspath(model_file),
        ),
        check=False,
    )


async def validate_adc(
    defect_features_file: str | bytes | PathLike[str] | PathLike[bytes],
    model_file: str | bytes | PathLike[str] | PathLike[bytes],
    result_file: str | bytes | PathLike[str] | PathLike[bytes],
    dwa: "DWA",
    *,
    settings: Settings,
) -> CompletedProcess[bytes]:
    return await run_process(
        (
            settings.trainadc_engine,
            "validation",
            fspath(defect_features_file),
            fspath(model_file),
            fspath(result_file),
            f"--unknown_dist_thd={dwa.adc.unknown_dist_threshold}",
            f"--unknown_independency_thd={dwa.adc.unknown_independency_threshold}",
        ),
        check=False,
    )
