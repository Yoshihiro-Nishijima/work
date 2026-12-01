from collections.abc import Collection, Mapping
from os import fspath
from typing import Final

import polars as pl
from sqlalchemy import select

from ..result import ResultPath
from ..result.image import Defect

MFOV_NO_ALIAS: Final[str] = "id"
SFOV_NO_ALIAS: Final[str] = "iid"
SFOV_DEFECT_FEATURES_SCHEMA: Final[Mapping[str, pl.DataType]] = {
    "idx": pl.UInt8,
    "area": pl.Float64,
    "rect_left": pl.Int16,
    "rect_top": pl.Int16,
    "rect_right": pl.Int16,
    "rect_bottom": pl.Int16,
    "cog_x": pl.Float64,
    "cog_y": pl.Float64,
    "sub": pl.Float64,
    "hog_sub": pl.Float64,
    "mm_sad": pl.Float64,
    "sub_crct": pl.Float64,
    "hog_sub_crct": pl.Float64,
    "doi_degree": pl.Float64,
    "sub_wnd_crct": pl.Float64,
    "dod_wnd_crct": pl.Float64,
    "cluster_idx": pl.Float64,
    "ave_se": pl.Float64,
    "stdev_se": pl.Float64,
    "ave_subse": pl.Float64,
    "stdev_subse": pl.Float64,
    "ref_edge": pl.Float64,
    "tst_edge": pl.Float64,
    "ref_edge_bias": pl.Float64,
    "tst_edge_bias": pl.Float64,
    "peri_length": pl.Float64,
    "circularity": pl.Float64,
    "rect_aratio": pl.Float64,
    "rect_h2vratio": pl.Float64,
    "pattern_area_doi": pl.Float64,
    "pattern_area_ave_tst": pl.Float64,
    "pattern_area_ave_ref": pl.Float64,
    "pattern_se_doi": pl.Float64,
    "pattern_se_ave_tst": pl.Float64,
    "pattern_se_ave_ref": pl.Float64,
}

_DEFECTS_QUERY: Final[str] = str(
    select(
        Defect.mfov_no.label(MFOV_NO_ALIAS), Defect.sfov_no.label(SFOV_NO_ALIAS)
    ).order_by(Defect.defect_id)
)


def sfov_defect_features_csv_path(result_path: ResultPath) -> pl.Expr:
    return pl.format(
        "{}/{}/{}_features.csv",
        pl.lit(fspath(result_path)),
        pl.col(MFOV_NO_ALIAS).cast(pl.Utf8).str.zfill(7),
        pl.col(SFOV_NO_ALIAS).cast(pl.Utf8).str.zfill(3),
    )


def concat_sfov_defect_features_csv_files(
    result_path: ResultPath,
    *,
    csv_path_factory=sfov_defect_features_csv_path,
    uri: str | None = None,
) -> pl.DataFrame:
    ids = pl.read_database_uri(
        _DEFECTS_QUERY,
        f"sqlite:///file:{fspath(result_path.images_db())}?immutable=true"
        if uri is None
        else uri,
        engine="adbc",
        schema_overrides={MFOV_NO_ALIAS: pl.UInt32, SFOV_NO_ALIAS: pl.UInt8},
    )

    if ids.is_empty():
        return pl.DataFrame(schema=SFOV_DEFECT_FEATURES_SCHEMA)

    return ids.hstack(
        pl.scan_csv(
            ids.lazy()
            .unique((MFOV_NO_ALIAS, SFOV_NO_ALIAS), maintain_order=True)
            .select_seq(csv_path_factory(result_path))
            .collect()
            .to_series()
            .to_list(),
            has_header=False,
            schema=SFOV_DEFECT_FEATURES_SCHEMA,
            cache=False,
            glob=False,
        ).collect(),
        in_place=True,
    )


def filter_by_categories(categories: Collection[int] | None) -> pl.Expr | bool:
    return pl.col("category").is_in(categories) if categories is not None else True


def filter_by_user_annotation(category: str | None) -> pl.Expr | bool:
    match category:
        case "none" | None:
            return True
        case "any":
            return pl.col("category") > 0

    try:
        return pl.col("category") == int(category)
    except ValueError:
        return True


def filter_by_auto_classification(category: str | None) -> pl.Expr | bool:
    if category == "none" or category is None:
        return True

    try:
        return pl.col("result") == int(category)
    except ValueError:
        return True


def sort_features(
    features: pl.LazyFrame, key: str | None, ascending: str | None
) -> pl.LazyFrame:
    descending = ascending != "on"

    if key in SFOV_DEFECT_FEATURES_SCHEMA or key == "category":
        return features.sort(key, descending=descending, maintain_order=True)
    elif key == "abnormality":
        # Abnormalityはdoi_degreeの並びと同じ
        # ---
        # abnormality = np.log10(
        #     doi_degree,
        #     out=np.zeros_like(doi_degree),
        #     where=(doi_degree > 0),
        # )
        return features.sort(
            pl.col("doi_degree").clip(lower_bound=0),
            descending=descending,
            maintain_order=True,
        )
    elif descending:
        return features.sort("index", descending=True, maintain_order=True)
    else:
        return features


def filter_by_page(
    features: pl.LazyFrame, page: int, *, data_per_page: int
) -> pl.LazyFrame:
    page_ = pl.col("page")

    return features.with_columns(
        page=pl.int_range(pl.len(), dtype=pl.UInt32) // data_per_page,
        num_pages=(pl.len() / data_per_page).ceil().cast(pl.UInt32),
    ).filter(page_ == pl.lit(page).clip(0, page_.max()))
