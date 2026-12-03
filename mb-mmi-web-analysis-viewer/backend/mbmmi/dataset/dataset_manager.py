import logging
import shutil
from datetime import datetime, timedelta
from os import PathLike
from typing import Any, Callable

import anyio
import polars as pl
from pydantic import FilePath
from sqlalchemy import delete as sql_delete
from sqlalchemy import select

from mbmmi.db import create_engine_readwrite
from mbmmi.db.query import FilterModel, SearchModel, SortItem
from mbmmi.env import get_settings
from mbmmi.recipe.common import JobType
from mbmmi.util.arrow_utils import count_rows, load_from_arrow, save_arrow_file
from mbmmi.util.utils import get_epoch_seconds

from .create_job import get_job_registry
from .dataset_model import (
    DatasetCategoryMappingItem,
    DatasetCategoryUpdateItem,
    DatasetDefectInfo,
    DefectSearchResponse,
    defect_rename_map,
)
from .path import DatasetPath
from .record import DatasetRecord
from .table import Dataset as DatasetTable
from .table import DatasetType

logger = logging.getLogger(__name__)


class DatasetManager:
    """
    Dataset管理クラス
    """

    def __init__(
        self,
        dataset_dir: str | PathLike[str],
        job_registry=None,
        dataset_engine_factory=None,
    ):
        self.dataset_dir = dataset_dir
        self.job_registry = job_registry or get_job_registry()
        self.dataset_engine_factory = (
            dataset_engine_factory or self._default_dataset_engine_factory
        )

    @staticmethod
    def _default_dataset_engine_factory():
        """デフォルトのDataset DBエンジンファクトリ"""
        settings = get_settings()
        engine = create_engine_readwrite(settings.dataset_db)
        # DB初期化: `Datasets` テーブルが存在しない場合は作成
        DatasetTable.__table__.create(bind=engine, checkfirst=True)
        return engine

    def model_files_path(self, dataset_type: str, dataset_name: str) -> list[FilePath]:
        """
        指定されたDatasetのモデル情報ファイルパスリストを取得
        - annotation.arrow
        - predicted.arrow
        - model.pkl

        Args:
            dataset_type: Datasetタイプ
            dataset_name: Dataset名

        Returns:
            モデル情報ファイルパスリスト
        """
        dataset_path = DatasetPath(self.dataset_dir, dataset_type, dataset_name)
        return [
            dataset_path.annotation_arrow(),
            dataset_path.predicted_arrow(),
            dataset_path.dataset_dir() / "model.pkl",
        ]

    async def exists(
        self,
        dataset_type: str,
        dataset_name: str,
        include_processing_jobs: bool = False,
    ) -> bool:
        """
        Datasetの存在を確認

        Args:
            dataset_type: Datasetタイプ
            dataset_name: Dataset名
            include_processing_jobs: PROCESSING状態のジョブも存在とみなすかどうか

        Returns:
            Datasetが存在する場合True
        """
        # DB上の存在チェック
        dataset_engine = self.dataset_engine_factory()
        with dataset_engine.connect() as conn:
            result = conn.execute(
                select(DatasetTable).where(
                    DatasetTable.dataset_name == dataset_name,
                    DatasetTable.dataset_type == DatasetType(dataset_type),
                )
            ).first()
            if result:
                return True

        if not include_processing_jobs:
            return False
        # PROCESSING状態のジョブがある場合も存在とみなす
        processing_jobs = await self.job_registry.get_all_processing_jobs()
        return any(
            job.dataset_type == dataset_type and job.dataset_name == dataset_name
            for job in processing_jobs
        )

    async def delete(self, dataset_type: str, dataset_name: str) -> None:
        """
        Datasetを削除

        Args:
            dataset_type: Datasetタイプ
            dataset_name: Dataset名

        Note:
            DB削除とファイル削除を1つのトランザクション内で実行し、
            ファイル削除に失敗した場合はDB削除もロールバック
        """
        dataset_engine = self.dataset_engine_factory()
        try:
            with dataset_engine.begin() as conn:
                # DB上のレコードを削除
                conn.execute(
                    sql_delete(DatasetTable).where(
                        DatasetTable.dataset_name == dataset_name,
                        DatasetTable.dataset_type == DatasetType(dataset_type),
                    )
                )

                # ファイルシステム削除
                # ファイル削除に失敗した場合、例外が発生しトランザクションがロールバック
                dataset_path = DatasetPath(self.dataset_dir, dataset_type, dataset_name)
                dir_path = anyio.Path(dataset_path.dataset_dir())
                try:
                    await anyio.to_thread.run_sync(shutil.rmtree, str(dir_path))
                except FileNotFoundError:
                    # ディレクトリが存在しない場合は無視
                    pass
                except Exception:
                    logger.exception(
                        "Failed to delete dataset directory for %s/%s, rollback DB.",
                        dataset_type,
                        dataset_name,
                    )
                    # 例外を再送出してトランザクションをロールバック
                    raise
                # トランザクションは正常終了時に自動的にコミットされる
        except Exception:
            logger.exception(
                "Failed to delete dataset for %s/%s",
                dataset_type,
                dataset_name,
            )
            raise

    def _get_comparison_logic(
        self, operator: str, value: Any, is_date_field: bool, dtype: pl.DataType = None
    ):
        """
        比較ロジックを生成

        Args:
            operator: 比較演算子
            value: 比較対象の値
            is_date_field: 日付フィールドかどうか
            dtype: Polarsのデータ型 (オプション)

        Returns:
            比較関数
        """

        def logic(x):
            # 正規化: value がスカラーの場合はリストに変換して扱う
            normalized_value = value
            if not isinstance(value, (list, tuple, set)):
                normalized_value = [value]

            match operator:
                case "=" | "equals":
                    return x == value
                case "!=":
                    return x != value
                case "<":
                    return x < value
                case "<=":
                    return x <= value
                case ">":
                    return x > value
                case ">=":
                    return x >= value
                case "is":
                    if is_date_field:
                        date_time = datetime.fromtimestamp(value)
                        next_time = date_time + timedelta(minutes=1)
                        start_ts = date_time.timestamp()
                        end_ts = next_time.timestamp()
                        # Polars expression の場合はビット演算子で結合
                        if isinstance(x, pl.Expr):
                            return (x >= start_ts) & (x < end_ts)
                        return start_ts <= x < end_ts
                    else:
                        return x == value
                case "not":
                    if is_date_field:
                        date_time = datetime.fromtimestamp(value)
                        next_time = date_time + timedelta(minutes=1)
                        start_ts = date_time.timestamp()
                        end_ts = next_time.timestamp()
                        if isinstance(x, pl.Expr):
                            return (x < start_ts) | (x >= end_ts)
                        return x < start_ts or x >= end_ts
                    else:
                        return x != value
                case "isEmpty":
                    if hasattr(x, "is_null"):
                        # 文字列型の場合のみ空文字比較を追加
                        if dtype and dtype == pl.Utf8:
                            return x.is_null() | (x == "")
                        else:
                            return x.is_null()
                    else:
                        return x is None or x == ""
                case "isNotEmpty":
                    if hasattr(x, "is_not_null"):
                        # 文字列型の場合のみ空文字比較を追加
                        if dtype and dtype == pl.Utf8:
                            return x.is_not_null() & (x != "")
                        else:
                            return x.is_not_null()
                    else:
                        return x is not None and x != ""
                case "isAnyOf":
                    # Polars expression の場合は is_in を使う
                    if isinstance(x, pl.Expr):
                        return x.is_in(normalized_value)
                    return x in normalized_value
                case "isNotAnyOf":
                    if isinstance(x, pl.Expr):
                        return ~x.is_in(normalized_value)
                    return x not in normalized_value
                case "contains":
                    if hasattr(x, "cast"):
                        return x.cast(pl.String).str.contains(value, literal=True)
                    else:
                        return value in str(x)
                case "startsWith":
                    if hasattr(x, "cast"):
                        return x.cast(pl.String).str.starts_with(value)
                    else:
                        return str(x).startswith(value)
                case "endsWith":
                    if hasattr(x, "cast"):
                        return x.cast(pl.String).str.ends_with(value)
                    else:
                        return str(x).endswith(value)
                case "after":
                    day = datetime.fromtimestamp(value)
                    next_time = day + timedelta(minutes=1)
                    start_ts = next_time.timestamp()
                    return x >= start_ts
                case "onOrAfter":
                    return x >= value
                case "before":
                    return x < value
                case "onOrBefore":
                    day = datetime.fromtimestamp(value)
                    next_time = day + timedelta(minutes=1)
                    end_ts = next_time.timestamp()
                    return x < end_ts
                case _:
                    # 不明な演算子は常に真を返すが、Expr の場合は pl.lit(True) を返す
                    if isinstance(x, pl.Expr):
                        return pl.lit(True)
                    return True

        return logic

    async def search_defects(
        self, dataset_type: str, dataset_name: str, search_model: SearchModel
    ) -> DefectSearchResponse:
        """
        Datasetのdefect情報を検索

        Args:
            dataset_type: Datasetタイプ
            dataset_name: Dataset名
            search_model: 検索モデル

        Returns:
            DefectSearchResponse

        Raises:
            FileNotFoundError: Arrowファイルが存在しない場合
        """
        # 参照画像1を表示するJobType
        ref1_job_types = {
            JobType.TRAINABLE_D2D.value,
            JobType.TRAINABLE_D2DB.value,
            JobType.C2C.value,
            JobType.D2D.value,
            JobType.D2G.value,
        }
        # 参照画像2を表示するJobType
        ref2_job_types = {
            JobType.D2D.value,
        }

        # Arrowファイルのパスを取得
        dataset_path = DatasetPath(self.dataset_dir, dataset_type, dataset_name)
        dataset_arrow = dataset_path.dataset_arrow()
        annotation_arrow = dataset_path.annotation_arrow()
        predicted_arrow = dataset_path.predicted_arrow()

        # Arrowファイルを読み込み
        try:
            lf_dataset = await load_from_arrow(dataset_arrow)
            lf_annotation = await load_from_arrow(annotation_arrow)
            lf_predicted = await load_from_arrow(predicted_arrow)

            n_dataset = await count_rows(lf_dataset)
            n_annotation = await count_rows(lf_annotation)
            n_predicted = await count_rows(lf_predicted)
        except Exception:
            logger.exception(
                "Failed to collect counts for dataset/annotation/predicted"
            )
            return DefectSearchResponse(total=0, results=[])

        # 空の場合、各ファイルの行数が一致しない場合、0件を返す
        if n_dataset == 0 or not (n_dataset == n_annotation == n_predicted):
            logger.warning(
                "Dataset/Annotation/Predicted row counts do not match or are zero: "
                "dataset=%d, annotation=%d, predicted=%d",
                n_dataset,
                n_annotation,
                n_predicted,
            )
            return DefectSearchResponse(total=0, results=[])

        # job_typeが存在しない場合
        if "job_type" not in lf_dataset.collect_schema().names():
            lf_dataset = lf_dataset.with_columns(
                pl.lit(None).cast(pl.Categorical).alias("job_type")
            )

        # Datetime(ms) の列はエポック秒に変換
        lf_dataset = lf_dataset.with_columns(
            tool_execution_date=pl.col("tool_execution_date").dt.epoch("s"),
            result_execution_date=pl.col("result_execution_date").dt.epoch("s"),
        )

        # 結合時にdataset_idが重複しないようにカラムを指定して抽出
        lf_annotation = lf_annotation.select(["category"])
        lf_predicted = lf_predicted.select(["predicted"])

        # 水平方向に結合
        lf = pl.concat([lf_dataset, lf_annotation, lf_predicted], how="horizontal")

        # フィルタ適用
        if search_model.filter:
            lf = self._apply_defect_filter(lf, search_model.filter)

        # total件数(フィルタ後)を別LFとして定義(1x1)
        total_lf = lf.select(pl.len().alias("total"))

        # ソート適用
        if search_model.sort:
            lf = self._apply_defect_sort(lf, search_model.sort)

        # ページネーション適用
        start = search_model.start
        limit = search_model.limit
        lf_page = lf.slice(start, limit)

        # カラム名をリネーム
        lf_page = lf_page.rename(defect_rename_map)

        # defect_noを1始まりに変更
        lf_page = lf_page.with_columns((pl.col("defect_no") + 1).alias("defect_no"))

        # srcパスを生成
        lf_page = lf_page.with_columns(
            # defect画像
            pl.format(
                "/datasets/{}/{}/results/{}/{}/{}-{}-defect.png",
                pl.lit(dataset_type),
                pl.lit(dataset_name),
                pl.col("result_name"),
                pl.col("m_fov_no"),
                pl.col("s_fov_no"),
                pl.col("defect_no"),
            ).alias("src"),
            # blob画像
            pl.when(pl.col("job_type").is_not_null())
            .then(
                pl.format(
                    "/datasets/{}/{}/results/{}/{}/{}-{}-blob.png",
                    pl.lit(dataset_type),
                    pl.lit(dataset_name),
                    pl.col("result_name"),
                    pl.col("m_fov_no"),
                    pl.col("s_fov_no"),
                    pl.col("defect_no"),
                )
            )
            .otherwise(pl.lit(""))
            .alias("blob"),
            # 参照画像1
            pl.when(pl.col("job_type").is_in(ref1_job_types))
            .then(
                pl.format(
                    "/datasets/{}/{}/results/{}/{}/{}-{}-ref1.png",
                    pl.lit(dataset_type),
                    pl.lit(dataset_name),
                    pl.col("result_name"),
                    pl.col("m_fov_no"),
                    pl.col("s_fov_no"),
                    pl.col("defect_no"),
                )
            )
            .otherwise(pl.lit(""))
            .alias("ref1"),
            # 参照画像2
            pl.when(pl.col("job_type").is_in(ref2_job_types))
            .then(
                pl.format(
                    "/datasets/{}/{}/results/{}/{}/{}-{}-ref2.png",
                    pl.lit(dataset_type),
                    pl.lit(dataset_name),
                    pl.col("result_name"),
                    pl.col("m_fov_no"),
                    pl.col("s_fov_no"),
                    pl.col("defect_no"),
                )
            )
            .otherwise(pl.lit(""))
            .alias("ref2"),
        )

        # 必要なカラムのみ選択
        lf_page = lf_page.select(
            [
                "dataset_id",
                "tool_name",
                "tool_execution_date",
                "result_name",
                "result_execution_date",
                "class_name",
                "recipe_name",
                "defect_id",
                "chip_x",
                "chip_y",
                "coord_x",
                "coord_y",
                "abnormality",
                "m_fov_no",
                "s_fov_no",
                "defect_no",
                "width",
                "height",
                "area",
                "caught_by",
                "top_left_x",
                "top_left_y",
                "bottom_right_x",
                "bottom_right_y",
                "gray",
                "gray_diff",
                "layers",
                "category",
                "predicted",
                "src",
                "blob",
                "ref1",
                "ref2",
            ]
        )

        # データを収集
        try:
            page_df, total_df = pl.collect_all([lf_page, total_lf])
        except Exception:
            logger.exception("Failed to collect defect search results")
            return DefectSearchResponse(total=0, results=[])

        if total_df.height == 0 or page_df.is_empty():
            return DefectSearchResponse(total=0, results=[])
        total = int(total_df.item())

        # DatasetDefectInfoのリストに変換
        results = [DatasetDefectInfo(**record) for record in page_df.to_dicts()]
        return DefectSearchResponse(total=total, results=results)

    async def _update_annotation_file(
        self,
        dataset_type: str,
        dataset_name: str,
        update_func: Callable[[pl.LazyFrame], tuple[pl.LazyFrame, pl.LazyFrame]],
    ) -> int:
        """
        annotation.arrowファイルの更新処理を共通化

        Args:
            dataset_type: Datasetタイプ
            dataset_name: Dataset名
            update_func: 更新関数 (lf) -> (updated_lf, count_lf)

        Returns:
            更新された行数

        Raises:
            FileNotFoundError: annotation.arrowファイルが存在しない場合
        """
        dataset_path = DatasetPath(self.dataset_dir, dataset_type, dataset_name)
        annotation_arrow = dataset_path.annotation_arrow()
        annotation_arrow_tmp = dataset_path.annotation_arrow_tmp()

        try:
            # annotation.arrowファイルを読み込み
            lf = await load_from_arrow(annotation_arrow)

            # 更新関数を適用
            updated_lf, count_lf = update_func(lf)

            # updated_lf と count_lf を同時に一度だけ評価
            try:
                updated_df, count_df = pl.collect_all([updated_lf, count_lf])
            except Exception:
                logger.exception("Failed to collect updated annotation or count")
                raise

            updated_count = (
                int(count_df["updated_count"][0]) if count_df.height > 0 else 0
            )

            # 一時ファイルに書き込み
            await save_arrow_file(updated_df, annotation_arrow_tmp)

            # DBのlastModifiedDateを更新
            from sqlalchemy import update as sql_update

            current_timestamp = get_epoch_seconds()
            engine = self.dataset_engine_factory()
            settings = get_settings()

            # record.json を作成
            with engine.connect() as conn:
                result = conn.execute(
                    select(DatasetTable).where(
                        DatasetTable.dataset_name == dataset_name,
                        DatasetTable.dataset_type == dataset_type,
                    )
                ).first()
                if result:
                    dataset_record = DatasetRecord(
                        dataset_name=result.datasetName,
                        dataset_type=result.datasetType,
                        created_date=result.createdDate,
                        last_modified_date=current_timestamp,
                    )
                    await dataset_record.write_tmp(settings)

            # DBレコードを更新
            try:
                with engine.begin() as conn:
                    stmt = (
                        sql_update(DatasetTable)
                        .where(DatasetTable.dataset_name == dataset_name)
                        .where(DatasetTable.dataset_type == dataset_type)
                        .values(last_modified_date=current_timestamp)
                    )
                    conn.execute(stmt)
                    # DBコミット成功時のみ一時ファイルを正式なファイルに昇格
                    await dataset_record.finalize_tmp(settings)

            except Exception:
                # ロールバック時は一時ファイルを削除
                await dataset_record.cleanup_tmp(settings)
                raise

            # DB更新が成功したら、一時ファイルを元のファイルに置き換え
            annotation_arrow_tmp.replace(annotation_arrow)
        except FileNotFoundError:
            raise
        except Exception:
            # エラー発生時は一時ファイルを削除
            annotation_arrow_tmp.unlink(missing_ok=True)

            logger.exception(
                f"Failed to update annotation file for dataset "
                f"{dataset_type}/{dataset_name}"
            )
            raise

        return updated_count

    async def update_category(
        self,
        dataset_type: str,
        dataset_name: str,
        updates: list[DatasetCategoryUpdateItem],
    ) -> int:
        """
        annotation.arrowファイルのcategoryカラムの値を更新

        Args:
            dataset_type: Datasetタイプ
            dataset_name: Dataset名
            updates: DatasetCategoryUpdateItemのリスト (id, category)

        Returns:
            更新された行数

        Raises:
            FileNotFoundError: annotation.arrowファイルが存在しない場合
        """

        def update_func(lf: pl.LazyFrame) -> tuple[pl.LazyFrame, pl.LazyFrame]:
            # id -> new_category の LazyFrame を用意
            mapping = {}
            for item in updates:
                mapping[item.id] = item.category
            if not mapping:
                count_lf = lf.select(pl.lit(0).alias("updated_count"))
                return lf, count_lf

            mapping_df = pl.DataFrame(
                {
                    "dataset_id": list(mapping.keys()),
                    "__new_category__": pl.Series(
                        "__new_category__",
                        list(mapping.values()),
                        dtype=pl.UInt8,
                    ),
                }
            ).lazy()

            # 左結合で新カテゴリ列を付与
            joined = lf.join(mapping_df, on="dataset_id", how="left")

            # 実際に変化が起きたか
            diff_flag = pl.col("__new_category__").is_not_null() & (
                pl.col("__new_category__") != pl.col("category")
            )

            # 件数集計(1x1 の LazyFrame)
            count_lf = joined.select(
                diff_flag.cast(pl.Int64).sum().alias("updated_count")
            )

            # 更新後の category を確定
            updated_lf = (
                joined.with_columns(
                    category=pl.coalesce(
                        [pl.col("__new_category__"), pl.col("category")]
                    )
                )
                .drop("__new_category__")
                .sort("dataset_id")
            )

            return updated_lf, count_lf

        return await self._update_annotation_file(
            dataset_type, dataset_name, update_func
        )

    async def update_category_mapping(
        self,
        dataset_type: str,
        dataset_name: str,
        updates: list[DatasetCategoryMappingItem],
    ) -> int:
        """
        annotation.arrowファイルのcategoryカラムの値を一括マッピング更新

        Args:
            dataset_type: Datasetタイプ
            dataset_name: Dataset名
            updates: DatasetCategoryMappingItemのリスト (from_category, to_category)

        Returns:
            更新された行数

        Raises:
            FileNotFoundError: annotation.arrowファイルが存在しない場合
        """

        def update_func(lf: pl.LazyFrame) -> tuple[pl.LazyFrame, pl.LazyFrame]:
            # from -> to の LazyFrame を用意
            mapping = {}
            for item in updates:
                if item.from_category != item.to_category:
                    mapping[item.from_category] = item.to_category
            if not mapping:
                count_lf = lf.select(pl.lit(0).alias("updated_count"))
                return lf, count_lf

            mapping_df = pl.DataFrame(
                {
                    "category": pl.Series(
                        "category",
                        list(mapping.keys()),
                        dtype=pl.UInt8,
                    ),
                    "__new_category__": pl.Series(
                        "__new_category__",
                        list(mapping.values()),
                        dtype=pl.UInt8,
                    ),
                }
            ).lazy()

            # 左結合で新カテゴリ列を付与
            joined = lf.join(mapping_df, on="category", how="left")

            diff_flag = (
                pl.col("__new_category__").is_not_null()
                & pl.col("category").is_not_null()
                & (pl.col("__new_category__") != pl.col("category"))
            )

            # 件数集計(1x1 の LazyFrame)
            count_lf = joined.select(
                diff_flag.cast(pl.Int64).sum().alias("updated_count")
            )

            # 更新後の category を確定
            updated_lf = (
                joined.with_columns(
                    category=pl.coalesce(
                        [pl.col("__new_category__"), pl.col("category")]
                    )
                )
                .drop("__new_category__")
                .sort("dataset_id")
            )

            return updated_lf, count_lf

        return await self._update_annotation_file(
            dataset_type, dataset_name, update_func
        )

    def _apply_defect_filter(self, lf: pl.LazyFrame, filter_model: FilterModel):
        """
        defect LazyFrameにフィルタを適用

        Args:
            lf: Polars LazyFrame
            filter_model: フィルタモデル

        Returns:
            フィルタ適用後のLazyFrame
        """
        expressions = []
        # スキーマ取得は高コストなので一度だけ評価
        try:
            schema = lf.collect_schema()
        except Exception:
            schema = None

        for item in filter_model.items:
            expr = self._create_filter_expression(
                lf, item.field, item.operator, item.value, schema
            )
            if expr is not None:
                expressions.append(expr)

        if not expressions:
            return lf

        # logic_operatorに応じて結合
        if filter_model.logic_operator == "or":
            combined_expr = expressions[0]
            for expr in expressions[1:]:
                combined_expr = combined_expr | expr
        else:
            combined_expr = expressions[0]
            for expr in expressions[1:]:
                combined_expr = combined_expr & expr

        return lf.filter(combined_expr)

    def _get_expr_comparison(
        self,
        col,
        operator: str,
        value: Any,
        is_date_field: bool,
        dtype: pl.DataType = None,
    ):
        """
        Polarsカラムに対する比較expressionを生成

        Args:
            col: Polarsカラム
            operator: 比較演算子
            value: 比較対象の値
            is_date_field: 日付フィールドかどうか

        Returns:
            Polars expression
        """
        logic = self._get_comparison_logic(operator, value, is_date_field, dtype)
        return logic(col)

    def _create_filter_expression(
        self,
        lf: pl.LazyFrame,
        field: str,
        operator: str,
        value: Any,
        schema: pl.Schema | None = None,
    ):
        """
        フィルタ条件からpolars expressionを生成

        Args:
            lf: Polars LazyFrame
            field: フィールド名
            operator: 演算子
            value: 値

        Returns:
            polars expression
        """
        # スキーマ取得・dtype抽出
        schema_obj = schema
        schema_names_local = None
        if schema_obj is None:
            try:
                schema_obj = lf.collect_schema()
                schema_names_local = schema_obj.names()
            except Exception:
                schema_obj = None
                schema_names_local = None
        else:
            try:
                schema_names_local = schema_obj.names()
            except Exception:
                schema_names_local = None

        if schema_names_local is not None and field not in schema_names_local:
            return None

        col = pl.col(field)
        dtype = None
        if schema_obj is not None:
            try:
                dtype = dict(schema_obj.items()).get(field, None)
            except Exception:
                dtype = None

        # layersフィールドの特殊処理
        if field == "layers":
            if operator == "isAnyOf":
                # リスト内の要素のいずれかが指定された値に含まれるか
                value_set = set(value)
                return col.list.eval(pl.element().is_in(value_set)).list.any()
            return None

        is_date_field = "date" in field.lower()
        return self._get_expr_comparison(col, operator, value, is_date_field, dtype)

    def _apply_defect_sort(self, lf: pl.LazyFrame, sort_items: list[SortItem]):
        """
        defect LazyFrameにソートを適用

        Args:
            lf: Polars LazyFrame
            sort_items: ソート条件リスト

        Returns:
            ソート適用後のLazyFrame
        """
        sort_columns = []
        sort_descending = []

        # スキーマ取得は高コストなので一度だけ評価
        try:
            schema_names = lf.collect_schema().names()
        except Exception:
            schema_names = None

        for item in sort_items:
            if schema_names is None or item.field in schema_names:
                sort_columns.append(item.field)
                sort_descending.append(item.direction == "desc")

        if sort_columns:
            lf = lf.sort(by=sort_columns, descending=sort_descending, nulls_last=True)

        return lf
