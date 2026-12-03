import logging
from typing import Annotated
from zipfile import ZipFile

from fastapi import APIRouter, Path, Response, status
from fastapi.responses import FileResponse

from mbmmi.dataset.path import DatasetPath
from webapp.dependencies import SettingsDep

router = APIRouter(default_response_class=FileResponse)

logger = logging.getLogger(__name__)


@router.get(
    "/{dataset_type}/{dataset_name}/results/{result_name}/{mfov_no}/{sfov_no}-{defect_no}-{ref_type}.png",
    tags=["images"],
    summary="Defect Thumbnail",
)
def defect_image(
    dataset_type: str,
    dataset_name: str,
    result_name: str,
    mfov_no: Annotated[int, Path(gt=0)],
    sfov_no: Annotated[int, Path(gt=0)],
    defect_no: Annotated[int, Path(gt=0)],
    ref_type: str,
    settings: SettingsDep,
):
    defect_image_suffix_map = {
        "defect": "",
        "blob": "B",
        "ref1": "R1",
        "ref2": "R2",
    }

    try:
        suffix = defect_image_suffix_map.get(ref_type)
        if suffix is None:
            logger.info(
                "Invalid ref_type",
                extra={
                    "ref_type": ref_type,
                },
            )
            return Response(status_code=status.HTTP_404_NOT_FOUND)

        dataset_path = DatasetPath(settings.dataset_dir, dataset_type, dataset_name)
        archive_path = dataset_path.source_archive(result_name, mfov_no, sfov_no)
        zf = ZipFile(archive_path, "r")
    except FileNotFoundError:
        logger.info(
            "Defect thumbnail not found: archive missing",
            extra={
                "dataset_type": dataset_type,
                "dataset_name": dataset_name,
                "result_name": result_name,
                "mfov_no": mfov_no,
                "sfov_no": sfov_no,
                "ref_type": ref_type,
            },
        )
        return Response(status_code=status.HTTP_404_NOT_FOUND)

    try:
        filename = f"{sfov_no:03d}_{defect_no:04d}{suffix}.png"

        try:
            content = zf.read(filename)
        except KeyError:
            logger.info(
                "Defect image not found: file not in archive",
                extra={
                    "dataset_type": dataset_type,
                    "dataset_name": dataset_name,
                    "result_name": result_name,
                    "mfov_no": mfov_no,
                    "sfov_no": sfov_no,
                    "defect_no": defect_no,
                    "ref_type": ref_type,
                    "archive_filename": filename,
                },
            )
            return Response(status_code=status.HTTP_404_NOT_FOUND)
        return Response(content, media_type="image/png")
    finally:
        zf.close()
