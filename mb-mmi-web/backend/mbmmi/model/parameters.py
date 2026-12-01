from dataclasses import dataclass
from typing import TextIO

from ..engine.dwa import ABCC


@dataclass(frozen=True)
class ModelParameters:
    abcc: ABCC


def load_model_parameters(f: TextIO) -> ModelParameters:
    abcc: str | None = None

    for line in f:
        try:
            name, value = line.split("=", 1)
        except ValueError:
            continue

        match name:
            case "ABCC":
                abcc = value.rstrip()
                break

    return ModelParameters(ABCC(abcc))
