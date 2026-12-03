from os import PathLike

class Preprocessor:
    def __init__(
        self,
        brightness_contrast: bool,
        blur: bool,
        zoom: bool,
        clip_limit: int,
        block_size: int,
        sigma_color: int,
        sigma_space: int,
        zoom_ratio: float,
    ): ...
    def run(
        self,
        sem_image_path: str | bytes | PathLike[str] | PathLike[bytes],
        output_image_path: str | bytes | PathLike[str] | PathLike[bytes],
    ) -> PreprocessingResult: ...

class PreprocessingResult:
    def __init__(
        self,
        mode: int,
        code: int,
        output_image_path: str | bytes | PathLike[str] | PathLike[bytes],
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
    def output_image_path(self) -> PathLike[str]: ...
