import logging
from pathlib import Path

import polars as pl

from mbmmi.dataset.create_job import DatasetJobErrorCode, SourceNotFoundError
from mbmmi.dataset.dataset_model import (
    AddDatasetSourceDataset,
    AddDatasetSourceResult,
    ArrowTableTuple,
)
from mbmmi.dataset.path import DatasetPath
from mbmmi.env import get_settings
from mbmmi.result.path import ResultPath
from mbmmi.result.table import Result
from mbmmi.tool_data.table import TOOLData
from mbmmi.util.arrow_utils import load_from_arrow

logger = logging.getLogger(__name__)


class DataExtractor:
    """
    データ抽出の責務を担うクラス

    ResultソースまたはDatasetソースからデータを抽出する。
    Resultソース:ArrowファイルとDBから
    Datasetソース:Arrowファイルから
    """

    async def extract_from_result(
        self,
        source: AddDatasetSourceResult,
        result_cache: dict[str, Result],
        tool_cache: dict[str, TOOLData],
    ) -> ArrowTableTuple:
        """
        Resultソースからデータを抽出

        Args:
            source (AddDatasetSourceBase): ソース情報
            result_cache (dict[str, Result]): Resultのキャッシュ
            tool_cache (dict[str, TOOLData]): TOOLDataのキャッシュ

        Returns:
            ArrowTableTuple:
                (dataset_table, annotation_table, predicted_table)
        """
        settings = get_settings()
        result_path = ResultPath(settings.result_path(source.result_name))

        # Arrowファイルから遅延読み込み
        try:
            dataset_table = await load_from_arrow(Path(result_path.dataset_arrow()))
            predicted_table = await load_from_arrow(Path(result_path.predicted_arrow()))
        except FileNotFoundError as e:
            raise SourceNotFoundError(
                source_type="Result",
                error_code=DatasetJobErrorCode.SOURCE_DELETED_DURING_CREATION,
                metadata={
                    "result_name": source.result_name,
                    "recipe_name": source.recipe_name,
                    "execution_date": source.execution_date,
                    "file_name": e.filename,
                },
            ) from e

        result_row = result_cache[source.result_name]
        tool_row = tool_cache[result_row["toolData"]]

        # dataset_table
        # dataset.arrowに共通カラム、class、recipeを追加
        tool_name = tool_row["name"]
        result_name = result_row["name"]
        result_class = result_row["class"]
        result_recipe = result_row["recipe"]
        # executionDateは秒単位で格納されているのでミリ秒に変換
        # 混在するのであれば 1e11 未満かどうか判定して変換する必要があるが現状は秒固定が前提
        tool_exec_date = tool_row["executionDate"] * 1_000
        result_exec_date = result_row["executionDate"] * 1_000

        dataset_table = dataset_table.with_columns(
            tool_execution_date=pl.lit(tool_exec_date, dtype=pl.Datetime("ms")),
            tool_name=pl.lit(tool_name),
            result_execution_date=pl.lit(result_exec_date, dtype=pl.Datetime("ms")),
            result_name=pl.lit(result_name),
            class_name=pl.lit(result_class),
            recipe_name=pl.lit(result_recipe),
        )

        # predicted_table
        # 特に変更なし

        # annotation_table を作成
        # dataset_tableと同じ長さのcategory(0固定)を持つテーブルを作成
        annotation_table = dataset_table.with_columns(
            category=pl.lit(0, dtype=pl.UInt8)
        ).select("category")

        return (
            dataset_table,
            annotation_table,
            predicted_table,
        )

    async def extract_from_dataset(
        self, source: AddDatasetSourceDataset, src_dataset_path: DatasetPath
    ) -> ArrowTableTuple:
        """
        dataset.arrowからデータを抽出する

        Args:
            source (AddDatasetSourceBase): ソース情報

        Returns:
            ArrowTableTuple:
                (dataset_table, annotation_table, predicted_table)
        """
        arrow_files = [
            src_dataset_path.dataset_arrow(),
            src_dataset_path.annotation_arrow(),
            src_dataset_path.predicted_arrow(),
        ]
        tables = []
        for arrow_file in arrow_files:
            try:
                table = await load_from_arrow(Path(arrow_file))
                tables.append(table)
            except FileNotFoundError as e:
                raise SourceNotFoundError(
                    source_type="Dataset",
                    error_code=DatasetJobErrorCode.SOURCE_DELETED_DURING_CREATION,
                    metadata={
                        "dataset_name": source.dataset_name,
                        "dataset_type": source.dataset_type,
                        "file_name": e.filename,
                    },
                ) from e

        return tables[0], tables[1], tables[2]
