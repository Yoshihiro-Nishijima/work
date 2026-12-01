"""SourceFileCopierのテスト"""

# ruff: noqa: SLF001
from pathlib import Path
from unittest.mock import MagicMock, patch

import polars as pl
import pytest

from mbmmi.dataset.create_job import DatasetJobErrorCode, SourceNotFoundError
from mbmmi.dataset.dataset_model import (
    AddDatasetSourceDataset,
    AddDatasetSourceResult,
)
from mbmmi.dataset.source_file_copier import SourceFileCopier


class TestCopySourceFiles:
    """_copy_source_filesメソッドのテスト"""

    @pytest.mark.anyio
    @patch("mbmmi.dataset.source_file_copier.os.link")
    @patch("mbmmi.dataset.source_file_copier.os.makedirs")
    @patch("mbmmi.dataset.source_file_copier.ResultPath")
    @patch("mbmmi.dataset.source_file_copier.DatasetPath")
    async def test_copy_source_files_result_type(
        self, mock_dataset_path, mock_result_path, mock_makedirs, mock_link
    ):
        """Resultタイプのソースファイルコピーテスト (並列実行)"""
        # モックの設定
        mock_settings = MagicMock()
        mock_dataset_path_instance = MagicMock()
        mock_dataset_path.return_value = mock_dataset_path_instance
        mock_result_path_instance = MagicMock()
        mock_result_path.return_value = mock_result_path_instance

        # dataset_tableの作成
        data = {
            "result_name": ["result1", "result1"],
            "id": [1, 1],
            "iid": [1, 2],
        }
        dataset_table = pl.DataFrame(data)

        # sourceの作成
        source = AddDatasetSourceResult(
            source_type="Result",
            result_name="test_result",
            recipe_name="test_recipe",
            execution_date=1234567890,
        )

        # SourceFileCopierの作成
        copier = SourceFileCopier(dataset_path=mock_dataset_path_instance)

        # 実行
        await copier.copy_source_files(source, dataset_table, mock_settings)

        # 検証 - os.makedirsとos.linkが呼ばれたことを確認
        # 並列実行のため各2回 (result_name=result1でid/iid=(1,1)と(1,2)の2組)
        assert mock_makedirs.call_count == 2
        assert mock_link.call_count == 2
        # ResultPathのメソッドが呼ばれたことを確認
        mock_result_path_instance.clipped_defect_images_archive.assert_any_call(1, 1)
        mock_result_path_instance.clipped_defect_images_archive.assert_any_call(1, 2)
        # DatasetPathのメソッドが呼ばれたことを確認
        mock_dataset_path_instance.source_archive.assert_any_call("test_result", 1, 1)
        mock_dataset_path_instance.source_archive.assert_any_call("test_result", 1, 2)

    @pytest.mark.anyio
    @patch("mbmmi.dataset.source_file_copier.os.link")
    @patch("mbmmi.dataset.source_file_copier.os.makedirs")
    @patch("mbmmi.dataset.source_file_copier.ResultPath")
    @patch("mbmmi.dataset.source_file_copier.DatasetPath")
    async def test_copy_source_files_dataset_type(
        self, mock_dataset_path, mock_result_path, mock_makedirs, mock_link
    ):
        """Datasetタイプのソースファイルコピーテスト (並列実行)"""
        # モックの設定
        mock_settings = MagicMock()
        mock_dataset_path_instance = MagicMock()
        mock_source_dataset_path_instance = MagicMock()
        mock_dataset_path.return_value = mock_source_dataset_path_instance

        # dataset_tableの作成
        data = {
            "result_name": ["result1", "result1"],
            "id": [1, 1],
            "iid": [1, 2],
        }
        dataset_table = pl.DataFrame(data)

        # sourceの作成
        source = AddDatasetSourceDataset(
            source_type="Dataset",
            dataset_type="ADC",
            dataset_name="source_dataset",
        )

        # SourceFileCopierの作成
        copier = SourceFileCopier(dataset_path=mock_dataset_path_instance)

        # 実行
        await copier.copy_source_files(source, dataset_table, mock_settings)

        # 検証 - os.makedirsとos.linkが呼ばれたことを確認
        assert mock_makedirs.call_count == 2
        assert mock_link.call_count == 2
        # DatasetPathが2回呼ばれたことを確認(destinationとsource)
        assert mock_dataset_path.call_count == 2
        # source_archiveが呼ばれたことを確認
        mock_source_dataset_path_instance.source_archive.assert_any_call(
            "result1", 1, 1
        )
        mock_source_dataset_path_instance.source_archive.assert_any_call(
            "result1", 1, 2
        )
        mock_dataset_path_instance.source_archive.assert_any_call("result1", 1, 1)
        mock_dataset_path_instance.source_archive.assert_any_call("result1", 1, 2)

    @pytest.mark.anyio
    @patch("mbmmi.dataset.source_file_copier.os.link")
    @patch("mbmmi.dataset.source_file_copier.os.makedirs")
    async def test_create_hard_links_batch_file_not_found_result_type(
        self, mock_makedirs, mock_link
    ):
        """FileNotFoundError時にSourceNotFoundErrorが発生することを確認 (Result型)"""
        # 準備
        mock_settings = MagicMock()
        mock_dataset_path_instance = MagicMock()
        copier = SourceFileCopier(dataset_path=mock_dataset_path_instance)

        source = AddDatasetSourceResult(
            source_type="Result",
            result_name="test_result",
            recipe_name="test_recipe",
            execution_date=1234567890,
        )

        files = [{"result_name": "result1", "id": 1, "iid": 1}]
        src_zip = Path("/tmp/src.zip")
        dst_zip = Path("/tmp/dst.zip")

        copier._get_source_and_dest_paths = MagicMock(return_value=(src_zip, dst_zip))
        mock_link.side_effect = FileNotFoundError(str(src_zip))

        # 実行
        with pytest.raises(SourceNotFoundError) as exc_info:
            await copier._create_hard_links_batch(files, source, mock_settings)

        # 検証
        error = exc_info.value
        assert error.error_code == DatasetJobErrorCode.SOURCE_DELETED_DURING_CREATION
        assert error.source_type == "Result"
        assert isinstance(error.metadata.get("file_name"), str)
        assert error.metadata.get("file_name") == str(src_zip)
        assert error.metadata.get("result_name") == "test_result"
        assert error.metadata.get("recipe_name") == "test_recipe"
        assert error.metadata.get("execution_date") == 1234567890

    @pytest.mark.anyio
    @patch("mbmmi.dataset.source_file_copier.os.link")
    @patch("mbmmi.dataset.source_file_copier.os.makedirs")
    async def test_create_hard_links_batch_file_not_found_dataset_type(
        self, mock_makedirs, mock_link
    ):
        """FileNotFoundError時にSourceNotFoundErrorが発生することを確認 (Dataset型)"""
        # 準備
        mock_settings = MagicMock()
        mock_dataset_path_instance = MagicMock()
        copier = SourceFileCopier(dataset_path=mock_dataset_path_instance)

        source = AddDatasetSourceDataset(
            source_type="Dataset",
            dataset_type="ADC",
            dataset_name="source_dataset",
        )

        files = [{"result_name": "result1", "id": 1, "iid": 1}]
        src_zip = Path("/tmp/src.zip")
        dst_zip = Path("/tmp/dst.zip")

        copier._get_source_and_dest_paths = MagicMock(return_value=(src_zip, dst_zip))
        mock_link.side_effect = FileNotFoundError(str(src_zip))

        # 実行
        with pytest.raises(SourceNotFoundError) as exc_info:
            await copier._create_hard_links_batch(files, source, mock_settings)

        # 検証
        error = exc_info.value
        assert error.error_code == DatasetJobErrorCode.SOURCE_DELETED_DURING_CREATION
        assert error.source_type == "Dataset"
        assert isinstance(error.metadata.get("file_name"), str)
        assert error.metadata.get("file_name") == str(src_zip)
        assert error.metadata.get("dataset_name") == "source_dataset"
        assert error.metadata.get("dataset_type") == "ADC"
