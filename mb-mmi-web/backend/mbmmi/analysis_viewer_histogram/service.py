import math

from sqlalchemy import func, select
from sqlalchemy.pool import NullPool

from mbmmi.db import create_engine_immutable
from mbmmi.db.query import FilterItem, generate_filter_comps
from mbmmi.histogram.calculation import HistogramCalculationService
from mbmmi.histogram.models import (
    DefectHistogramResponse,
    HistogramCategory,
)
from mbmmi.histogram.registry import get_database_column, get_histogram_field
from mbmmi.result.image import Defect

from .models import AnalysisViewerHistogramRequest
from .snapshot import HistogramSnapshotManager


class AnalysisViewerHistogramService:
    def __init__(self, snapshot_manager: HistogramSnapshotManager):
        self._snapshot_manager = snapshot_manager

    def calculate(
        self, snapshot_id: str, request: AnalysisViewerHistogramRequest
    ) -> DefectHistogramResponse:
        if request.snapshotId != snapshot_id:
            raise ValueError("snapshotId must match the request path.")
        field_definition = get_histogram_field(request.field)
        if not field_definition.histogram_target:
            raise ValueError(f"unsupported histogram field: {request.field}")

        filter_items = [
            self._normalize_filter(condition.field, condition.operator, condition.value)
            for condition in request.filterConditions
        ]
        conditions = generate_filter_comps(Defect.__table__, filter_items)
        for slider in request.sliderConditions:
            definition = get_histogram_field(slider.field)
            if not definition.filter_target:
                raise ValueError(f"unsupported slider field: {slider.field}")
            if (
                not math.isfinite(slider.lower)
                or not math.isfinite(slider.upper)
                or slider.lower > slider.upper
            ):
                raise ValueError("slider range must be finite and ordered")
            column = get_database_column(slider.field)
            conditions.extend((column >= slider.lower, column <= slider.upper))

        handle = self._snapshot_manager.begin_snapshot_use(
            request.snapshotSetId, snapshot_id
        )
        try:
            engine = create_engine_immutable(handle.database_path, poolclass=NullPool)
            try:
                if request.categoryConditions == []:
                    result = HistogramCalculationService.calculate([], [], 0)
                    return self._response(result)
                if request.categoryConditions is not None:
                    raise ValueError(
                        "non-empty category conditions must be resolved "
                        "by the common condition layer"
                    )
                with engine.connect() as connection:
                    return self._calculate_with_connection(
                        connection, request.field, conditions
                    )
            finally:
                engine.dispose()
        finally:
            self._snapshot_manager.end_snapshot_use(handle)

    @staticmethod
    def _calculate_with_connection(connection, field: str, conditions):
        value_column = get_database_column(field)
        category_column = Defect.__table__.c.defectClass
        count_statement = select(func.count()).select_from(Defect.__table__)
        value_statement = select(value_column, category_column).select_from(
            Defect.__table__
        )
        if conditions:
            count_statement = count_statement.where(*conditions)
            value_statement = value_statement.where(*conditions)
        matched_count = connection.execute(count_statement).scalar_one()
        rows = connection.execute(value_statement).all()
        result = HistogramCalculationService.calculate(
            [row[0] for row in rows],
            [row[1] for row in rows],
            matched_count,
        )
        return AnalysisViewerHistogramService._response(result)

    @staticmethod
    def _normalize_filter(
        field: str, operator: str, value: object | None
    ) -> FilterItem:
        definition = get_histogram_field(field)
        if not definition.filter_target:
            raise ValueError(f"unsupported filter field: {field}")
        if operator not in definition.allowed_operators:
            raise ValueError(f"unsupported filter operator: {operator}")

        normalized_value = value
        if operator not in {"isEmpty", "isNotEmpty"}:
            if normalized_value is None or normalized_value == "":
                raise ValueError("filter value is required")
            is_list_operator = operator == "isAnyOf"
            if is_list_operator != isinstance(normalized_value, list):
                raise ValueError("filter value type does not match operator")
            values = normalized_value if is_list_operator else [normalized_value]
            numeric_values = [definition.normalize_value(item) for item in values]
            normalized_value = (
                numeric_values if is_list_operator else numeric_values[0]
            )

        return FilterItem(
            field=definition.database_field,
            operator=operator,
            value=normalized_value,
        )

    @staticmethod
    def _response(result) -> DefectHistogramResponse:
        return DefectHistogramResponse(
            dataMin=result.data_min,
            dataMax=result.data_max,
            edges=result.edges,
            counts=result.counts,
            categories=[
                HistogramCategory(categoryNo=category, counts=counts)
                for category, counts in result.categories
            ],
            matchedCount=result.matched_count,
            numericValueCount=result.numeric_value_count,
        )
