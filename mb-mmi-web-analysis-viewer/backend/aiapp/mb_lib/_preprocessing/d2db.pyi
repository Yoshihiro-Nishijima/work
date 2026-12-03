from collections.abc import Iterator
from os import PathLike

class CorrectionCoefficient:
    def __init__(
        self,
        mag_x: float = 1.0,
        mag_y: float = 1.0,
        rotation: float = 0.0,
        matching_area: int = -1,
    ): ...
    @property
    def mag_x(self) -> float: ...
    @property
    def mag_y(self) -> float: ...
    @property
    def rotation(self) -> float: ...
    @property
    def matching_area(self) -> int: ...

class Preprocessor:
    def __init__(
        self,
        shading_exec: bool,
        shading_level: int,
        gauss_exec: bool,
        gauss_kernel: int,
        dyadic_exec: bool,
        crtbrt_area: int = 0,
        crtbrt_th: int = 0,
    ): ...
    def run1st(
        self,
        sem_image_path: str | bytes | PathLike[str] | PathLike[bytes],
        design_path: str | bytes | PathLike[str] | PathLike[bytes],
        matching_result_path: str | bytes | PathLike[str] | PathLike[bytes],
        output_image_path: str | bytes | PathLike[str] | PathLike[bytes],
        fill_image_path: str | bytes | PathLike[str] | PathLike[bytes],
        correction_coefficient: CorrectionCoefficient,
        division_images_dir: str
        | bytes
        | PathLike[str]
        | PathLike[bytes]
        | None = None,
    ) -> PreprocessingResult: ...
    def run2nd(
        self,
        sem_image_path: str | bytes | PathLike[str] | PathLike[bytes],
        design_path: str | bytes | PathLike[str] | PathLike[bytes],
        matching_result_path: str | bytes | PathLike[str] | PathLike[bytes],
        brightness_correction_model: str | bytes | PathLike[str] | PathLike[bytes],
        division_image_prefix: str | bytes,
        division_images_dir: str | bytes | PathLike[str] | PathLike[bytes],
    ) -> PreprocessingResult: ...

class PreprocessingResult:
    def __init__(
        self,
        mode: int,
        code: int,
        design_path: str | bytes | PathLike[str] | PathLike[bytes],
        matching_result_path: str | bytes | PathLike[str] | PathLike[bytes],
        division_image_prefix: str | bytes = "",
        division_images_dir: str
        | bytes
        | PathLike[str]
        | PathLike[bytes]
        | None = None,
        num_divisions: int | None = None,
        output_image_path: str | bytes | PathLike[str] | PathLike[bytes] | None = None,
        fill_image_path: str | bytes | PathLike[str] | PathLike[bytes] | None = None,
    ): ...
    @property
    def is_success(self) -> bool: ...
    @property
    def is_error(self) -> bool: ...
    def error_message(self) -> str | None: ...
    @property
    def mode(self) -> int: ...
    @property
    def code(self) -> int: ...
    @property
    def design_path(self) -> PathLike[str]: ...
    @property
    def matching_result_path(self) -> PathLike[str]: ...
    @property
    def output_image_path(self) -> PathLike[str] | None: ...
    @property
    def fill_image_path(self) -> PathLike[str] | None: ...
    @property
    def division_images_dir(self) -> PathLike[str] | None: ...
    @property
    def num_divisions(self) -> int | None: ...
    def division_images(self) -> Iterator[tuple[PathLike[str], PathLike[str]]]: ...
