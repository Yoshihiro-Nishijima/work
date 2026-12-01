import logging
from dataclasses import dataclass, field, fields
from os import PathLike

from tomllib import load

from ._utils import filter_by_dataclass_fields

_logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class ADC:
    unknown_dist_threshold: float = 0.99
    unknown_independency_threshold: float = 0.001


def default_adc() -> ADC:
    return ADC()


@dataclass(frozen=True)
class DWA:
    program: str = "mmi/engine/Bin/DMS"
    adc: ADC = field(default_factory=ADC)


def loadfile(file_path: str | bytes | PathLike[str] | PathLike[bytes]) -> DWA:
    try:
        with open(file_path, "rb") as f:
            toml_data = load(f)
    except OSError:
        _logger.exception("cannot read dwa configuration")
        return DWA()

    adc = ADC(**filter_by_dataclass_fields(fields(ADC), toml_data.get("ADC")))
    return DWA(toml_data.get("program", DWA.program), adc)
