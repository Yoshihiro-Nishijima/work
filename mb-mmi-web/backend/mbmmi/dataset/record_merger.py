import logging
from collections.abc import Callable
from typing import Union

import anyio
import polars as pl

from mbmmi.dataset.dataset_model import (
    AddDatasetSourceDataset,
    AddDatasetSourceResult,
    ArrowTableTuple,
)
from mbmmi.dataset.path import DatasetPath
from mbmmi.util.arrow_utils import append_arrow_file

logger = logging.getLogger(__name__)

# 重複チェック用のキーカラム
KEY_COLUMNS = ["result_execution_date", "tool_execution_date", "defect_id"]

SCHEMA_INCOMPATIBLE_MESSAGE = (
    "Merge aborted due to schema incompatibility between datasets."
)


class SchemaIncompatibilityError(Exception):
    """データセットスキーマが互換でない場合の例外"""

    def __init__(self, message: str = SCHEMA_INCOMPATIBLE_MESSAGE) -> None:
        self.message = message
        super().__init__(message)


class RecordMerger:
    """
    レコードマージの責務を担うクラス

    抽出したデータをマージし、重複除去とdataset_id付与を行う
    """

    def __init__(self, dataset_path_factory: Callable[[], DatasetPath]):
        """
        初期化

        Args:
            dataset_path_factory: DatasetPathを生成するファクトリ関数
        """
        self.dataset_path_factory = dataset_path_factory

    def _generate_key_string(self) -> pl.Expr:
        """
        重複チェック用のキー文字列を生成

        Args:
            (no args)
        Returns:
            キー文字列のPolars Expr
        """
        key_parts = [pl.col(col).cast(pl.Utf8).fill_null("") for col in KEY_COLUMNS]
        return pl.concat_str(key_parts, separator="|")

    def _as_lazyframe(self, table: pl.LazyFrame | pl.DataFrame) -> pl.LazyFrame:
        """テーブルをLazyFrameに統一する"""
        if isinstance(table, pl.DataFrame):
            return table.lazy()
        return table

    def _table_schema(
        self, table: pl.LazyFrame | pl.DataFrame, *, drop_dataset_id: bool
    ) -> dict[str, pl.DataType]:
        """スキーマ情報を取得する

        Args:
            table: 対象テーブル
            drop_dataset_id: dataset_id カラムを除外するかどうか

        Returns:
            dict[str, pl.DataType]: カラム名と型の対応表
        """
        if isinstance(table, pl.DataFrame):
            schema = dict(table.schema)
        else:
            schema = dict(table.collect_schema())
        if drop_dataset_id:
            schema.pop("dataset_id", None)
        return schema

    def _assert_schema_compatible(
        self,
        base_schema: dict[str, pl.DataType],
        current_schema: dict[str, pl.DataType],
        src_info: str,
        *,
        allow_type_mismatch_list: list[str] = [],
    ) -> None:
        """スキーマ互換性を検証する

        Args:
            base_schema: 基準スキーマ
            current_schema: 比較対象スキーマ
            allow_type_mismatch: 型の不一致を許容するカラム

        Raises:
            SchemaIncompatibilityError: スキーマ互換性がない場合
        """
        if list(base_schema.keys()) != list(current_schema.keys()):
            logger.error(
                "Schema mismatch: columns differ. base=%s current=%s source=%s",
                list(base_schema.keys()),
                list(current_schema.keys()),
                src_info,
            )
            raise SchemaIncompatibilityError()

        for column, dtype in base_schema.items():
            if column in allow_type_mismatch_list:
                continue
            if current_schema.get(column) != dtype:
                logger.error(
                    "Schema mismatch: column=%s base=%s current=%s source=%s",
                    column,
                    dtype,
                    current_schema.get(column),
                    src_info,
                )
                raise SchemaIncompatibilityError()

    async def _filter_new_records(
        self,
        tables: ArrowTableTuple,
        merged_keys_lf: pl.LazyFrame | None = None,
        next_dataset_id: int = 1,
    ) -> tuple[pl.DataFrame, pl.DataFrame, pl.DataFrame]:
        """
        新しいレコードをフィルタリングし、dataset_idを付与

        Args:
            tables (ArrowTableTuple):
                データセット、アノテーション、予測の各テーブルのタプル
            merged_keys_lf (pl.LazyFrame | None): 既存レコードのキー一覧
            next_dataset_id (int): 次のdataset_idの開始番号

        Returns:
            tuple[pl.DataFrame, pl.DataFrame, pl.DataFrame]:
                フィルタリング後の各テーブル (DataFrame)
        """

        dataset_table, annotation_table, predicted_table = tables

        # _key 列を一時的にdataset/annotation/predicted に追加
        dataset_key_expr = self._generate_key_string()
        dataset_with_key = dataset_table.with_columns(_key=dataset_key_expr)
        ds_keys = dataset_with_key.select(["_key"])

        annotation_with_key = pl.concat([annotation_table, ds_keys], how="horizontal")
        predicted_with_key = pl.concat([predicted_table, ds_keys], how="horizontal")

        # 既存キーに該当する行をフィルタリング
        if merged_keys_lf is not None:
            merged_keys = merged_keys_lf.select(pl.col("_key")).unique()
            filtered_dataset = dataset_with_key.join(merged_keys, on="_key", how="anti")
            filtered_annotation = annotation_with_key.join(
                merged_keys, on="_key", how="anti"
            )
            filtered_predicted = predicted_with_key.join(
                merged_keys, on="_key", how="anti"
            )
        else:
            filtered_dataset = dataset_with_key
            filtered_annotation = annotation_with_key
            filtered_predicted = predicted_with_key

        # 既に dataset_id カラムがある場合は削除してから連番を付与
        filtered_dataset = filtered_dataset.drop("dataset_id", strict=False)
        filtered_dataset = filtered_dataset.with_row_index(
            "dataset_id", offset=next_dataset_id
        )

        filtered_annotation = filtered_annotation.drop("dataset_id", strict=False)
        filtered_annotation = filtered_annotation.with_row_index(
            "dataset_id", offset=next_dataset_id
        )
        # predicted.arrowにはdataset_idカラムを追加しない

        # _key 列は以後不要なので削除
        filtered_dataset = filtered_dataset.drop("_key", strict=False)
        filtered_annotation = filtered_annotation.drop("_key", strict=False)
        filtered_predicted = filtered_predicted.drop("_key", strict=False)

        # 水平結合で関連付けた3つのLazyFrameを一括で評価
        # 個別に評価すると、ds_keysが毎回再評価され、
        # 行の対応関係が崩れるため
        def _collect_all():
            return (
                filtered_dataset.collect(),
                filtered_annotation.collect(),
                filtered_predicted.collect(),
            )

        return await anyio.to_thread.run_sync(_collect_all)

    async def merge_records_batch(
        self,
        sources_with_tables: list[
            tuple[
                Union[AddDatasetSourceResult | AddDatasetSourceDataset],
                ArrowTableTuple,
            ]
        ],
    ) -> list[
        tuple[Union[AddDatasetSourceResult | AddDatasetSourceDataset], pl.DataFrame]
    ]:
        """複数ソースの抽出結果を一括でマージする

        先勝ちの重複除去を維持し、tmp ファイルは一度だけ書き込む。

        Args:
            sources_with_tables: ソースとテーブルのペア一覧

        Returns:
            list[tuple[source, pl.DataFrame]]: ソース別のdatasetテーブル

        Raises:
            SchemaIncompatibilityError: スキーマ互換性がない場合
        """
        if not sources_with_tables:
            return []

        dataset_path = self.dataset_path_factory()
        tmp_dataset_path = dataset_path.dataset_arrow_tmp()
        tmp_annotation_path = dataset_path.annotation_arrow_tmp()
        tmp_predicted_path = dataset_path.predicted_arrow_tmp()

        merged_keys_lf = None
        next_dataset_id = 1

        base_dataset_schema = None
        base_annotation_schema = None
        base_predicted_schema = None

        # スキーマ互換性の検証とベーススキーマの決定
        for source, tables in sources_with_tables:
            if tables is None:
                continue
            src_info = f"{source.source_type}({getattr(source, 'result_name', getattr(source, 'dataset_name', 'unknown'))})"
            dataset_table, annotation_table, predicted_table = tables
            dataset_schema = self._table_schema(dataset_table, drop_dataset_id=True)
            annotation_schema = self._table_schema(
                annotation_table, drop_dataset_id=True
            )
            predicted_schema = self._table_schema(
                predicted_table, drop_dataset_id=False
            )

            if base_dataset_schema is None:
                base_dataset_schema = dataset_schema
            else:
                self._assert_schema_compatible(
                    base_dataset_schema,
                    dataset_schema,
                    src_info + ",dataset.arrow",
                )

            if base_annotation_schema is None:
                base_annotation_schema = annotation_schema
            else:
                self._assert_schema_compatible(
                    base_annotation_schema,
                    annotation_schema,
                    src_info + ",annotation.arrow",
                    # Annotationの Category は型の不一致を許容
                    allow_type_mismatch_list=["category"],
                )

            if base_predicted_schema is None:
                base_predicted_schema = predicted_schema
            else:
                self._assert_schema_compatible(
                    base_predicted_schema,
                    predicted_schema,
                    src_info + ",predicate.arrow",
                )

        per_source_dataset_tables: list[
            tuple[Union[AddDatasetSourceResult | AddDatasetSourceDataset], pl.DataFrame]
        ] = []
        merged_dataset_tables: list[pl.DataFrame] = []
        merged_annotation_tables: list[pl.DataFrame] = []
        merged_predicted_tables: list[pl.DataFrame] = []

        # マージ：先勝ちで重複除去およびdataset_idを付与
        for source, tables in sources_with_tables:
            if tables is None:
                continue
            (
                filtered_dataset,
                filtered_annotation,
                filtered_predicted,
            ) = await self._filter_new_records(
                (
                    self._as_lazyframe(tables[0]),
                    self._as_lazyframe(tables[1]),
                    self._as_lazyframe(tables[2]),
                ),
                merged_keys_lf,
                next_dataset_id,
            )

            per_source_dataset_tables.append((source, filtered_dataset))
            merged_dataset_tables.append(filtered_dataset)
            merged_annotation_tables.append(filtered_annotation)
            merged_predicted_tables.append(filtered_predicted)

            if len(filtered_dataset) > 0:
                new_keys_lf = (
                    filtered_dataset.lazy()
                    .with_columns(_key=self._generate_key_string())
                    .select("_key")
                )
                if merged_keys_lf is None:
                    merged_keys_lf = new_keys_lf
                else:
                    merged_keys_lf = pl.concat([merged_keys_lf, new_keys_lf]).unique()
                next_dataset_id += len(filtered_dataset)

        total_new_rows = sum(len(df) for df in merged_dataset_tables)
        if total_new_rows == 0:
            return per_source_dataset_tables

        # すべてのテーブルを結合してからファイルに書き込む（ノンブロッキングでスレッド実行）
        def _concat_tables(
            tables: list[pl.DataFrame], *, concat_how: str = "vertical"
        ) -> pl.DataFrame:
            return pl.concat(tables, how=concat_how) if tables else pl.DataFrame()

        combined_dataset = await anyio.to_thread.run_sync(
            lambda: _concat_tables(merged_dataset_tables)
        )
        combined_annotation = await anyio.to_thread.run_sync(
            lambda: _concat_tables(
                merged_annotation_tables,
                concat_how="vertical_relaxed",
            )
        )
        combined_predicted = await anyio.to_thread.run_sync(
            lambda: _concat_tables(merged_predicted_tables)
        )

        try:
            await append_arrow_file(
                tmp_dataset_path,
                combined_dataset,
                compat_level=pl.CompatLevel.oldest(),
            )
            await append_arrow_file(
                tmp_annotation_path,
                combined_annotation,
                concat_how="vertical_relaxed",
            )
            await append_arrow_file(tmp_predicted_path, combined_predicted)
        except Exception:
            logger.exception("Failed to merge records")
            raise

        return per_source_dataset_tables
