from typing import Final

from aiapp.preprocessing.importer_d2d import PreprocessingResult


class D2DBRun1stResult:
    sem_image_path: Final[str | bytes]
    result: Final[PreprocessingResult]

    def __init__(
        self,
        sem_image_path: str | bytes,
        result: PreprocessingResult,
    ):
        self.sem_image_path = sem_image_path
        self.result = result
