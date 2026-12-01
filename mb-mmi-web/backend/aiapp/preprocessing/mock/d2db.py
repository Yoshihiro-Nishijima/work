import random
import threading
from logging import Logger, getLogger
from os import PathLike
from pathlib import Path
from typing import Final

from anyio import from_thread, sleep

from aiapp.mb_lib._preprocessing._ail.d2db import (  # type: ignore 外部ライブラリのため
    CorrectionCoefficient,
)
from aiapp.preprocessing.mock.set_state import set_state

logger: Final[Logger] = getLogger(__name__)


def _ensure_output(path: Path) -> None:
    """出力ファイルの作成を行う"""
    path.parent.mkdir(parents=True, exist_ok=True)
    path.touch(exist_ok=True)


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
    ):
        """PreprocessingResult モック 詳細は PreprocessingResult 参照"""
        self.is_success = True
        self.is_error = False
        self.output_image_path = output_image_path
        self.fill_image_path = fill_image_path
        self.design_path = design_path
        self.matching_result_path = matching_result_path

    def error_message(self):
        """error_message モック 詳細は PreprocessingResult 参照"""
        return f"error at {self.output_image_path}"

    def division_images(self):
        return iter(
            [
                (f"{self.output_image_path}1", f"{self.fill_image_path}1"),
                (f"{self.output_image_path}2", f"{self.fill_image_path}2"),
            ]
        )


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
    ):
        logger.debug(
            "(mock) Preprocessor.__init__("
            f"shading_exec={shading_exec}, shading_level={shading_level}, "
            f"gauss_exec={gauss_exec}, gauss_kernel={gauss_kernel}, "
            f"dyadic_exec={dyadic_exec}, crtbrt_area={crtbrt_area}, "
            f"crtbrt_th={crtbrt_th})"
        )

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
    ) -> PreprocessingResult:
        """run1st モック 詳細は Preprocessor.run1st 参照"""
        thread_id = threading.get_ident()
        logger.debug(
            f"(mock) thread_id={thread_id} preprocessing.run1st("
            f"sem_image_path={sem_image_path}, "
            f"design_path={design_path}, "
            f"matching_result_path={matching_result_path}, "
            f"output_image_path={output_image_path}, "
            f"fill_image_path={fill_image_path}, "
            f"correction_coefficient={{mag_x={correction_coefficient.mag_x}, "
            f"mag_y={correction_coefficient.mag_y}, "
            f"rotation={correction_coefficient.rotation}, "
            f"matching_area={correction_coefficient.matching_area}}}, "
            f"division_images_dir={division_images_dir}) start."
        )
        from_thread.run(sleep, random.randint(0, 10))
        [mfov_dir, file_name] = sem_image_path.split("/")[-2:]
        result = PreprocessingResult(
            0,
            0,
            design_path,
            matching_result_path,
            "division_image_prefix",
            division_images_dir,
            4,
            output_image_path,
            fill_image_path,
        )
        result.is_success = set_state()
        result.is_error = not result.is_success

        from_thread.run(_ensure_output, Path(output_image_path))
        logger.debug(
            f"(mock) thread_id={thread_id} "
            f"preprocessing.run1st(sem_image_path={sem_image_path}) end."
        )

        return result

    def run2nd(
        self,
        sem_image_path: str | bytes | PathLike[str] | PathLike[bytes],
        design_path: str | bytes | PathLike[str] | PathLike[bytes],
        matching_result_path: str | bytes | PathLike[str] | PathLike[bytes],
        brightness_correction_model: str | bytes | PathLike[str] | PathLike[bytes],
        division_image_prefix: str | bytes,
        division_images_dir: str | bytes | PathLike[str] | PathLike[bytes],
    ) -> PreprocessingResult:
        """run2nd モック 詳細は Preprocessor.run2nd 参照"""
        thread_id = threading.get_ident()
        logger.debug(
            f"(mock) thread_id={thread_id} preprocessing.run2nd("
            f"sem_image_path={sem_image_path}, "
            f"design_path={design_path}, "
            f"matching_result_path={matching_result_path}, "
            f"brightness_correction_model={brightness_correction_model}, "
            f"division_image_prefix={division_image_prefix}, "
            f"division_images_dir={division_images_dir}) start."
        )
        from_thread.run(sleep, random.randint(0, 10))
        [mfov_dir, file_name] = sem_image_path.split("/")[-2:]
        result = PreprocessingResult(
            0,
            0,
            design_path,
            matching_result_path,
            "division_image_prefix",
            division_images_dir,
            4,
            brightness_correction_model / mfov_dir / file_name,
            "fill_image",
        )
        result.is_success = set_state()
        result.is_error = not result.is_success
        output_image_path = (
            division_images_dir / mfov_dir / file_name.replace(".bmp", "_0001.tif")
        )

        from_thread.run(_ensure_output, Path(output_image_path))
        logger.debug(
            f"(mock) thread_id={thread_id} "
            f"preprocessing.run2nd(sem_image_path={sem_image_path}) end."
        )

        return result
