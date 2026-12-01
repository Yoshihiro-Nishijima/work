from collections.abc import Collection, Iterable
from dataclasses import dataclass
from functools import cached_property
from os import PathLike, fspath
from typing import Protocol

import adbc_driver_manager
import adbc_driver_sqlite.dbapi
import matplotlib as mpl
import numpy as np
import polars as pl
from matplotlib.axes import Axes
from matplotlib.cm import ScalarMappable
from matplotlib.collections import PolyCollection
from matplotlib.colors import Colormap, ListedColormap, Normalize
from matplotlib.figure import Figure
from matplotlib.patches import Circle, PathPatch
from matplotlib.path import Path as MplPath
from scipy.cluster.hierarchy import fcluster, linkage
from sqlalchemy import select
from sqlalchemy.dialects import sqlite

from ..idw import IDW
from ..result.image import MSR, Defect, MFov, SFovs


@dataclass(eq=False, frozen=True)
class FilterOptions:
    area_nos: pl.Series
    mfov_nos: pl.Series
    chip_xs: pl.Series
    chip_ys: pl.Series


def load_filter_options(database_file: str | PathLike[str]) -> FilterOptions:
    query = (
        select(
            MSR.area_no.label("area_no"),
            Defect.mfov_no.label("mfov_no"),
            Defect.chip_x.label("chip_x"),
            Defect.chip_y.label("chip_y"),
        )
        .distinct()
        .join(MFov, MFov.mfov_no == Defect.mfov_no)
        .join(MSR, MSR.seq_no == MFov.seq_no)
    )

    with (
        adbc_driver_sqlite.dbapi.connect(
            f"file:{fspath(database_file)}?immutable=true"
        ) as conn,
        conn.cursor() as cursor,
    ):
        cursor.execute(str(query))
        table = cursor.fetch_arrow_table()

    options = pl.from_arrow(
        table,
        schema_overrides={
            "area_no": pl.UInt16,
            "mfov_no": pl.UInt32,
            "chip_x": pl.Int16,
            "chip_y": pl.Int16,
        },
    )

    return FilterOptions(
        *(
            option.unique().sort(multithreaded=False, in_place=True)
            for option in options.get_columns()
        )
    )


# noinspection PyTypeChecker
def load_defects(
    database_file: str | PathLike[str],
    *,
    chip_x: int | None = None,
    chip_y: int | None = None,
    area_no: int | None = None,
    mfov_no: int | None = None,
    abnormality: float | None = None,
    defect_class: int | Collection[int] | None = None,
    grouping_distance_um: float | None = None,
) -> pl.DataFrame:
    def compile(mfov_x, mfov_y):
        query = (
            select(
                MSR.area_no.label("area_no"),
                Defect.mfov_no.label("mfov_no"),
                Defect.sfov_no.label("sfov_no"),
                Defect.chip_x.label("chip_x"),
                Defect.chip_y.label("chip_y"),
                Defect.coord_x.label("coord_x"),
                Defect.coord_y.label("coord_y"),
                Defect.abnormality,
                Defect.defect_class.label("defect_class"),
                mfov_x.label("mfov_x"),
                mfov_y.label("mfov_y"),
                SFovs.x.label("sfov_x"),
                SFovs.y.label("sfov_y"),
            )
            .join(MFov, MFov.mfov_no == Defect.mfov_no)
            .join(SFovs, SFovs.sfov_no == Defect.sfov_no)
            .join(MSR, MSR.seq_no == MFov.seq_no)
        )

        if chip_x is not None:
            query = query.where(Defect.chip_x == chip_x)

        if chip_y is not None:
            query = query.where(Defect.chip_y == chip_y)

        if area_no is not None:
            query = query.where(MSR.area_no == area_no)

        if mfov_no is not None:
            query = query.where(Defect.mfov_no == mfov_no)

        if abnormality and abnormality > 0.0:
            query = query.where(Defect.abnormality > abnormality)

        if defect_class is not None:
            query = query.where(
                Defect.defect_class.in_(defect_class)
                if isinstance(defect_class, Collection)
                else Defect.defect_class == defect_class
            )

        compiled = query.compile(
            dialect=sqlite.dialect(), compile_kwargs={"render_postcompile": True}
        )

        return str(compiled), compiled.params.values()

    with (
        adbc_driver_sqlite.dbapi.connect(
            f"file:{fspath(database_file)}?immutable=true"
        ) as conn,
        conn.cursor() as cursor,
    ):
        try:
            cursor.execute(
                *compile(
                    MFov.mfov_x - MFov.image_shift_x, MFov.mfov_y - MFov.image_shift_y
                )
            )
        except adbc_driver_manager.ProgrammingError as exc:
            if "no such column: mfovs.imageShiftX" not in str(exc):
                raise
            cursor.execute(*compile(MFov.mfov_x, MFov.mfov_y))

        table = cursor.fetch_arrow_table()

    defects = pl.from_arrow(
        table,
        schema_overrides={
            "area_no": pl.UInt16,
            "mfov_no": pl.UInt32,
            "sfov_no": pl.UInt8,
            "chip_x": pl.Int16,
            "chip_y": pl.Int16,
            "coord_x": pl.Float64,
            "coord_y": pl.Float64,
            "abnormality": pl.Float64,
            "defect_class": pl.Int8,
            "mfov_x": pl.Int64,
            "mfov_y": pl.Int64,
            "sfov_x": pl.Int32,
            "sfov_y": pl.Int32,
        },
    )

    if grouping_distance_um and grouping_distance_um > 0.0:
        distance = grouping_distance_um * 1000.0  # um -> nm

        return defects.group_by("mfov_no").map_groups(
            lambda df: grouping(df, distance, method="centroid")
        )
    else:
        return defects.with_columns(num_in_cluster=pl.lit(1, pl.UInt32))


def filter_defects(
    defects: pl.LazyFrame,
    *,
    chip_x: int | None = None,
    chip_y: int | None = None,
    area_no: int | None = None,
    mfov_no: int | None = None,
    abnormality: float | None = None,
    defect_class: int | Collection[int] | None = None,
) -> pl.LazyFrame:
    try:
        return defects.filter(
            pl.col("chip_x") == chip_x if chip_x is not None else True,
            pl.col("chip_y") == chip_y if chip_y is not None else True,
            pl.col("area_no") == area_no if area_no is not None else True,
            pl.col("mfov_no") == mfov_no if mfov_no is not None else True,
            pl.col("abnormality") > abnormality
            if abnormality and abnormality > 0.0
            else True,
            pl.col("defect_class").is_in(defect_class)
            if isinstance(defect_class, Collection)
            else pl.col("defect_class") == defect_class
            if defect_class is not None
            else True,
        )
    except TypeError:
        return defects


def grouping(
    defects: pl.DataFrame, distance_threshold: float, *, method: str | None = "centroid"
) -> pl.DataFrame:
    if defects.height < 2:
        return defects.with_columns(num_in_cluster=pl.lit(1, pl.UInt32))

    clusters = fcluster(
        linkage(
            defects["coord_x", "coord_y"].to_numpy(), method=method, metric="euclidean"
        ),
        distance_threshold,
        criterion="distance",
    )

    return (
        defects.lazy()
        .with_columns(pl.Series("cluster", clusters, pl.UInt32))
        .group_by("cluster")
        .agg(
            # abnormalityが最も大きい欠陥を代表にする
            pl.all().top_k_by("abnormality", 1).first(),
            num_in_cluster=pl.len(),
        )
        .drop("cluster")
        .collect()
    )


def areas_dataframe(idw: IDW) -> pl.DataFrame:
    return pl.DataFrame(
        [[no, *area.mfov_size_nm] for no, area in idw.areas.items()],
        schema={
            "area_no": pl.UInt16,
            "mfov_width": pl.UInt32,
            "mfov_height": pl.UInt32,
        },
        orient="row",
    )


def chips_dataframe(idw: IDW) -> pl.DataFrame:
    return pl.DataFrame(
        [[*chip.index(), *chip.stage_rect_nm()] for chip in idw.chips()],
        schema={
            "chip_x": pl.Int16,
            "chip_y": pl.Int16,
            "bottom": pl.Float64,
            "left": pl.Float64,
            "top": pl.Float64,
            "right": pl.Float64,
        },
        orient="row",
    )


def mfov_hexagons(areas: pl.LazyFrame) -> pl.LazyFrame:
    return areas.join(
        pl.LazyFrame(
            {
                "num_images_x": [11.0, 6.0, -6.0, -11.0, -6.0, 6.0],
                "scale_y": [0.0, 0.5, 0.5, 0.0, -0.5, -0.5],
            },
            schema={"num_images_x": pl.Float64, "scale_y": pl.Float64},
        ).select("scale_y", scale_x=pl.col("num_images_x") / 22.0),
        how="cross",
    ).select(
        "area_no",
        x=pl.col("mfov_width") * pl.col("scale_x"),
        y=pl.col("mfov_height") * pl.col("scale_y"),
    )


class PlotRange:
    def __init__(
        self,
        idw: IDW,
        defects: pl.DataFrame,
    ):
        self._idw = idw
        self._areas = areas_dataframe(idw)
        self._chips = chips_dataframe(idw)
        self._defects = defects

    @property
    def idw(self) -> IDW:
        return self._idw

    @property
    def areas(self) -> pl.DataFrame:
        return self._areas

    @property
    def chips(self) -> pl.DataFrame:
        return self._chips

    @cached_property
    def range_in_chip(self) -> pl.DataFrame:
        return (
            self._defects.lazy()
            .join(self._areas.lazy(), "area_no")
            .with_columns(
                bottom=pl.col("mfov_y") - pl.col("mfov_height") / 2.0,
                left=pl.col("mfov_x") - pl.col("mfov_width") / 2.0,
                top=pl.col("mfov_y") + pl.col("mfov_height") / 2.0,
                right=pl.col("mfov_x") + pl.col("mfov_width") / 2.0,
            )
            .group_by("chip_x", "chip_y")
            .agg(pl.min("bottom", "left"), pl.max("top", "right"))
            .collect()
        )

    def auto_scope(self) -> pl.LazyFrame:
        return (
            self.range_in_chip.lazy()
            .join(
                self._chips.lazy().with_columns(x="left", y="bottom"),
                ("chip_x", "chip_y"),
            )
            .select(
                chip=pl.concat_list(
                    pl.min("chip_y", "chip_x"), pl.max("chip_y", "chip_x")
                ).explode(),
                limits=pl.concat_list(
                    (pl.col("bottom") + pl.col("y")).min(),
                    (pl.col("left") + pl.col("x")).min(),
                    (pl.col("top") + pl.col("y")).max(),
                    (pl.col("right") + pl.col("x")).max(),
                ).explode()
                / 1000.0,
            )
        )

    def wafer_scope(self) -> pl.LazyFrame:
        x, y = self._idw.chip_array
        origin_x, origin_y = self._idw.map_origin
        wafer_size = self._idw.wafer_size_um

        return pl.LazyFrame(
            (
                (-origin_y, -origin_x, y - origin_y, x - origin_x),
                (0.0, 0.0, wafer_size, wafer_size),
            ),
            schema={"chip": pl.Int16, "limits": pl.Float64},
        )

    def chip_scope(self) -> pl.LazyFrame:
        return (
            self._chips.lazy()
            .join(self.range_in_chip.lazy(), ("chip_x", "chip_y"))
            .select(
                chip=pl.concat_list(
                    pl.min("chip_y", "chip_x"), pl.max("chip_y", "chip_x")
                ).explode(),
                limits=pl.concat_list(
                    pl.min("bottom", "left"), pl.max("top", "right")
                ).explode()
                / 1000.0,
            )
        )

    def fit_to_chip(self, coords: pl.LazyFrame) -> pl.LazyFrame:
        width, height = self._idw.chip_pitch_nm
        scale_x = width / (pl.col("right") - pl.col("left"))
        scale_y = height / (pl.col("top") - pl.col("bottom"))

        return (
            self.range_in_chip.lazy()
            .join(coords, ("chip_x", "chip_y"))
            .select(
                pl.exclude("coord_x", "coord_y", "bottom", "left", "top", "right"),
                (pl.col("coord_x") - pl.col("left")) * scale_x,
                (pl.col("coord_y") - pl.col("bottom")) * scale_y,
            )
        )


def _reshape_rects(coords: pl.LazyFrame) -> pl.LazyFrame:
    bottom = pl.col("coord_y").gather_every(2)
    left = pl.col("coord_x").gather_every(2)
    top = pl.col("coord_y").gather_every(2, 1)
    right = pl.col("coord_x").gather_every(2, 1)

    return coords.select(
        pl.col("values").gather_every(2),
        polys=pl.concat_list(
            left, bottom, left, top, right, top, right, bottom
        ).reshape((-1, 4, 2)),
    )


class PlotData(Protocol):
    def flatten(self, criteria: int) -> pl.LazyFrame: ...

    def reshape(self, coords: pl.LazyFrame) -> pl.LazyFrame: ...


class DefectsMap(PlotData):
    def __init__(self, defects: pl.DataFrame):
        self._defects = defects.lazy()

    def flatten(self, criteria: int) -> pl.LazyFrame:
        return self._defects.select(
            "chip_x",
            "chip_y",
            "coord_x",
            "coord_y",
            values=values_expr(criteria, False),
        )

    def reshape(self, coords: pl.LazyFrame) -> pl.LazyFrame:
        return coords.select("values", x="coord_x", y="coord_y")


class SFovsMap(PlotData):
    def __init__(
        self,
        defects: pl.DataFrame,
        areas: pl.DataFrame,
    ):
        self._groups = (
            defects.lazy()
            .join(
                areas.lazy().select(
                    "area_no",
                    width=pl.col("mfov_width") / 22.0,
                    height=pl.col("mfov_height") / 22.0,
                ),
                "area_no",
            )
            .group_by("mfov_no", "sfov_no")
        )

    def flatten(self, criteria: int) -> pl.LazyFrame:
        return (
            self._groups.agg(
                pl.first("chip_x", "chip_y"),
                coord_x=pl.concat_list(
                    pl.first("mfov_x") + pl.first("sfov_x") - pl.first("width"),
                    pl.first("mfov_x") + pl.first("sfov_x") + pl.first("width"),
                ),
                coord_y=pl.concat_list(
                    pl.first("mfov_y") + pl.first("sfov_y") - pl.first("height"),
                    pl.first("mfov_y") + pl.first("sfov_y") + pl.first("height"),
                ),
                values=values_expr(criteria),
            )
            .drop("mfov_no", "sfov_no")
            .explode("coord_x", "coord_y")
        )

    def reshape(self, coords: pl.LazyFrame) -> pl.LazyFrame:
        return _reshape_rects(coords)


class MFovsMap(PlotData):
    def __init__(
        self,
        defects: pl.DataFrame,
        areas: pl.DataFrame,
    ):
        self._groups = (
            defects.lazy()
            .join(mfov_hexagons(areas.lazy()).group_by("area_no").all(), "area_no")
            .group_by("mfov_no")
        )

    def flatten(self, criteria: int) -> pl.LazyFrame:
        return (
            self._groups.agg(
                pl.first("chip_x", "chip_y", "mfov_x", "mfov_y", "x", "y"),
                values=values_expr(criteria),
            )
            .explode("x", "y")
            .select(
                "chip_x",
                "chip_y",
                (pl.col("mfov_x") + pl.col("x")).alias("coord_x"),
                (pl.col("mfov_y") + pl.col("y")).alias("coord_y"),
                "values",
            )
        )

    def reshape(self, coords: pl.LazyFrame) -> pl.LazyFrame:
        return coords.select(
            pl.col("values").gather_every(6),
            polys=pl.concat_list("coord_x", "coord_y").reshape((-1, 6, 2)),
        )


class RegionsMap(PlotData):
    def __init__(
        self,
        defects: pl.DataFrame,
        areas: pl.DataFrame,
        group_by: Iterable[str],
    ):
        self._groups = (
            defects.lazy()
            .join(
                areas.lazy().select(
                    "area_no",
                    width=pl.col("mfov_width") / 2.0,
                    height=pl.col("mfov_height") / 2.0,
                ),
                "area_no",
            )
            .with_columns(
                bottom=pl.col("mfov_y") - pl.col("height"),
                left=pl.col("mfov_x") - pl.col("width"),
                top=pl.col("mfov_y") + pl.col("height"),
                right=pl.col("mfov_x") + pl.col("width"),
            )
            .group_by(group_by)
        )

    def flatten(self, criteria: int) -> pl.LazyFrame:
        return (
            self._groups.agg(
                bottom=pl.col("bottom").min(),
                left=pl.col("left").min(),
                top=pl.col("top").max(),
                right=pl.col("right").max(),
                values=values_expr(criteria),
            )
            .select(
                "chip_x",
                "chip_y",
                pl.concat_list("left", "right").alias("coord_x"),
                pl.concat_list("bottom", "top").alias("coord_y"),
                "values",
            )
            .explode("coord_x", "coord_y")
        )

    def reshape(self, coords: pl.LazyFrame) -> pl.LazyFrame:
        return _reshape_rects(coords)


def create_plot_data(
    counting_level: int, defects: pl.DataFrame, areas: pl.DataFrame
) -> PlotData:
    match counting_level:
        case 1:  # sFOV単位で表示
            return SFovsMap(defects, areas)
        case 2:  # mFOV単位で表示
            return MFovsMap(defects, areas)
        case 3:  # Area単位で表示
            return RegionsMap(defects, areas, ("area_no", "chip_x", "chip_y"))
        case 4:  # Chip単位で表示
            return RegionsMap(defects, areas, ("chip_x", "chip_y"))
        case _:  # 欠陥点単位で表示
            return DefectsMap(defects)


def values_expr(criteria: int, agg: bool = True) -> pl.Expr:
    if agg:
        return (
            pl.col("num_in_cluster").sum()
            if criteria == 1
            else pl.col("abnormality").mean()
        )
    else:
        return (
            pl.when(pl.col("defect_class").is_between(0, 10))
            .then("defect_class")
            .otherwise(0)
            if criteria == 2
            else pl.col("abnormality")
        )


def scalar_mappable(
    criteria: int,
    values: pl.Series,
    vmin: float | None = None,
    vmax: float | None = None,
    cmap: str | Colormap | None = None,
) -> ScalarMappable:
    if criteria == 2:
        norm = Normalize(0, 10)
        cmap = ListedColormap(
            np.array(
                [
                    (0.0, 0.0, 0.0),  # Unknown or ADCなし
                    *mpl.colormaps.get_cmap("tab10").colors,
                ]
            ),
            "defect-class",
        )
    else:
        if vmin is None:
            vmin = values.min()
        if vmax is None:
            vmax = values.max()

        norm = Normalize(vmin, vmax)
        cmap = mpl.colormaps.get_cmap(cmap)

    return ScalarMappable(norm, cmap)


def add_wafer(ax: Axes, wafer_size_nm: float) -> None:
    radius = wafer_size_nm / 2000.0

    ax.add_patch(
        Circle(
            xy=(radius, radius),
            radius=radius,
            ec="black",
            lw=0.5,
            fill=False,
        )
    )


def add_chips(
    ax: Axes, chips: pl.DataFrame, bottom: int, left: int, top: int, right: int
) -> None:
    xy = (
        chips.lazy()
        .filter(
            pl.col("chip_x").is_between(left, right),
            pl.col("chip_y").is_between(bottom, top),
        )
        .select(
            # nm -> um
            pl.concat_list(
                "left", "bottom", "left", "top", "right", "top", "right", "bottom"
            ).explode()
            / 1000.0,
        )
        .collect()
        .to_numpy()
        .reshape(-1, 4, 2)
    )

    ax.add_patch(
        PathPatch(
            MplPath.make_compound_path_from_polys(xy),
            fill=False,
            color="gray",
            lw=0.5,
        )
    )


def plot_defects(
    plot_range: PlotRange,
    plot_data: PlotData,
    scope: int,
    criteria: int,
    fit_to_chip: bool = False,
    *,
    vmin: float | None = None,
    vmax: float | None = None,
    cmap: str | Colormap | None = "YlOrRd",
    size: float = 0.1,
) -> Figure:
    coords_lf = plot_data.flatten(criteria)

    if fit_to_chip:
        coords_lf = plot_range.fit_to_chip(coords_lf)

    # チップ内座標 -> ステージ座標
    coords_lf = coords_lf.join(plot_range.chips.lazy(), ("chip_x", "chip_y")).select(
        "values",
        # nm -> um
        (pl.col("coord_x") + pl.col("left")) / 1000.0,
        (pl.col("coord_y") + pl.col("bottom")) / 1000.0,
    )

    coords_lf = plot_data.reshape(coords_lf)

    match scope:
        case 1:
            scope_lf = plot_range.wafer_scope()
        case 2:
            scope_lf = plot_range.chip_scope()
        case _ if fit_to_chip:
            scope_lf = plot_range.chip_scope()
        case _:
            scope_lf = plot_range.auto_scope()

    coords_df, scope_df = pl.collect_all((coords_lf, scope_lf))

    fig = Figure()
    ax = fig.add_subplot()

    limits = scope_df.get_column("limits")
    ax.set_aspect("equal")
    ax.set_xlim(*limits[1::2])
    ax.set_ylim(*limits[::2])

    values = coords_df.get_column("values")
    smap = scalar_mappable(criteria, values, vmin, vmax, cmap)
    colors = smap.to_rgba(values.to_numpy())

    fig.colorbar(smap, ax=ax)

    if coords_df.width == 3:
        ax.scatter(
            coords_df.get_column("x").to_numpy(),
            coords_df.get_column("y").to_numpy(),
            s=size,
            c=colors,
            marker=",",
        )
    else:
        ax.add_collection(
            PolyCollection(coords_df.get_column("polys").to_numpy(), facecolors=colors)
        )

    add_wafer(ax, plot_range.idw.wafer_size_nm)
    add_chips(ax, plot_range.chips, *scope_df.get_column("chip"))

    return fig
