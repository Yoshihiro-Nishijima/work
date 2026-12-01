import random
import threading
from logging import Logger, getLogger
from os import PathLike
from pathlib import Path
from typing import Final

from anyio import from_thread, sleep

from aiapp.preprocessing.mock.set_state import set_state

logger: Final[Logger] = getLogger(__name__)


class PreprocessingResult:
    def __init__(
        self,
        mode: int,
        code: int,
        output_image_path: str | bytes | PathLike[str] | PathLike[bytes],
    ):
        """PreprocessingResult モック 詳細は PreprocessingResult 参照"""
        self.is_success = True
        self.is_error = False
        self.output_image_path = output_image_path

    def error_message(self):
        """error_message モック 詳細は PreprocessingResult 参照"""
        return f"error at {self.output_image_path}"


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
    ):
        logger.debug(
            "(mock) Preprocessor.__init__("
            f"brightness_contrast={brightness_contrast}, blur={blur}, "
            f"zoom={zoom}, clip_limit={clip_limit}, "
            f"block_size={block_size}, sigma_color={sigma_color}, "
            f"sigma_space={sigma_space}, zoom_ratio={zoom_ratio})"
        )

    def run(
        self,
        sem_image_path: str | bytes | PathLike[str] | PathLike[bytes],
        output_image_path: str | bytes | PathLike[str] | PathLike[bytes],
    ) -> PreprocessingResult:
        """run モック 詳細は Preprocessor.run 参照"""
        thread_id = threading.get_ident()
        logger.debug(
            f"(mock) thread_id={thread_id} preprocessing.run("
            f"sem_image_path={sem_image_path}, "
            f"output_image_path={output_image_path}) start."
        )
        from_thread.run(sleep, random.randint(0, 10))
        [mfov_dir, file_name] = sem_image_path.split("/")[-2:]
        result = PreprocessingResult(0, 0, output_image_path)
        result.is_success = set_state()
        result.is_error = not result.is_success

        def _ensure_output(path: Path) -> None:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.touch(exist_ok=True)

        from_thread.run(_ensure_output, Path(output_image_path))
        logger.debug(
            f"(mock) thread_id={thread_id} "
            f"preprocessing.run(sem_image_path={sem_image_path}) end."
        )

        return result
