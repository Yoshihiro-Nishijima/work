from collections.abc import Sequence
from io import BytesIO
from typing import Annotated

from fastapi import APIRouter, Query, Request, status
from fastapi.responses import FileResponse, HTMLResponse, PlainTextResponse, Response
from mbmmi.adc.plot import (
    PlotRange,
    create_plot_data,
    load_defects,
    load_filter_options,
    plot_defects,
)
from mbmmi.adc.workspace import DefectFeaturesQuery, find_page, source_result_name
from mbmmi.idw import create_idw
from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

from ..dependencies import (
    ADCWorkspaceDep,
    ResultPathDep,
    ResultRecordDep,
    SettingsDep,
    get_host_recipe,
)
from ..logging import logger
from ..templates import TemplateResponse

router = APIRouter(default_response_class=FileResponse)


@router.get("/{adc_id}", tags=["pages"], response_class=HTMLResponse)
def teaching_view(
    request: Request,
    adc_id: str,
    workspace: ADCWorkspaceDep,
    page: int = 0,
    sort_key: str | None = None,
    sort_ascending: str | None = None,
    categories: Annotated[Sequence[int] | None, Query(alias="category")] = None,
    xlabel: str | None = None,
    ylabel: str | None = None,
):
    query = DefectFeaturesQuery(
        page, sort_key, sort_ascending, categories, xlabel, ylabel
    )

    try:
        page_ = find_page(workspace, query)
    except FileNotFoundError:
        logger.exception(f"Not found ADC workspace - {adc_id}")
        return PlainTextResponse("Not Found", status_code=status.HTTP_404_NOT_FOUND)

    try:
        annotation_updated = workspace.annotation_updated().exists()
    except OSError:
        annotation_updated = False

    try:
        model_updated = workspace.model_updated().exists()
    except OSError:
        model_updated = False

    return TemplateResponse(
        "adc/teaching.html",
        {
            "request": request,
            "last_page": page_.num_pages - 1,
            "page": page_,
            "query": query,
            "result_name": source_result_name(workspace),
            "annotation_updated": annotation_updated,
            "model_updated": model_updated,
        },
    )


@router.get("/results/{name}", tags=["pages"], response_class=HTMLResponse)
def result_view(request: Request, result_path: ResultPathDep):
    return TemplateResponse(
        "adc/result.html",
        {"request": request, "options": load_filter_options(result_path.images_db())},
    )


class PlotModel(BaseModel):
    model_config = ConfigDict(frozen=True, alias_generator=to_camel)

    fit_to_chip: bool = False
    scope: int = Field(0, ge=0, le=2)
    counting_level: int = Field(0, ge=0, le=4)
    criteria: int = Field(0, ge=0, le=2)
    chip_x: int | None = None
    chip_y: int | None = None
    area_no: int | None = Field(None, ge=1, le=9999)
    mfov_no: int | None = Field(None, ge=1, le=99999)
    abnormality: float | None = Field(None, ge=0.0, le=30.0)
    grouping_distance: float | None = Field(None, ge=0.0, le=144.0)
    defect_classes: int | Sequence[int] | None = None


@router.post("/results/{name}/plot", response_class=Response)
def plot(
    model: PlotModel,
    record: ResultRecordDep,
    result_path: ResultPathDep,
    settings: SettingsDep,
):
    idw = create_idw(
        get_host_recipe(settings.tool_data_path(record["toolData"])).to_full_idw_dict()
    )
    defects = load_defects(
        result_path.images_db(),
        chip_x=model.chip_x,
        chip_y=model.chip_y,
        area_no=model.area_no,
        mfov_no=model.mfov_no,
        abnormality=model.abnormality,
        defect_class=model.defect_classes,
        grouping_distance_um=model.grouping_distance,
    )
    plot_range = PlotRange(idw, defects)
    fig = plot_defects(
        plot_range,
        create_plot_data(model.counting_level, defects, plot_range.areas),
        model.scope,
        model.criteria,
        model.fit_to_chip,
    )

    with BytesIO() as buf:
        fig.savefig(buf, dpi=200.0, format="png", bbox_inches="tight")
        return Response(buf.getvalue(), media_type="image/png")
