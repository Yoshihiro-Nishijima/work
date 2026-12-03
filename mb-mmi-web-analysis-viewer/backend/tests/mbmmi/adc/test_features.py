from importlib import resources
from os import fspath

import adbc_driver_sqlite.dbapi
import polars as pl
from mbmmi.adc.features import (
    MFOV_NO_ALIAS,
    SFOV_NO_ALIAS,
    concat_sfov_defect_features_csv_files,
    filter_by_auto_classification,
    filter_by_categories,
    filter_by_page,
    filter_by_user_annotation,
    sfov_defect_features_csv_path,
    sort_features,
)
from mbmmi.result import ResultPath


def test_sfov_defect_features_csv_path():
    mfov_no = 312
    sfov_no = 77
    result_path = ResultPath("..")

    path = (
        pl.DataFrame({MFOV_NO_ALIAS: [mfov_no], SFOV_NO_ALIAS: [sfov_no]})
        .select_seq(sfov_defect_features_csv_path(result_path))
        .item()
    )

    assert path == fspath(result_path.defect_features_csv(mfov_no, sfov_no))


def test_concat_sfov_defect_features_csv_files(tmp_path):
    defects: pl.DataFrame = (
        pl.LazyFrame()
        .select_seq(pl.int_range(1, 3, dtype=pl.UInt32).alias("mFOVno"))
        .join(
            pl.LazyFrame().select_seq(
                pl.int_range(1, 3, dtype=pl.UInt8).alias("sFOVno")
            ),
            how="cross",
        )
        .with_row_index("defectId", 1)
        .collect()
    )

    with adbc_driver_sqlite.dbapi.connect(
        uri := f"file:{tmp_path}?mode=memory&cache=shared"
    ):
        uri = f"sqlite:///{uri}"
        defects.write_database("defects", uri, engine="adbc")
        del defects

        features = concat_sfov_defect_features_csv_files(
            ResultPath("/tmp"),
            csv_path_factory=lambda _: pl.repeat(
                str(resources.files(__package__) / "DefectFeas.csv"), pl.len()
            ),
            uri=uri,
        )

    assert features[:, 0].equals(pl.Series("id", [1, 1, 2, 2]))
    assert features[:, 1].equals(pl.Series("iid", [1, 2, 1, 2]))


def test_filter_by_categories():
    df = pl.DataFrame({"category": [-1, 2, 5]}).with_row_index()

    assert df.filter(filter_by_categories([-1, 5]))[:, 0].to_list() == [0, 2]
    assert df.filter(filter_by_categories(None))[:, 0].to_list() == [0, 1, 2]


def test_filter_by_user_annotations():
    df = pl.DataFrame({"category": [-1, 0, 2, 5]}).with_row_index()

    assert df.filter(filter_by_user_annotation("-1"))[:, 0].to_list() == [0]
    assert df.filter(filter_by_user_annotation("none"))[:, 0].to_list() == [0, 1, 2, 3]
    assert df.filter(filter_by_user_annotation("any"))[:, 0].to_list() == [2, 3]


def test_filter_by_auto_classification():
    df = pl.DataFrame({"result": [-1, 0, 2, 5]}).with_row_index()

    assert df.filter(filter_by_auto_classification("-1"))[:, 0].to_list() == [0]
    assert df.filter(filter_by_auto_classification("none"))[:, 0].to_list() == [
        0,
        1,
        2,
        3,
    ]


def test_sort_features():
    df = pl.LazyFrame(
        {
            "ave_se": [4.0, 3.0, 2.0, 5.0],
            "doi_degree": [-2.0, 1.0, 3.0, -3.0],
            "category": [-1, 2, 0, 5],
        }
    ).with_row_index()

    assert sort_features(df, None, "on").collect()[:, "index"].to_list() == [0, 1, 2, 3]
    assert sort_features(df, None, "off").collect()[:, "index"].to_list() == [
        3,
        2,
        1,
        0,
    ]
    assert sort_features(df, "ave_se", "on").collect()[:, "ave_se"].to_list() == [
        2.0,
        3.0,
        4.0,
        5.0,
    ]
    assert sort_features(df, "abnormality", "on").collect()[
        :, "doi_degree"
    ].to_list() == [-2.0, -3.0, 1.0, 3.0]
    assert sort_features(df, "category", "off").collect()[:, "category"].to_list() == [
        5,
        2,
        0,
        -1,
    ]


def test_filter_by_page():
    df = pl.LazyFrame({"category": [-1, 0, 2, 5, 6, 7, 8]}).filter(
        filter_by_user_annotation("any")
    )

    page0 = filter_by_page(df, 0, data_per_page=3).collect()
    page1 = filter_by_page(df, 1, data_per_page=3).collect()

    assert page0.get_column("category").to_list() == [2, 5, 6]
    assert page0.select_seq(pl.col("page").unique()).item() == 0
    assert page0.select_seq(pl.col("num_pages").unique()).item() == 2

    assert page1.get_column("category").to_list() == [7, 8]
    assert page1.select_seq(pl.col("page").unique()).item() == 1
    assert page1.select_seq(pl.col("num_pages").unique()).item() == 2

    assert page0.equals(filter_by_page(df, -1, data_per_page=3).collect())
    assert page1.equals(filter_by_page(df, 2, data_per_page=3).collect())
