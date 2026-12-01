"""cleanup_tmp_datasetsのテスト"""

import os
from unittest.mock import AsyncMock, MagicMock, patch

import pytest


@pytest.fixture
def tmp_dataset_dir(tmp_path):
    """テスト用の一時datasetディレクトリ"""
    return tmp_path / "datasets"


@pytest.fixture
def mock_settings(tmp_dataset_dir):
    """設定のモック"""
    mock = MagicMock()
    mock.dataset_dir = str(tmp_dataset_dir)
    return mock


@pytest.fixture
def mock_registry():
    """JobRegistryのモック"""
    mock = AsyncMock()
    mock.is_dataset_processing = AsyncMock(return_value=False)
    return mock


class TestCleanupTmpDatasets:
    """cleanup_tmp_datasetsのテスト"""

    @pytest.mark.anyio
    @patch("webapp.tasks.cleanup_tmp_datasets.get_settings")
    async def test_cleanup_removes_tmp_directories(
        self,
        mock_get_settings,
        mock_settings,
        mock_registry,
        tmp_dataset_dir,
    ):
        """作業途中マーカーを持つディレクトリが正しく削除される"""
        mock_get_settings.return_value = mock_settings

        # ディレクトリ構造を作成
        adc_dir = tmp_dataset_dir / "adc"
        adc_dir.mkdir(parents=True)

        dataset1_dir = adc_dir / "Dataset1"
        dataset1_dir.mkdir()

        # 作業途中マーカーファイルを作成
        working_marker = dataset1_dir / ".working"
        working_marker.write_text("")

        from webapp.tasks.cleanup_tmp_datasets import cleanup_tmp_datasets

        await cleanup_tmp_datasets(mock_registry)

        # ディレクトリが削除されたことを確認
        assert not dataset1_dir.exists()
        # 親ディレクトリは残っていることを確認
        assert adc_dir.exists()

    @pytest.mark.anyio
    @patch("webapp.tasks.cleanup_tmp_datasets.get_settings")
    async def test_cleanup_protects_processing_jobs(
        self,
        mock_get_settings,
        mock_settings,
        mock_registry,
        tmp_dataset_dir,
    ):
        """実行中ジョブのディレクトリが保護される"""
        mock_get_settings.return_value = mock_settings

        # ディレクトリ構造を作成
        adc_dir = tmp_dataset_dir / "adc"
        adc_dir.mkdir(parents=True)

        dataset1_dir = adc_dir / "Dataset1"
        dataset1_dir.mkdir()

        # 作業途中マーカーファイルを作成
        working_marker = dataset1_dir / ".working"
        working_marker.write_text("")

        # 実行中ジョブとしてマーク
        mock_registry.is_dataset_processing = AsyncMock(return_value=True)

        from webapp.tasks.cleanup_tmp_datasets import cleanup_tmp_datasets

        await cleanup_tmp_datasets(mock_registry)

        # ディレクトリが削除されていないことを確認
        assert dataset1_dir.exists()
        assert working_marker.exists()

    @pytest.mark.anyio
    @patch("webapp.tasks.cleanup_tmp_datasets.get_settings")
    async def test_cleanup_skips_directories_without_working_marker(
        self,
        mock_get_settings,
        mock_settings,
        mock_registry,
        tmp_dataset_dir,
    ):
        """作業途中マーカーを持たないディレクトリはスキップされる"""
        mock_get_settings.return_value = mock_settings

        # ディレクトリ構造を作成
        adc_dir = tmp_dataset_dir / "adc"
        adc_dir.mkdir(parents=True)

        dataset1_dir = adc_dir / "Dataset1"
        dataset1_dir.mkdir()

        # 通常ファイルを作成(マーカーではない)
        normal_file = dataset1_dir / "dataset.arrow"
        normal_file.write_text("dummy")

        from webapp.tasks.cleanup_tmp_datasets import cleanup_tmp_datasets

        await cleanup_tmp_datasets(mock_registry)

        # ディレクトリが削除されていないことを確認
        assert dataset1_dir.exists()
        assert normal_file.exists()

    @pytest.mark.anyio
    @patch("webapp.tasks.cleanup_tmp_datasets.get_settings")
    async def test_cleanup_continues_on_removal_error(
        self,
        mock_get_settings,
        mock_settings,
        mock_registry,
        tmp_dataset_dir,
    ):
        """削除エラー時も処理が継続される"""
        mock_get_settings.return_value = mock_settings

        # ディレクトリ構造を作成
        adc_dir = tmp_dataset_dir / "adc"
        adc_dir.mkdir(parents=True)

        dataset1_dir = adc_dir / "Dataset1"
        dataset1_dir.mkdir()
        working_marker1 = dataset1_dir / ".working"
        working_marker1.write_text("")

        dataset2_dir = adc_dir / "Dataset2"
        dataset2_dir.mkdir()
        working_marker2 = dataset2_dir / ".working"
        working_marker2.write_text("")

        # Dataset1を読み取り専用にして削除エラーを発生させる
        os.chmod(dataset1_dir, 0o444)

        from webapp.tasks.cleanup_tmp_datasets import cleanup_tmp_datasets

        try:
            await cleanup_tmp_datasets(mock_registry)
        finally:
            # クリーンアップのため権限を戻す
            os.chmod(dataset1_dir, 0o755)

        # Dataset1は削除失敗、Dataset2は削除成功
        assert dataset1_dir.exists()
        assert not dataset2_dir.exists()

    @pytest.mark.anyio
    @patch("webapp.tasks.cleanup_tmp_datasets.get_settings")
    async def test_cleanup_handles_missing_dataset_root(
        self, mock_get_settings, mock_settings, mock_registry, tmp_dataset_dir
    ):
        """dataset_rootが存在しない場合のエラーハンドリング"""
        # 存在しないディレクトリを指定
        mock_settings.dataset_dir = str(tmp_dataset_dir / "nonexistent")
        mock_get_settings.return_value = mock_settings

        from webapp.tasks.cleanup_tmp_datasets import cleanup_tmp_datasets

        # エラーが発生してもクラッシュしないことを確認
        await cleanup_tmp_datasets(mock_registry)

    @pytest.mark.anyio
    @patch("webapp.tasks.cleanup_tmp_datasets.get_settings")
    @patch("webapp.tasks.cleanup_tmp_datasets.DatasetPath")
    async def test_cleanup_with_filesystem_type_map(
        self,
        mock_dataset_path,
        mock_get_settings,
        mock_settings,
        mock_registry,
        tmp_dataset_dir,
    ):
        """FILESYSTEM_TYPE_REVERSE_MAPの変換が正しく動作する"""
        mock_get_settings.return_value = mock_settings

        # FILESYSTEM_TYPE_REVERSE_MAPのモック
        mock_dataset_path.FILESYSTEM_TYPE_REVERSE_MAP = {"adc": "ADC"}

        # ディレクトリ構造を作成
        adc_dir = tmp_dataset_dir / "adc"
        adc_dir.mkdir(parents=True)

        dataset1_dir = adc_dir / "Dataset1"
        dataset1_dir.mkdir()

        # 作業途中マーカーファイルを作成
        working_marker = dataset1_dir / ".working"
        working_marker.write_text("")

        from webapp.tasks.cleanup_tmp_datasets import cleanup_tmp_datasets

        await cleanup_tmp_datasets(mock_registry)

        # is_dataset_processingが正しいdataset_typeで呼ばれたことを確認
        mock_registry.is_dataset_processing.assert_called_once_with("ADC", "Dataset1")
        # ディレクトリが削除されたことを確認
        assert not dataset1_dir.exists()

    @pytest.mark.anyio
    @patch("webapp.tasks.cleanup_tmp_datasets.get_settings")
    async def test_cleanup_multiple_dataset_types(
        self,
        mock_get_settings,
        mock_settings,
        mock_registry,
        tmp_dataset_dir,
    ):
        """複数のdataset_typeが正しく処理される"""
        mock_get_settings.return_value = mock_settings

        # ディレクトリ構造を作成
        adc_dir = tmp_dataset_dir / "adc"
        adc_dir.mkdir(parents=True)
        dataset1_dir = adc_dir / "Dataset1"
        dataset1_dir.mkdir()
        working_marker1 = dataset1_dir / ".working"
        working_marker1.write_text("")

        d2d_dir = tmp_dataset_dir / "d2d"
        d2d_dir.mkdir(parents=True)
        dataset2_dir = d2d_dir / "Dataset2"
        dataset2_dir.mkdir()
        working_marker2 = dataset2_dir / ".working"
        working_marker2.write_text("")

        from webapp.tasks.cleanup_tmp_datasets import cleanup_tmp_datasets

        await cleanup_tmp_datasets(mock_registry)

        # 両方のディレクトリが削除されたことを確認
        assert not dataset1_dir.exists()
        assert not dataset2_dir.exists()
        # 親ディレクトリは残っていることを確認
        assert adc_dir.exists()
        assert d2d_dir.exists()

    @pytest.mark.anyio
    @patch("webapp.tasks.cleanup_tmp_datasets.get_settings")
    async def test_cleanup_large_number_of_datasets(
        self,
        mock_get_settings,
        mock_settings,
        mock_registry,
        tmp_dataset_dir,
    ):
        """大量のディレクトリが正しく処理される(バッチ処理の確認)"""
        mock_get_settings.return_value = mock_settings

        # CLEANUP_BATCH_SIZEを超える数のディレクトリを作成
        from webapp.tasks.cleanup_tmp_datasets import CLEANUP_BATCH_SIZE

        num_datasets = CLEANUP_BATCH_SIZE * 2 + 10

        adc_dir = tmp_dataset_dir / "adc"
        adc_dir.mkdir(parents=True)

        created_dirs = []
        for i in range(num_datasets):
            dataset_dir = adc_dir / f"Dataset{i:04d}"
            dataset_dir.mkdir()
            working_marker = dataset_dir / ".working"
            working_marker.write_text("")
            created_dirs.append(dataset_dir)

        from webapp.tasks.cleanup_tmp_datasets import cleanup_tmp_datasets

        await cleanup_tmp_datasets(mock_registry)

        # 全てのディレクトリが削除されたことを確認
        for dataset_dir in created_dirs:
            assert not dataset_dir.exists()
        # 親ディレクトリは残っていることを確認
        assert adc_dir.exists()

    @pytest.mark.anyio
    @patch("webapp.tasks.cleanup_tmp_datasets.get_settings")
    async def test_cleanup_mixed_scenarios(
        self,
        mock_get_settings,
        mock_settings,
        mock_registry,
        tmp_dataset_dir,
    ):
        """削除対象・非対象・実行中ジョブが混在する場合の処理"""
        mock_get_settings.return_value = mock_settings

        adc_dir = tmp_dataset_dir / "adc"
        adc_dir.mkdir(parents=True)

        # 削除対象のディレクトリ
        dataset1_dir = adc_dir / "Dataset1"
        dataset1_dir.mkdir()
        (dataset1_dir / ".working").write_text("")

        # マーカーがないディレクトリ(削除対象外)
        dataset2_dir = adc_dir / "Dataset2"
        dataset2_dir.mkdir()
        (dataset2_dir / "dataset.arrow").write_text("dummy")

        # 実行中ジョブのディレクトリ(保護される)
        dataset3_dir = adc_dir / "Dataset3"
        dataset3_dir.mkdir()
        (dataset3_dir / ".working").write_text("")

        # 削除対象のディレクトリ(もう1つ)
        dataset4_dir = adc_dir / "Dataset4"
        dataset4_dir.mkdir()
        (dataset4_dir / ".working").write_text("")

        # Dataset3のみ実行中としてマーク
        async def is_processing_side_effect(dataset_type, dataset_name):
            return dataset_name == "Dataset3"

        mock_registry.is_dataset_processing = AsyncMock(
            side_effect=is_processing_side_effect
        )

        from webapp.tasks.cleanup_tmp_datasets import cleanup_tmp_datasets

        await cleanup_tmp_datasets(mock_registry)

        # Dataset1とDataset4は削除される
        assert not dataset1_dir.exists()
        assert not dataset4_dir.exists()
        # Dataset2はマーカーがないので残る
        assert dataset2_dir.exists()
        # Dataset3は実行中なので保護される
        assert dataset3_dir.exists()

    @pytest.mark.anyio
    @patch("webapp.tasks.cleanup_tmp_datasets.get_settings")
    async def test_cleanup_handles_permission_error_during_scan(
        self,
        mock_get_settings,
        mock_settings,
        mock_registry,
        tmp_dataset_dir,
    ):
        """スキャン中の権限エラーが適切に処理される"""
        mock_get_settings.return_value = mock_settings

        adc_dir = tmp_dataset_dir / "adc"
        adc_dir.mkdir(parents=True)

        # アクセス不可のディレクトリを作成
        restricted_dir = adc_dir / "Restricted"
        restricted_dir.mkdir()
        (restricted_dir / ".working").write_text("")

        # 正常にアクセス可能なディレクトリ
        normal_dir = adc_dir / "Normal"
        normal_dir.mkdir()
        (normal_dir / ".working").write_text("")

        # restricted_dirを読み取り不可にする
        os.chmod(restricted_dir, 0o000)

        from webapp.tasks.cleanup_tmp_datasets import cleanup_tmp_datasets

        try:
            # エラーが発生してもクラッシュしないことを確認
            await cleanup_tmp_datasets(mock_registry)
        finally:
            # クリーンアップのため権限を戻す
            os.chmod(restricted_dir, 0o755)

        # 正常なディレクトリは削除される
        assert not normal_dir.exists()
