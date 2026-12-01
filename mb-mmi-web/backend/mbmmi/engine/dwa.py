from dataclasses import dataclass, field
from typing import TextIO


@dataclass(frozen=True)
class ABCC:
    parameters: str = ""

    def is_enabled(self):
        return self.parameters and not self.parameters.startswith("0")


@dataclass(frozen=True)
class DWA:
    input_image_path: str
    reference_image_path1: str | None
    reference_image_path2: str | None
    model_parameters_file_path: str | None
    abcc: ABCC = field(default_factory=ABCC)


def load_dwa(f: TextIO) -> DWA:
    section: str | None = None
    input_image_path = ""
    reference_image_path1: str | None = None
    reference_image_path2: str | None = None
    model_parameters_file_path: str | None = None
    abcc = ""

    for line in f:
        line = line.strip()

        if not line:
            continue

        if line.startswith("[") and line.endswith("]"):
            section = line[1:-1]
            continue

        match section:
            case "Common":
                name, value = line.split("=", 1)

                match name:
                    case "IImagePath":
                        input_image_path = value
                    case "ABCC":
                        abcc = value

            case "ADR":
                name, value = line.split("=", 1)

                match name:
                    case "IRefImgPath":
                        reference_image_path1 = value
                    case "IRefImgPath2":
                        reference_image_path2 = value
                    case "IModelPrmFilePath":
                        model_parameters_file_path = value

    return DWA(
        input_image_path,
        reference_image_path1,
        reference_image_path2,
        model_parameters_file_path,
        ABCC(abcc),
    )
