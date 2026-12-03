from collections.abc import Collection
from importlib import resources
from os import fspath
from pathlib import PurePath
from typing import cast

import adbc_driver_manager
import adbc_driver_sqlite.dbapi
import numpy as np
import polars as pl
import pytest
from matplotlib.figure import Figure
from mbmmi.adc.plot import (
    DefectsMap,
    MFovsMap,
    PlotRange,
    RegionsMap,
    SFovsMap,
    add_chips,
    areas_dataframe,
    chips_dataframe,
    create_plot_data,
    filter_defects,
    grouping,
    load_defects,
    load_filter_options,
    mfov_hexagons,
    plot_defects,
    scalar_mappable,
    values_expr,
)
from mbmmi.idw import create_idw
from orjson import loads


@pytest.fixture(scope="module")
def idw():
    with open(cast(PurePath, resources.files(__package__)).parent / "idw.json") as f:
        return create_idw(loads(f.read()))


def test_load_filter_options(tmp_path):
    database_file = tmp_path / "images.db"

    with adbc_driver_sqlite.dbapi.connect(fspath(database_file)) as conn:
        pl.DataFrame(
            [(5, 2, 70), (5, 2, 71)],
            schema={
                "chipX": pl.Int16,
                "chipY": pl.Int16,
                "mFOVno": pl.UInt32,
            },
            orient="row",
        ).write_database("defects", conn, engine="adbc")

        pl.DataFrame(
            [(70, 1), (71, 1)],
            schema={
                "mfovNo": pl.UInt32,
                "seqNo": pl.UInt16,
            },
            orient="row",
        ).write_database("mfovs", conn, engine="adbc")

        pl.DataFrame(
            [(1, 1)],
            schema={"seqNo": pl.UInt16, "areaNo": pl.UInt16},
            orient="row",
        ).write_database("msrs", conn, engine="adbc")

    options = load_filter_options(database_file)
    assert options.area_nos.to_list() == [1]
    assert options.mfov_nos.to_list() == [70, 71]
    assert options.chip_xs.to_list() == [5]
    assert options.chip_ys.to_list() == [2]


def test_load_defects(tmp_path):
    database_file = tmp_path / "images.db"

    with adbc_driver_sqlite.dbapi.connect(fspath(database_file)) as conn:
        pl.DataFrame(
            [(0, 1, 200000000.0, 300000000.0, 100.0, 10, 70, 50)],
            schema={
                "chipX": pl.Int16,
                "chipY": pl.Int16,
                "coordX": pl.Float64,
                "coordY": pl.Float64,
                "abnormality": pl.Float64,
                "defectClass": pl.Int8,
                "mFOVno": pl.UInt32,
                "sFOVno": pl.UInt8,
            },
            orient="row",
        ).write_database("defects", conn, engine="adbc")

        pl.DataFrame(
            [(70, 5, 33285, 2518057)],
            schema={
                "mfovNo": pl.UInt32,
                "seqNo": pl.UInt16,
                "mfovX": pl.UInt32,
                "mfovY": pl.UInt32,
            },
            orient="row",
        ).write_database("mfovs", conn, engine="adbc")

        pl.DataFrame(
            [(50, 47839, -71)],
            schema={"sfovNo": pl.UInt8, "x": pl.Int32, "y": pl.Int32},
            orient="row",
        ).write_database("sfovs", conn, engine="adbc")

        pl.DataFrame(
            [(5, 2)],
            schema={"seqNo": pl.UInt16, "areaNo": pl.UInt16},
            orient="row",
        ).write_database("msrs", conn, engine="adbc")

    assert load_defects(database_file).equals(
        pl.DataFrame(
            [
                (
                    2,
                    70,
                    50,
                    0,
                    1,
                    200000000.0,
                    300000000.0,
                    100.0,
                    10,
                    33285,
                    2518057,
                    47839,
                    -71,
                    1,
                )
            ],
            schema={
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
                "num_in_cluster": pl.UInt32,
            },
            orient="row",
        )
    )
    assert load_defects(database_file, chip_x=0).height == 1
    assert load_defects(database_file, chip_x=1).height == 0
    assert load_defects(database_file, chip_y=0).height == 0
    assert load_defects(database_file, chip_y=1).height == 1
    assert load_defects(database_file, area_no=1).height == 0
    assert load_defects(database_file, area_no=2).height == 1
    assert load_defects(database_file, mfov_no=50).height == 0
    assert load_defects(database_file, mfov_no=70).height == 1
    assert load_defects(database_file, abnormality=99.9).height == 1
    assert load_defects(database_file, abnormality=100.0).height == 0
    assert load_defects(database_file, defect_class=1).height == 0
    assert load_defects(database_file, defect_class=10).height == 1
    assert load_defects(database_file, defect_class=[1, 10]).height == 1


def test_filter_defects_by_chip_x():
    defects = filter_defects(
        pl.LazyFrame({"chip_x": [1, 2]}, schema={"chip_x": pl.UInt32}), chip_x=2
    ).collect()

    assert defects[:, 0].to_list() == [2]


def test_filter_defects_by_chip_y():
    defects = filter_defects(
        pl.LazyFrame({"chip_y": [1, 2]}, schema={"chip_y": pl.UInt32}), chip_y=1
    ).collect()

    assert defects[:, 0].to_list() == [1]


def test_filter_defects_by_area_no():
    defects = filter_defects(
        pl.LazyFrame({"area_no": [1, 2]}, schema={"area_no": pl.UInt16}), area_no=1
    ).collect()

    assert defects[:, 0].to_list() == [1]


def test_filter_defects_by_mfov_no():
    defects = filter_defects(
        pl.LazyFrame({"mfov_no": [1, 2]}, schema={"mfov_no": pl.UInt16}), mfov_no=2
    ).collect()

    assert defects[:, 0].to_list() == [2]


def test_filter_defects_by_abnormality():
    defects = filter_defects(
        pl.LazyFrame(
            {"abnormality": [1.0, 2.0, 3.0]}, schema={"abnormality": pl.Float64}
        ),
        abnormality=1.0,
    ).collect()

    assert defects[:, 0].to_list() == [2.0, 3.0]


def test_filter_defects_by_defect_class():
    defects = pl.LazyFrame(
        {"defect_class": [1, 2, 3]}, schema={"defect_class": pl.Int8}
    )

    assert filter_defects(defects, defect_class=[1, 2]).collect()[:, 0].to_list() == [
        1,
        2,
    ]
    assert filter_defects(defects, defect_class=3).collect()[:, 0].to_list() == [3]


def test_grouping():
    defects = pl.LazyFrame(
        {
            "mfov_no": [1, 1, 1, 2],
            "coord_x": [1.0, 2.0, 4.0, 5.0],
            "coord_y": [1.0, 2.0, 4.0, 5.0],
            "abnormality": [3.0, 5.0, 1.0, 0.0],
        },
        schema={
            "mfov_no": pl.UInt32,
            "coord_x": pl.Float64,
            "coord_y": pl.Float64,
            "abnormality": pl.Float64,
        },
    ).with_row_index()

    groups = (
        defects.group_by("mfov_no")
        .map_groups(lambda df: grouping(df, 2), schema=None)
        .sort("index")
        .collect()
    )

    assert groups.equals(
        defects.slice(1).with_columns(pl.Series("num_in_cluster", [2, 1, 1])).collect()
    )


def test_mfov_hexagons():
    hexagons = mfov_hexagons(
        pl.LazyFrame(
            {"area_no": [1, 2], "mfov_width": [44, 22], "mfov_height": [22, 44]},
            schema={
                "area_no": pl.UInt16,
                "mfov_width": pl.UInt32,
                "mfov_height": pl.UInt32,
            },
        )
    ).collect()

    area_nos = hexagons.get_column("area_no").to_list()
    xs = hexagons.get_column("x").floor().to_list()
    ys = hexagons.get_column("y").floor().to_list()

    assert area_nos[:6] == [1, 1, 1, 1, 1, 1]
    assert area_nos[6:] == [2, 2, 2, 2, 2, 2]
    assert xs[:6] == [22.0, 12.0, -12.0, -22.0, -12.0, 12.0]
    assert xs[6:] == [11.0, 6.0, -6.0, -11.0, -6.0, 6.0]
    assert ys[:6] == [0.0, 11.0, 11.0, 0.0, -11.0, -11.0]
    assert ys[6:] == [0.0, 22.0, 22.0, 0.0, -22.0, -22.0]


class TestPlotRange:
    @pytest.fixture(scope="class")
    def plot_range(self, idw) -> PlotRange:
        defects = pl.DataFrame(
            {
                "area_no": [1, 1],
                "chip_x": [1, 1],
                "chip_y": [-1, -1],
                "mfov_x": [200000, 200000],
                "mfov_y": [100000, 300000],
            },
            schema={
                "area_no": pl.UInt16,
                "chip_x": pl.Int16,
                "chip_y": pl.Int16,
                "mfov_x": pl.Int64,
                "mfov_y": pl.Int64,
            },
        )

        return PlotRange(idw, defects)

    def test_range(self, plot_range):
        range_ = plot_range.range_in_chip

        assert range_[0, "chip_x"] == 1
        assert range_[0, "chip_y"] == -1
        assert range_[0, "bottom"] == 42895.5
        assert range_[0, "left"] == 133960.0
        assert range_[0, "top"] == 357104.5
        assert range_[0, "right"] == 266040.0

    def test_auto_scope(self, plot_range):
        scope = plot_range.auto_scope().collect()

        assert scope["chip"].to_list() == [-1, 1, -1, 1]
        assert scope["limits"].to_list() == [
            120042.8955,
            160133.96,
            120357.1045,
            160266.04,
        ]

    def test_wafer_scope(self, plot_range):
        scope = plot_range.wafer_scope().collect()

        assert scope["chip"].to_list() == [-7, -7, 8, 8]
        assert scope["limits"].to_list() == [0.0, 0.0, 300000.0, 300000.0]

    def test_chip_scope(self, plot_range):
        scope = plot_range.chip_scope().collect()

        assert scope["chip"].to_list() == [-1, 1, -1, 1]
        assert scope["limits"].to_list() == [120000.0, 160000.0, 140000.0, 180000.0]

    def test_fit_to_chip(self, plot_range):
        coords = pl.DataFrame(
            {
                "chip_x": [1],
                "chip_y": [-1],
                "coord_x": [200000.0],
                "coord_y": [200000.0],
            },
            schema={
                "chip_x": pl.Int16,
                "chip_y": pl.Int16,
                "coord_x": pl.Float64,
                "coord_y": pl.Float64,
            },
        )
        result = plot_range.fit_to_chip(coords.lazy()).collect()

        assert result[0, "coord_x"] == 10000000.0
        assert result[0, "coord_y"] == 10000000.0


class TestDefectsMap:
    @pytest.fixture(scope="class")
    def defects(self) -> pl.DataFrame:
        return pl.DataFrame(
            {
                "area_no": [1, 1],
                "chip_x": [0, 0],
                "chip_y": [0, 0],
                "coord_x": [10000000.0, 15000000.0],
                "coord_y": [5000000.0, 20000000.0],
                "mfov_x": [10000000, 10000000],
                "mfov_y": [5000000, 5000000],
                "abnormality": [30.0, 0.0],
            },
            schema={
                "area_no": pl.UInt16,
                "chip_x": pl.Int16,
                "chip_y": pl.Int16,
                "coord_x": pl.Float64,
                "coord_y": pl.Float64,
                "mfov_x": pl.Int64,
                "mfov_y": pl.Int64,
                "abnormality": pl.Float64,
            },
        )

    def test_plot_data(self, defects):
        defects_map = DefectsMap(defects)

        coords1 = defects_map.flatten(0)
        assert list(coords1.collect_schema().items()) == [
            ("chip_x", pl.Int16),
            ("chip_y", pl.Int16),
            ("coord_x", pl.Float64),
            ("coord_y", pl.Float64),
            ("values", pl.Float64),
        ]

        coords2 = defects_map.reshape(coords1).collect()
        assert coords2["x"].to_list() == [10000000.0, 15000000.0]
        assert coords2["y"].to_list() == [5000000.0, 20000000.0]
        assert coords2["values"].sort().to_list() == [0.0, 30.0]

    def test_plot_defects(self, idw, defects):
        try:
            plot_defects(PlotRange(idw, defects), DefectsMap(defects), 0, 0, False)
        except Exception as exc:
            pytest.fail(f"Unexpected exception raised: {exc}")


class TestSFovsMap:
    @pytest.fixture(scope="class")
    def defects(self) -> pl.DataFrame:
        return pl.DataFrame(
            {
                "area_no": [1, 1],
                "mfov_no": [1, 1],
                "sfov_no": [1, 2],
                "chip_x": [0, 0],
                "chip_y": [0, 0],
                "coord_x": [0.0, 0.0],
                "coord_y": [0.0, 0.0],
                "mfov_x": [10000000, 10000000],
                "mfov_y": [5000000, 5000000],
                "sfov_x": [0, 11983],
                "sfov_y": [0, -12],
                "abnormality": [30.0, 0.0],
                "num_in_cluster": [1, 5],
            },
            schema={
                "area_no": pl.UInt16,
                "mfov_no": pl.UInt32,
                "sfov_no": pl.UInt8,
                "chip_x": pl.Int16,
                "chip_y": pl.Int16,
                "coord_x": pl.Float64,
                "coord_y": pl.Float64,
                "mfov_x": pl.Int64,
                "mfov_y": pl.Int64,
                "sfov_x": pl.Int32,
                "sfov_y": pl.Int32,
                "abnormality": pl.Float64,
                "num_in_cluster": pl.UInt8,
            },
        )

    def test_plot_data(self, idw, defects):
        sfovs_map = SFovsMap(defects, areas_dataframe(idw))

        coords1 = sfovs_map.flatten(0)
        assert list(coords1.collect_schema().items()) == [
            ("chip_x", pl.Int16),
            ("chip_y", pl.Int16),
            ("coord_x", pl.Float64),
            ("coord_y", pl.Float64),
            ("values", pl.Float64),
        ]

        coords2 = sfovs_map.reshape(coords1).collect()
        assert coords2["polys"].to_numpy().shape == (2, 4, 2)
        assert coords2["values"].sort().to_list() == [0.0, 30.0]

    def test_plot_defects(self, idw, defects):
        try:
            plot_defects(
                PlotRange(idw, defects),
                SFovsMap(defects, areas_dataframe(idw)),
                2,
                0,
                True,
            )
        except Exception as exc:
            pytest.fail(f"Unexpected exception raised: {exc}")


class TestMFovsMap:
    @pytest.fixture(scope="class")
    def defects(self) -> pl.DataFrame:
        return pl.DataFrame(
            {
                "area_no": [1, 1],
                "mfov_no": [1, 2],
                "sfov_no": [1, 1],
                "chip_x": [0, 0],
                "chip_y": [0, 0],
                "coord_x": [0.0, 0.0],
                "coord_y": [0.0, 0.0],
                "mfov_x": [10000000, 10000000],
                "mfov_y": [5000000, 6000000],
                "abnormality": [30.0, 0.0],
                "num_in_cluster": [1, 5],
            },
            schema={
                "area_no": pl.UInt16,
                "mfov_no": pl.UInt32,
                "sfov_no": pl.UInt8,
                "chip_x": pl.Int16,
                "chip_y": pl.Int16,
                "coord_x": pl.Float64,
                "coord_y": pl.Float64,
                "mfov_x": pl.Int64,
                "mfov_y": pl.Int64,
                "abnormality": pl.Float64,
                "num_in_cluster": pl.UInt8,
            },
        )

    def test_plot_data(self, idw, defects):
        mfovs_map = MFovsMap(defects, areas_dataframe(idw))

        coords1 = mfovs_map.flatten(0)
        assert list(coords1.collect_schema().items()) == [
            ("chip_x", pl.Int16),
            ("chip_y", pl.Int16),
            ("coord_x", pl.Float64),
            ("coord_y", pl.Float64),
            ("values", pl.Float64),
        ]

        coords2 = mfovs_map.reshape(coords1).collect()
        assert coords2["polys"].to_numpy().shape == (2, 6, 2)
        assert coords2["values"].sort().to_list() == [0.0, 30.0]

    def test_plot_defects(self, idw, defects):
        try:
            plot_defects(
                PlotRange(idw, defects),
                MFovsMap(defects, areas_dataframe(idw)),
                2,
                0,
                True,
            )
        except Exception as exc:
            pytest.fail(f"Unexpected exception raised: {exc}")


class TestRegionsMap:
    @pytest.fixture(scope="class")
    def defects(self) -> pl.DataFrame:
        return pl.DataFrame(
            {
                "area_no": [1, 1],
                "mfov_no": [1, 2],
                "sfov_no": [1, 1],
                "chip_x": [0, 1],
                "chip_y": [0, 1],
                "coord_x": [0.0, 0.0],
                "coord_y": [0.0, 0.0],
                "mfov_x": [10000000, 10000000],
                "mfov_y": [5000000, 6000000],
                "abnormality": [30.0, 0.0],
                "num_in_cluster": [1, 5],
            },
            schema={
                "area_no": pl.UInt16,
                "mfov_no": pl.UInt32,
                "sfov_no": pl.UInt8,
                "chip_x": pl.Int16,
                "chip_y": pl.Int16,
                "coord_x": pl.Float64,
                "coord_y": pl.Float64,
                "mfov_x": pl.Int64,
                "mfov_y": pl.Int64,
                "abnormality": pl.Float64,
                "num_in_cluster": pl.UInt8,
            },
        )

    def test_plot_data(self, idw, defects):
        regions_map = RegionsMap(
            defects, areas_dataframe(idw), ("area_no", "chip_x", "chip_y")
        )

        coords1 = regions_map.flatten(0)
        assert list(coords1.collect_schema().items()) == [
            ("chip_x", pl.Int16),
            ("chip_y", pl.Int16),
            ("coord_x", pl.Float64),
            ("coord_y", pl.Float64),
            ("values", pl.Float64),
        ]

        coords2 = regions_map.reshape(coords1).collect()
        assert coords2["polys"].to_numpy().shape == (2, 4, 2)
        assert coords2["values"].sort().to_list() == [0.0, 30.0]

    def test_plot_defects(self, idw, defects):
        try:
            plot_defects(
                PlotRange(idw, defects),
                RegionsMap(
                    defects, areas_dataframe(idw), ("area_no", "chip_x", "chip_y")
                ),
                0,
                0,
                True,
            )
        except Exception as exc:
            pytest.fail(f"Unexpected exception raised: {exc}")


def test_create_plot_data():
    defects = pl.DataFrame()
    areas = pl.DataFrame()

    assert isinstance(create_plot_data(0, defects, areas), DefectsMap)
    assert isinstance(create_plot_data(1, defects, areas), SFovsMap)
    assert isinstance(create_plot_data(2, defects, areas), MFovsMap)
    assert isinstance(create_plot_data(3, defects, areas), RegionsMap)
    assert isinstance(create_plot_data(4, defects, areas), RegionsMap)


def test_values_expr_defect_class():
    defects = pl.DataFrame([[-1, 0, 10, 11]], schema={"defect_class": pl.Int8})
    values = defects.select(values_expr(2, False))

    assert values.to_series().to_list() == [0, 0, 10, 0]


def test_scalar_mappable_defect_class():
    smap = scalar_mappable(2, pl.Series())

    norm = smap.norm
    assert norm.vmin == 0
    assert norm.vmax == 10

    colors = smap.cmap(range(11))
    assert len(colors) == len(np.unique(colors, axis=0))
    assert tuple(colors[0]) == (0.0, 0.0, 0.0, 1.0)


def test_add_chips(idw):
    fig = Figure()
    ax = fig.add_subplot()

    add_chips(ax, chips_dataframe(idw), 0, 1, 3, 2)

    vertices = ax.patches[0].get_path().vertices
    assert len(vertices) // 5 == 8  # 1つのチップを描画するのに5つの座標を使用する
    assert np.array_equal(
        vertices[:4],
        np.array(
            [
                [160000.0, 140000.0],
                [160000.0, 160000.0],
                [180000.0, 160000.0],
                [180000.0, 140000.0],
            ]
        ),
    )


def test_load_defects_programming_error(tmp_path, monkeypatch):
    """load_defects 処理で ProgrammingError 発生"""
    database_file = tmp_path / "images.db"

    class DummyCursor:
        def execute(self, *args, **kwargs):
            exc = adbc_driver_manager.ProgrammingError.__new__(
                adbc_driver_manager.ProgrammingError
            )
            raise exc

        def fetch_arrow_table(self):
            pytest.fail("should not be called")

        def __enter__(self):
            return self

        def __exit__(self, *exc):
            return False

    class DummyConn:
        def cursor(self):
            return DummyCursor()

        def __enter__(self):
            return self

        def __exit__(self, *exc):
            return False

    monkeypatch.setattr(
        adbc_driver_sqlite.dbapi,
        "connect",
        lambda *args, **kwargs: DummyConn(),
    )

    with pytest.raises(adbc_driver_manager.ProgrammingError):
        load_defects(database_file)


def test_filter_defects_typeerror():
    """filter_defects 処理で TypeError 発生"""
    defects = pl.LazyFrame({"a": [1, 2, 3]})

    class BadCollection(Collection):
        def __contains__(self, x):
            return False

        def __iter__(self):
            raise TypeError("boom")

        def __len__(self):
            return 0

    result = filter_defects(defects, defect_class=BadCollection())

    assert result.collect().equals(defects.collect())


def test_plot_range_areas_property(idw):
    """areasプロパティの取得"""
    pr = PlotRange(idw, pl.DataFrame())
    areas = pr.areas

    assert isinstance(areas, pl.DataFrame)
    assert set(areas.columns) == {"area_no", "mfov_width", "mfov_height"}


def test_load_defects_grouping_distance_um(tmp_path):
    """load_defects に grouping_distance_um を指定"""
    database_file = tmp_path / "images.db"

    with adbc_driver_sqlite.dbapi.connect(fspath(database_file)) as conn:
        pl.DataFrame(
            [
                (0, 0, 0.0, 0.0, 10.0, 1, 1, 1),
                (0, 0, 10.0, 0.0, 20.0, 1, 1, 2),
                (0, 0, 0.0, 10.0, 30.0, 1, 1, 3),
            ],
            schema={
                "chipX": pl.Int16,
                "chipY": pl.Int16,
                "coordX": pl.Float64,
                "coordY": pl.Float64,
                "abnormality": pl.Float64,
                "defectClass": pl.Int8,
                "mFOVno": pl.UInt32,
                "sFOVno": pl.UInt8,
            },
            orient="row",
        ).write_database("defects", conn, engine="adbc")

        pl.DataFrame(
            [(1, 1, 0, 0)],
            schema={
                "mfovNo": pl.UInt32,
                "seqNo": pl.UInt16,
                "mfovX": pl.UInt32,
                "mfovY": pl.UInt32,
            },
            orient="row",
        ).write_database("mfovs", conn, engine="adbc")

        pl.DataFrame(
            [(1, 0, 0), (2, 0, 0), (3, 0, 0)],
            schema={"sfovNo": pl.UInt8, "x": pl.Int32, "y": pl.Int32},
            orient="row",
        ).write_database("sfovs", conn, engine="adbc")

        pl.DataFrame(
            [(1, 1)],
            schema={"seqNo": pl.UInt16, "areaNo": pl.UInt16},
            orient="row",
        ).write_database("msrs", conn, engine="adbc")

    df = load_defects(database_file, grouping_distance_um=1000.0)

    assert "num_in_cluster" in df.columns
    assert df.height == 1
    assert df["num_in_cluster"][0] == 3


def test_plot_defects_scope_wafer(idw):
    """plot_defects に scope=1 を指定"""
    defects = pl.DataFrame(
        {
            "area_no": [1],
            "chip_x": [0],
            "chip_y": [0],
            "coord_x": [0.0],
            "coord_y": [0.0],
            "mfov_x": [0],
            "mfov_y": [0],
            "abnormality": [1.0],
            "num_in_cluster": [1],
        },
        schema={
            "area_no": pl.UInt16,
            "chip_x": pl.Int16,
            "chip_y": pl.Int16,
            "coord_x": pl.Float64,
            "coord_y": pl.Float64,
            "mfov_x": pl.Int64,
            "mfov_y": pl.Int64,
            "abnormality": pl.Float64,
            "num_in_cluster": pl.UInt32,
        },
    )

    fig = plot_defects(
        plot_range=PlotRange(idw, defects),
        plot_data=DefectsMap(defects),
        scope=1,
        criteria=0,
        fit_to_chip=False,
    )

    assert isinstance(fig, Figure)
