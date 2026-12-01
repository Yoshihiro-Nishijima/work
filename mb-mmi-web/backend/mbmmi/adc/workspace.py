import datetime
from collections.abc import Collection, Iterator, Sequence
from contextlib import suppress
from dataclasses import dataclass
from errno import EEXIST
from logging import Logger, getLogger
from mmap import ACCESS_READ, ACCESS_WRITE, MADV_RANDOM, mmap
from os import PathLike, chmod, mkdir, rename, symlink
from os.path import dirname, realpath
from pathlib import Path
from secrets import token_urlsafe
from subprocess import CalledProcessError
from tempfile import NamedTemporaryFile
from typing import Final

import polars as pl
from anyio import run_process, sleep_until
from polars.exceptions import PolarsError

from ..result import ResultPath
from .features import (
    concat_sfov_defect_features_csv_files,
    filter_by_auto_classification,
    filter_by_categories,
    filter_by_page,
    filter_by_user_annotation,
    sort_features,
)
from .path import ADCPath

ADC_WORKSPACE_PREFIX: Final[str] = "adc-"

_logger: Final[Logger] = getLogger(__name__)


def source_result(workspace: ADCPath) -> Path:
    return Path(workspace, "result")


def source_result_name(workspace: ADCPath) -> str:
    return source_result(workspace).readlink().name


def source_result_adc(workspace: ADCPath) -> ADCPath:
    return ADCPath(Path(workspace, "result", "ADC"))


def create_adc_workspace(
    dest: str | PathLike[str], result_dir: str | bytes | PathLike[str] | PathLike[bytes]
) -> str:
    real_result = realpath(result_dir, strict=True)
    dest_ = Path(dest)
    for _ in range(5):
        id_ = token_urlsafe()
        workspace = dest_ / f"{ADC_WORKSPACE_PREFIX}{id_}"
        try:
            workspace.mkdir()
            break
        except FileExistsError:
            continue
    else:
        raise FileExistsError(EEXIST, "No usable id found")

    symlink(real_result, workspace / "result")

    return id_


class DatabaseError(Exception):
    pass


def create_adc_input_files(workspace: ADCPath) -> bool:
    result_dir = source_result(workspace)
    result_adc = source_result_adc(workspace)

    try:
        # 圧縮されたArrowファイルを読む
        features = pl.read_ipc_stream(result_adc.defect_features(".arrows"))
        created = False
    except (OSError, PolarsError):
        import adbc_driver_manager

        try:
            features = concat_sfov_defect_features_csv_files(ResultPath(result_dir))
            created = True
        except adbc_driver_manager.DatabaseError as exc:
            # adbc_driver_manager.OperationalErrorがpickle不可
            # 別プロセスで実行すると例外をキャッチできない
            raise DatabaseError(str(exc)) from None

    # 無圧縮でワークスペースにArrowファイルを置く
    features.write_ipc(workspace.defect_features(), compression="uncompressed")

    schema = {"category": pl.UInt8}
    init = (
        pl.col("category")
        .append(pl.repeat(0, features.height, dtype=pl.UInt8))
        .head(features.height)
    )
    try:
        annotations = (
            pl.scan_csv(
                result_adc.annotation(".csv"),
                has_header=False,
                schema=schema,
                cache=False,
                glob=False,
            )
            .select_seq(init)
            .collect()
        )
    except (OSError, PolarsError):
        annotations = pl.LazyFrame(schema=schema).select_seq(init).collect()

    # categoryは単純なバイト列で記憶する
    with open(workspace.annotation(), "wb", buffering=0) as f:
        f.write(bytes(annotations.to_series()))

    return created


def cache_defect_features_file(workspace: ADCPath) -> None:
    with suppress(FileExistsError):
        mkdir(result_adc := source_result_adc(workspace))

    temp = NamedTemporaryFile(buffering=0, dir=result_adc)

    try:
        pl.read_ipc(workspace.defect_features(), memory_map=True).write_ipc_stream(
            temp.name, compression="zstd"
        )
        chmod(temp.fileno(), 0o644)
        rename(temp.name, result_adc.defect_features(".arrows"))
    finally:
        with suppress(FileNotFoundError):
            temp.close()


@dataclass(frozen=True)
class DefectFeaturesQuery:
    page: int = 0
    sort_key: str | None = None
    sort_ascending: str | None = None
    categories: Collection[int] | None = None
    user_annotation: str | None = None
    auto_classification: str | None = None

    def page_link(self, page: int) -> str:
        sort_key = (
            ""
            if self.sort_key is None or self.sort_key == "none"
            else f"&sort_key={self.sort_key}"
        )
        sort_ascending = (
            ""
            if self.sort_ascending is None
            else f"&sort_ascending={self.sort_ascending}"
        )
        user_annotation = (
            ""
            if self.user_annotation is None or self.user_annotation == "none"
            else f"&xlabel={self.user_annotation}"
        )
        auto_classification = (
            ""
            if self.auto_classification is None or self.auto_classification == "none"
            else f"&ylabel={self.auto_classification}"
        )
        categories = (
            ""
            if self.categories is None
            else "".join(f"&category={c}" for c in self.categories)
        )

        return (
            f"?page={page}{sort_key}{sort_ascending}"
            f"{user_annotation}{auto_classification}{categories}"
        )


class DefectAnnotationPage:
    @dataclass(frozen=True)
    class Defect:
        index: int
        mfov_no: int
        sfov_no: int
        defect_no: int
        cog_x: float
        cog_y: float
        category: int

        def image(self, result_name: str) -> str:
            return (
                f"/results/{result_name}/"
                f"{self.mfov_no}/{self.sfov_no}-{self.defect_no}-defect.png"
            )

    def __init__(
        self,
        features: pl.DataFrame,
        user_annotations: Sequence[int],
        auto_classifications: Sequence[int],
        *,
        num_links=10,
    ):
        self._features = features

        if features.height == 0:
            self._num_pages = 0
            self._no = 0
        else:
            self._num_pages = features.drop_in_place("num_pages").item(0)
            self._no = features.drop_in_place("page").item(0)

        self._links = range(
            max(self._no - num_links // 2, 0),
            min(self._no + num_links, self._num_pages),
        )
        self._user_annotations = user_annotations
        self._auto_classifications = auto_classifications

    @property
    def num_pages(self) -> int:
        return self._num_pages

    @property
    def no(self) -> int:
        return self._no

    @property
    def links(self) -> range:
        return self._links

    @property
    def user_annotations(self) -> Sequence[int]:
        return self._user_annotations

    @property
    def auto_classifications(self) -> Sequence[int]:
        return self._auto_classifications

    def iter_defects(self) -> Iterator["Defect"]:
        return (self.Defect(*row) for row in self._features.iter_rows())


def find_page(
    workspace: ADCPath, query: DefectFeaturesQuery, *, data_per_page=100
) -> DefectAnnotationPage:
    with (
        open(workspace.annotation(), "rb", buffering=0) as f,
        mmap(f.fileno(), 0, access=ACCESS_READ) as mm,
    ):
        category = _category_lazy_frame(mm).collect().to_series()

    schema = {"result": pl.Int8}
    init = pl.col("result").append(pl.repeat(None, category.len(), dtype=pl.Int8))
    try:
        result = (
            pl.scan_csv(
                workspace.result(),
                has_header=False,
                schema=schema,
                cache=False,
                glob=False,
            )
            .select_seq(init)
            .head(category.len())
            .collect()
            .to_series()
        )
        auto_classifications = result.unique().drop_nulls().sort(in_place=True)
    except (OSError, PolarsError):
        result = pl.LazyFrame(schema=schema).select_seq(init).collect().to_series()
        auto_classifications = []

    features = (
        pl.scan_ipc(workspace.defect_features(), cache=False, memory_map=True)
        .with_row_index(offset=1)
        .with_columns_seq(category, result)
    )
    predicates = (
        filter_by_categories(query.categories),
        filter_by_user_annotation(query.user_annotation),
        filter_by_auto_classification(query.auto_classification),
    )

    if (
        predicates[0] is not True
        or predicates[1] is not True
        or predicates[2] is not True
    ):
        features = features.filter(*predicates)

    return DefectAnnotationPage(
        filter_by_page(
            sort_features(features, query.sort_key, query.sort_ascending),
            query.page,
            data_per_page=data_per_page,
        )
        .select_seq(
            "index",
            "id",
            "iid",
            pl.col("idx") + 1,
            "cog_x",
            "cog_y",
            "category",
            "page",
            "num_pages",
        )
        .collect(),
        category.unique().sort(in_place=True),
        auto_classifications,
    )


def annotate_defects(
    workspace: ADCPath, categories: Collection[tuple[int, int] | Sequence[int]]
) -> None:
    with (
        open(workspace.annotation(), "rb+", buffering=0) as f,
        mmap(f.fileno(), 0, access=ACCESS_WRITE) as mm,
    ):
        mm.madvise(MADV_RANDOM)

        for vals in categories:
            if len(vals) > 1 and (index := vals[0]) > 0:
                mm[index - 1] = vals[1]


def save_annotation_csv(
    workspace: ADCPath, dest: str | bytes | PathLike[str] | PathLike[bytes]
) -> None:
    with (
        open(workspace.annotation(), "rb", buffering=0) as f,
        mmap(f.fileno(), 0, access=ACCESS_READ) as mm,
    ):
        temp = NamedTemporaryFile(buffering=0, dir=dirname(dest))

        try:
            _category_lazy_frame(mm).sink_csv(temp.name, include_header=False)
            chmod(temp.fileno(), 0o644)
            rename(temp.name, dest)
        finally:
            with suppress(FileNotFoundError):
                temp.close()


def _category_lazy_frame(mm: mmap) -> pl.LazyFrame:
    return pl.LazyFrame(memoryview(mm), schema={"category": pl.UInt8})


async def clean_adc_workspaces(
    workspace_root: str | bytes | PathLike[str],
    *,
    keep_days: int | None,
) -> None:
    await run_process(
        [
            "find",
            "-mindepth",
            "1",
            "-maxdepth",
            "1",
            "-name",
            f"{ADC_WORKSPACE_PREFIX}*",
            "-type",
            "d",
            *(("-mtime", f"{keep_days - 1:+d}") if keep_days is not None else ()),
            "-exec",
            "rm",
            "--recursive",
            "{}",
            "+",
        ],
        cwd=workspace_root,
    )


async def clean_adc_workspaces_periodically(
    workspace_root: str | bytes | PathLike[str],
    *,
    keep_days: int = 1,
    at: datetime.time | None = None,
) -> None:
    try:
        await clean_adc_workspaces(workspace_root, keep_days=None)
        _logger.info("clean ADC workspaces")
    except CalledProcessError:
        _logger.exception("failed to clean ADC workspaces")

    today = datetime.date.today
    day = datetime.timedelta(days=1)
    combine = datetime.datetime.combine

    if not at:
        at = datetime.time(1, 30)

    while True:
        await sleep_until(combine(today() + day, at).timestamp())

        try:
            await clean_adc_workspaces(workspace_root, keep_days=keep_days)
            _logger.info("clean ADC workspaces")
        except CalledProcessError:
            _logger.exception("failed to clean ADC workspaces")
