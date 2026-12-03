# ruff: noqa: SLF001
from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock, Mock, patch

import orjson
import polars as pl
import pytest
from sqlalchemy import insert, select

from mbmmi.dataset.dataset_manager import DatasetManager
from mbmmi.dataset.path import DatasetPath
from mbmmi.dataset.table import Dataset, DatasetType
from mbmmi.recipe.common import JobType
from mbmmi.util.arrow_utils import save_arrow_file


async def create_test_arrow_files(
    dataset_dir: Path,
    dataset_table: pl.LazyFrame,
    annotation_table: pl.LazyFrame,
    predicted_table: pl.LazyFrame,
):
    """テスト用のArrowファイルを作成するヘルパー関数"""
    dataset_dir.mkdir(parents=True, exist_ok=True)
    await save_arrow_file(dataset_table, dataset_dir / "dataset.arrow")
    await save_arrow_file(annotation_table, dataset_dir / "annotation.arrow")
    await save_arrow_file(predicted_table, dataset_dir / "predicted.arrow")


@pytest.fixture
def mock_get_epoch_seconds():
    """get_epoch_seconds()をパッチしたfixture"""
    with patch("mbmmi.dataset.dataset_manager.get_epoch_seconds") as mock_dm:
        mock_dm.return_value = 1234567890
        yield mock_dm


@pytest.fixture
def mock_get_settings(mock_settings):
    """get_settings()をパッチしたfixture"""
    patcher = patch("mbmmi.dataset.dataset_manager.get_settings")
    mock = patcher.start()
    mock.return_value = mock_settings
    # mock_get_settings.dataset_dir もアクセス可能にする
    mock.dataset_dir = mock_settings.dataset_dir
    yield mock
    patcher.stop()


@pytest.fixture
def mock_dataset_path(tmp_path):
    """DatasetPathのモック。実際の Path を返しやすくするため tmp_path を使う"""
    path = Mock()
    path.dataset_exists.return_value = False

    # 実ファイル/ディレクトリの Path を返す
    # dataset_dir の返り値は Mock にしておき、テストから
    #  .exists.return_value を設定可能とする
    dataset_dir_path = tmp_path / "dataset_dir"
    dataset_dir_return = MagicMock()
    dataset_dir_return.exists = Mock(return_value=False)
    # __truediv__ (/) は実際の Path を返すようにする
    dataset_dir_return.__truediv__.side_effect = lambda other: dataset_dir_path / other
    path.dataset_dir.return_value = dataset_dir_return

    path.dataset_arrow.return_value = tmp_path / "dataset.arrow"
    annotation_arrow = tmp_path / "annotation.arrow"
    annotation_arrow.touch()  # ファイルが存在するようにする
    path.annotation_arrow.return_value = annotation_arrow
    path.annotation_arrow_tmp.return_value = tmp_path / "annotation.arrow.tmp"
    path.predicted_arrow.return_value = tmp_path / "predicted.arrow"

    return path


@pytest.fixture
def mock_job_registry():
    """JobRegistryのモック"""
    registry = Mock()
    registry.get_all_processing_jobs = AsyncMock(return_value=[])
    return registry


@pytest.fixture
def dataset_manager(tmp_path, mock_job_registry, dataset_engine, mock_get_settings):
    """DatasetManagerのインスタンス"""
    dataset_dir = Path(mock_get_settings.dataset_dir)
    dataset_dir.mkdir()
    return DatasetManager(
        dataset_dir=str(dataset_dir),
        job_registry=mock_job_registry,
        dataset_engine_factory=lambda: dataset_engine,
    )


@pytest.fixture
def mock_count_rows(monkeypatch):
    """`count_rows` を AsyncMock に差し替えるフィクスチャ。テスト内で
    `mock_count_rows.side_effect` や `mock_count_rows.return_value` を設定して使う。
    """
    mock = AsyncMock()
    monkeypatch.setattr("mbmmi.dataset.dataset_manager.count_rows", mock)
    return mock


class TestDatasetManager:
    """DatasetManagerのテストクラス"""

    @pytest.mark.anyio
    async def test_exists_dataset_in_db(self, dataset_manager, dataset_engine):
        """DBにDatasetが存在する場合True"""

        # DBにレコードを挿入
        with dataset_engine.begin() as conn:
            conn.execute(
                insert(Dataset).values(
                    dataset_name="test_dataset",
                    dataset_type=DatasetType.ADC,
                    created_date=1234567890,
                    last_modified_date=1234567890,
                )
            )

        assert await dataset_manager.exists("ADC", "test_dataset") is True

    @pytest.mark.anyio
    async def test_exists_dataset_not_in_db(self, dataset_manager):
        """DBにDatasetが存在しない場合False"""
        assert await dataset_manager.exists("ADC", "nonexistent") is False

    @pytest.mark.anyio
    async def test_exists_with_processing_job(self, dataset_manager, mock_job_registry):
        """処理中のジョブが存在する場合True (include_processing_jobs=True)"""
        mock_job_registry.get_all_processing_jobs.return_value = [
            Mock(dataset_type="ADC", dataset_name="processing_dataset")
        ]

        result = await dataset_manager.exists(
            "ADC", "processing_dataset", include_processing_jobs=True
        )
        assert result is True

    @pytest.mark.anyio
    async def test_exists_with_processing_job_not_included(
        self, dataset_manager, mock_job_registry
    ):
        """処理中のジョブが存在してもinclude_processing_jobs=Falseの場合False"""
        mock_job_registry.get_all_processing_jobs.return_value = [
            Mock(dataset_type="ADC", dataset_name="processing_dataset")
        ]

        result = await dataset_manager.exists(
            "ADC", "processing_dataset", include_processing_jobs=False
        )
        assert result is False

    @pytest.mark.anyio
    async def test_exists_both_db_and_processing(
        self, dataset_manager, dataset_engine, mock_job_registry
    ):
        """DBと処理中ジョブの両方に存在する場合True"""

        # DBにレコードを挿入
        with dataset_engine.begin() as conn:
            conn.execute(
                insert(Dataset).values(
                    dataset_name="test_dataset",
                    dataset_type=DatasetType.ADC,
                    created_date=1234567890,
                    last_modified_date=1234567890,
                )
            )

        mock_job_registry.get_all_processing_jobs.return_value = [
            Mock(dataset_type="ADC", dataset_name="test_dataset")
        ]

        assert await dataset_manager.exists("ADC", "test_dataset") is True

    @pytest.mark.anyio
    async def test_exists_different_dataset_type(self, dataset_manager, dataset_engine):
        """異なるdataset_typeの場合False"""

        # DBにADCタイプを挿入
        with dataset_engine.begin() as conn:
            conn.execute(
                insert(Dataset).values(
                    dataset_name="test_dataset",
                    dataset_type=DatasetType.ADC,
                    created_date=1234567890,
                    last_modified_date=1234567890,
                )
            )

        # Trainable D2Dで検索
        assert await dataset_manager.exists("Trainable D2D", "test_dataset") is False

    @pytest.mark.anyio
    async def test_delete_dataset_exists_with_directory(
        self, dataset_manager, dataset_engine
    ):
        """DBとディレクトリが存在する場合、両方削除"""
        # DBにレコードを挿入
        with dataset_engine.begin() as conn:
            conn.execute(
                insert(Dataset).values(
                    dataset_name="test_dataset",
                    dataset_type=DatasetType.ADC,
                    created_date=1234567890,
                    last_modified_date=1234567890,
                )
            )

        # 実際のディレクトリを作成
        dataset_dir = Path(dataset_manager.dataset_dir) / "ADC" / "test_dataset"
        dataset_dir.mkdir(parents=True)
        assert dataset_dir.exists()

        # 削除実行
        await dataset_manager.delete("ADC", "test_dataset")

        # DBから削除されたことを確認
        with dataset_engine.connect() as conn:
            result = conn.execute(
                select(Dataset).where(
                    Dataset.dataset_name == "test_dataset",
                    Dataset.dataset_type == DatasetType.ADC,
                )
            ).first()
            assert result is None

        # ディレクトリが削除されたことを確認
        assert not dataset_dir.exists()

    @pytest.mark.anyio
    async def test_delete_dataset_exists_without_directory(
        self, dataset_manager, dataset_engine
    ):
        """DBにのみ存在し、ディレクトリが存在しない場合"""

        # DBにレコードを挿入
        with dataset_engine.begin() as conn:
            conn.execute(
                insert(Dataset).values(
                    dataset_name="test_dataset",
                    dataset_type=DatasetType.ADC,
                    created_date=1234567890,
                    last_modified_date=1234567890,
                )
            )

        # 削除実行
        await dataset_manager.delete("ADC", "test_dataset")

        # DBから削除されたことを確認
        with dataset_engine.connect() as conn:
            result = conn.execute(
                select(Dataset).where(
                    Dataset.dataset_name == "test_dataset",
                    Dataset.dataset_type == DatasetType.ADC,
                )
            ).first()
            assert result is None

    @pytest.mark.anyio
    async def test_delete_dataset_not_exists(self, dataset_manager, dataset_engine):
        """存在しないDatasetを削除してもエラーにならない"""
        # 削除実行(エラーにならないことを確認)
        await dataset_manager.delete("ADC", "nonexistent_dataset")

    @pytest.mark.anyio
    @patch("mbmmi.dataset.dataset_manager.anyio.to_thread.run_sync")
    async def test_delete_with_error_rollback(
        self, mock_run_sync, dataset_manager, dataset_engine
    ):
        """ファイル削除中にエラーが発生した場合、DB削除もロールバックされる"""
        # Arrange: DBにレコードを挿入
        with dataset_engine.begin() as conn:
            conn.execute(
                insert(Dataset).values(
                    dataset_name="test_dataset",
                    dataset_type=DatasetType.ADC,
                    created_date=1234567890,
                    last_modified_date=1234567890,
                )
            )

        # 実際のディレクトリを作成
        dataset_dir = Path(dataset_manager.dataset_dir) / "ADC" / "test_dataset"
        dataset_dir.mkdir(parents=True)

        # run_syncでOSErrorを発生させる(FileNotFoundError以外)
        async def mock_error(*args, **kwargs):
            raise OSError

        mock_run_sync.side_effect = mock_error

        # Act & Assert: 削除実行でエラーが発生することを確認
        with pytest.raises(OSError):
            await dataset_manager.delete("ADC", "test_dataset")

        # DBはロールバックされているため、レコードがまだ存在する
        with dataset_engine.connect() as conn:
            result = conn.execute(
                select(Dataset).where(
                    Dataset.dataset_name == "test_dataset",
                    Dataset.dataset_type == DatasetType.ADC,
                )
            ).first()
            assert result is not None

    @pytest.mark.anyio
    @patch("mbmmi.dataset.dataset_manager.anyio.to_thread.run_sync")
    async def test_delete_with_file_not_found_commits(
        self, mock_run_sync, dataset_manager, dataset_engine, caplog
    ):
        """ディレクトリが存在しない場合(FileNotFoundError)でもDB削除は成功する"""

        # Arrange: DBにレコードを挿入
        with dataset_engine.begin() as conn:
            conn.execute(
                insert(Dataset).values(
                    dataset_name="test_dataset",
                    dataset_type=DatasetType.ADC,
                    created_date=1234567890,
                    last_modified_date=1234567890,
                )
            )

        # run_syncでFileNotFoundErrorを発生させる
        async def mock_file_not_found(*args, **kwargs):
            raise FileNotFoundError

        mock_run_sync.side_effect = mock_file_not_found

        # Act: 削除実行
        caplog.clear()
        await dataset_manager.delete("ADC", "test_dataset")

        # Assert: DBからは削除されている
        with dataset_engine.connect() as conn:
            result = conn.execute(
                select(Dataset).where(
                    Dataset.dataset_name == "test_dataset",
                    Dataset.dataset_type == DatasetType.ADC,
                )
            ).first()
            assert result is None

    @pytest.mark.anyio
    async def test_delete_different_dataset_type(self, dataset_manager, dataset_engine):
        """異なるdataset_typeのデータは削除されない"""

        # DBにADCタイプを挿入
        with dataset_engine.begin() as conn:
            conn.execute(
                insert(Dataset).values(
                    dataset_name="test_dataset",
                    dataset_type=DatasetType.ADC,
                    created_date=1234567890,
                    last_modified_date=1234567890,
                )
            )

        # Trainable D2Dで削除実行
        await dataset_manager.delete("Trainable D2D", "test_dataset")

        # ADCタイプのデータはまだ存在する
        with dataset_engine.connect() as conn:
            result = conn.execute(
                select(Dataset).where(
                    Dataset.dataset_name == "test_dataset",
                    Dataset.dataset_type == DatasetType.ADC,
                )
            ).first()
            assert result is not None

    @pytest.mark.anyio
    async def test_search_defects_normal(self, dataset_manager):
        """正常なdefect検索"""
        # 実際のディレクトリとファイルを作成
        dataset_dir = Path(dataset_manager.dataset_dir) / "d2d" / "test"
        dataset_dir.mkdir(parents=True)

        # Arrowテーブルを作成
        dataset_table = pl.LazyFrame(
            {
                "dataset_id": [1, 2, 3],
                "tool_execution_date": [1, 2, 3],
                "tool_name": ["name1", "name2", "name3"],
                "result_execution_date": [1, 2, 3],
                "result_name": ["rname1", "rname2", "rname3"],
                "class_name": ["cls1", "cls2", "cls3"],
                "recipe_name": ["rec1", "rec2", "rec3"],
                "defect_id": [1, 2, 3],
                "chip_x": [0, 1, 2],
                "chip_y": [0, 1, 2],
                "coord_x": [10.0, 20.0, 30.0],
                "coord_y": [10.0, 20.0, 30.0],
                "abnormality": [1.0, 2.0, 3.0],
                "id": [1, 2, 3],
                "iid": [1, 2, 3],
                "idx": [0, 1, 2],
                "width": [5, 6, 7],
                "height": [5, 6, 7],
                "area": [25, 36, 47],
                "caught_by": [1, 2, 3],
                "rect_left": [0, 0, 0],
                "rect_top": [0, 0, 0],
                "rect_right": [5, 6, 7],
                "rect_bottom": [5, 6, 7],
                "gray": [100, 110, 120],
                "gray_diff": [10, 15, 20],
                "layers": [[1, 2], [3, 4], [5, 6]],
                "job_type": [
                    JobType.TRAINABLE_D2D.value,
                    JobType.D2D.value,
                    JobType.CAMERA.value,
                ],
            }
        )
        annotation_table = pl.LazyFrame(
            {
                "dataset_id": [1, 2, 3],
                "category": [1, 2, 3],
            }
        )
        predicted_table = pl.LazyFrame(
            {
                "predicted": [1, 2, 3],
            }
        )

        # ファイルを保存
        await save_arrow_file(dataset_table, dataset_dir / "dataset.arrow")
        await save_arrow_file(annotation_table, dataset_dir / "annotation.arrow")
        await save_arrow_file(predicted_table, dataset_dir / "predicted.arrow")

        from mbmmi.db.query import SearchModel

        search_model = SearchModel(start=0, limit=10)
        result = await dataset_manager.search_defects("d2d", "test", search_model)
        assert result.total == 3
        assert len(result.results) == 3
        assert result.results[0].dataset_id == 1
        assert (
            result.results[0].src
            == "/datasets/d2d/test/results/rname1/1/1-1-defect.png"
        )
        assert (
            result.results[0].blob == "/datasets/d2d/test/results/rname1/1/1-1-blob.png"
        )
        assert (
            result.results[0].ref1 == "/datasets/d2d/test/results/rname1/1/1-1-ref1.png"
        )
        assert result.results[0].ref2 == ""
        assert (
            result.results[1].src
            == "/datasets/d2d/test/results/rname2/2/2-2-defect.png"
        )
        assert (
            result.results[1].blob == "/datasets/d2d/test/results/rname2/2/2-2-blob.png"
        )
        assert (
            result.results[1].ref1 == "/datasets/d2d/test/results/rname2/2/2-2-ref1.png"
        )
        assert (
            result.results[1].ref2 == "/datasets/d2d/test/results/rname2/2/2-2-ref2.png"
        )
        assert (
            result.results[2].src
            == "/datasets/d2d/test/results/rname3/3/3-3-defect.png"
        )
        assert (
            result.results[2].blob == "/datasets/d2d/test/results/rname3/3/3-3-blob.png"
        )
        assert result.results[2].ref1 == ""
        assert result.results[2].ref2 == ""

    @pytest.mark.anyio
    async def test_search_defects_epoch_seconds_conversion(self, dataset_manager):
        """Datetime(ms)がエポック秒に変換されることを確認"""
        dataset_dir = Path(dataset_manager.dataset_dir) / "d2d" / "test_epoch"
        dataset_dir.mkdir(parents=True)

        tool_dt = datetime(2020, 1, 1, 0, 0, 1, tzinfo=timezone.utc)
        result_dt = datetime(2020, 1, 1, 0, 0, 2, tzinfo=timezone.utc)

        dataset_table = pl.LazyFrame(
            {
                "dataset_id": [1],
                "tool_execution_date": pl.Series([tool_dt], dtype=pl.Datetime("ms")),
                "tool_name": ["name1"],
                "result_execution_date": pl.Series(
                    [result_dt], dtype=pl.Datetime("ms")
                ),
                "result_name": ["rname1"],
                "class_name": ["cls1"],
                "recipe_name": ["rec1"],
                "defect_id": [1],
                "chip_x": [0],
                "chip_y": [0],
                "coord_x": [10.0],
                "coord_y": [10.0],
                "abnormality": [1.0],
                "id": [1],
                "iid": [1],
                "idx": [0],
                "width": [5],
                "height": [5],
                "area": [25],
                "caught_by": [1],
                "rect_left": [0],
                "rect_top": [0],
                "rect_right": [5],
                "rect_bottom": [5],
                "gray": [100],
                "gray_diff": [10],
                "layers": [[1, 2]],
            }
        )
        annotation_table = pl.LazyFrame({"dataset_id": [1], "category": [1]})
        predicted_table = pl.LazyFrame({"predicted": [1]})

        await create_test_arrow_files(
            dataset_dir, dataset_table, annotation_table, predicted_table
        )

        from mbmmi.db.query import SearchModel

        search_model = SearchModel(start=0, limit=10)
        result = await dataset_manager.search_defects("d2d", "test_epoch", search_model)

        assert result.total == 1
        assert result.results[0].tool_execution_date == int(tool_dt.timestamp())
        assert result.results[0].result_execution_date == int(result_dt.timestamp())

    @pytest.mark.anyio
    async def test_search_defects_file_not_found(
        self, mock_count_rows, dataset_manager, mock_dataset_path
    ):
        """Arrowファイルが存在しない場合"""
        # count_rowsがFileNotFoundErrorを発生させるように設定
        mock_count_rows.side_effect = FileNotFoundError("Arrow file not found")

        from mbmmi.db.query import SearchModel

        search_model = SearchModel(start=0, limit=10)
        result = await dataset_manager.search_defects("d2d", "test", search_model)
        assert result.total == 0
        assert len(result.results) == 0

    @pytest.mark.anyio
    async def test_search_defects_empty_data(self, dataset_manager):
        """空データの検索"""
        # 実際のディレクトリとファイルを作成
        dataset_dir = Path(dataset_manager.dataset_dir) / "d2d" / "test"
        dataset_dir.mkdir(parents=True)

        # 空テーブルを作成
        empty_table = pl.LazyFrame()
        await save_arrow_file(empty_table, dataset_dir / "dataset.arrow")
        await save_arrow_file(empty_table, dataset_dir / "annotation.arrow")
        await save_arrow_file(empty_table, dataset_dir / "predicted.arrow")

        from mbmmi.db.query import SearchModel

        search_model = SearchModel(start=0, limit=10)
        result = await dataset_manager.search_defects("d2d", "test", search_model)
        assert result.total == 0
        assert len(result.results) == 0

    @pytest.mark.anyio
    async def test_search_defects_concatenation_failure_row_mismatch(
        self, dataset_manager
    ):
        """DataFrame連結失敗(行数不一致)のテスト"""
        dataset_dir = Path(dataset_manager.dataset_dir) / "d2d" / "test"

        # 行数が異なるテーブルを作成(dataset: 3行, annotation: 2行, predicted: 3行)
        dataset_table = pl.LazyFrame(
            {
                "dataset_id": [1, 2, 3],
                "tool_execution_date": [1, 2, 3],
                "tool_name": ["name1", "name2", "name3"],
                "result_execution_date": [1, 2, 3],
                "result_name": ["rname1", "rname2", "rname3"],
                "class_name": ["cls1", "cls2", "cls3"],
                "recipe_name": ["rec1", "rec2", "rec3"],
                "defect_id": [1, 2, 3],
                "chip_x": [0, 1, 2],
                "chip_y": [0, 1, 2],
                "coord_x": [10.0, 20.0, 30.0],
                "coord_y": [10.0, 20.0, 30.0],
                "abnormality": [1.0, 2.0, 3.0],
                "id": [1, 2, 3],
                "iid": [1, 2, 3],
                "idx": [1, 2, 3],
                "width": [5, 6, 7],
                "height": [5, 6, 7],
                "area": [25, 36, 49],
                "caught_by": [1, 2, 3],
                "rect_left": [0, 0, 0],
                "rect_top": [0, 0, 0],
                "rect_right": [5, 6, 7],
                "rect_bottom": [5, 6, 7],
                "gray": [100, 110, 120],
                "gray_diff": [10, 15, 20],
                "layers": [[1, 2], [3, 4], [5, 6]],
            }
        )
        annotation_table = pl.LazyFrame(
            {
                "dataset_id": [1, 2],
                "category": [1, 2],  # 2行のみ
            }
        )
        predicted_table = pl.LazyFrame(
            {
                "predicted": [1, 2, 3],  # 3行
            }
        )

        await create_test_arrow_files(
            dataset_dir, dataset_table, annotation_table, predicted_table
        )

        from mbmmi.db.query import SearchModel

        search_model = SearchModel(start=0, limit=10)
        result = await dataset_manager.search_defects("d2d", "test", search_model)
        assert result.total == 0
        assert result.results == []

    @pytest.mark.anyio
    async def test_search_defects_with_filter(self, dataset_manager):
        """フィルタ適用"""
        dataset_dir = Path(dataset_manager.dataset_dir) / "d2d" / "test"

        tool_dt_1 = datetime.fromtimestamp(1, tz=timezone.utc)
        tool_dt_2 = datetime.fromtimestamp(2, tz=timezone.utc)
        result_dt_1 = datetime.fromtimestamp(1, tz=timezone.utc)
        result_dt_2 = datetime.fromtimestamp(2, tz=timezone.utc)

        dataset_table = pl.LazyFrame(
            {
                "dataset_id": [1, 2],
                "tool_execution_date": pl.Series(
                    [tool_dt_1, tool_dt_2], dtype=pl.Datetime("ms")
                ),
                "tool_name": ["name1", "name2"],
                "result_execution_date": pl.Series(
                    [result_dt_1, result_dt_2], dtype=pl.Datetime("ms")
                ),
                "result_name": ["rname1", "rname2"],
                "class_name": ["cls1", "cls2"],
                "recipe_name": ["rec1", "rec2"],
                "defect_id": [1, 2],
                "chip_x": [0, 1],
                "chip_y": [0, 1],
                "coord_x": [10.0, 20.0],
                "coord_y": [10.0, 20.0],
                "abnormality": [1.0, 2.0],
                "id": [1, 2],
                "iid": [1, 2],
                "idx": [1, 2],
                "width": [5, 6],
                "height": [5, 6],
                "area": [25, 36],
                "caught_by": [1, 2],
                "rect_left": [0, 0],
                "rect_top": [0, 0],
                "rect_right": [5, 6],
                "rect_bottom": [5, 6],
                "gray": [100, 110],
                "gray_diff": [10, 15],
                "layers": [[1, 2], [3, 4]],
            }
        )
        annotation_table = pl.LazyFrame(
            {
                "dataset_id": [1, 2],
                "category": [1, 2],
            }
        )
        predicted_table = pl.LazyFrame(
            {
                "predicted": [1, 2],
            }
        )

        await create_test_arrow_files(
            dataset_dir, dataset_table, annotation_table, predicted_table
        )

        from mbmmi.db.query import FilterItem, FilterModel, SearchModel

        filter_model = FilterModel(
            logic_operator="and",
            items=[FilterItem(field="toolExecutionDate", operator="equals", value=1)],
        )
        # layers フィールドに対する isAnyOf フィルタを追加
        # ここでは layers が [[1,2], [3,4]] なので値 [1] を含む行が残るはず
        filter_model.items.append(
            FilterItem(field="layers", operator="isAnyOf", value=[1])
        )
        search_model = SearchModel(filter=filter_model, start=0, limit=10)
        result = await dataset_manager.search_defects("d2d", "test", search_model)
        assert result.total == 1
        assert len(result.results) == 1
        assert result.results[0].tool_execution_date == 1

    @pytest.mark.anyio
    async def test_search_defects_filter_date_is(self, dataset_manager):
        """日時フィルタのisが分単位で判定されることを確認"""
        dataset_dir = Path(dataset_manager.dataset_dir) / "d2d" / "test_date_is"

        tool_dt_1 = datetime(2020, 1, 1, 0, 0, 30, tzinfo=timezone.utc)
        tool_dt_2 = datetime(2020, 1, 1, 0, 1, 10, tzinfo=timezone.utc)
        result_dt_1 = datetime(2020, 1, 1, 0, 0, 31, tzinfo=timezone.utc)
        result_dt_2 = datetime(2020, 1, 1, 0, 1, 11, tzinfo=timezone.utc)

        dataset_table = pl.LazyFrame(
            {
                "dataset_id": [1, 2],
                "tool_execution_date": pl.Series(
                    [tool_dt_1, tool_dt_2], dtype=pl.Datetime("ms")
                ),
                "tool_name": ["name1", "name2"],
                "result_execution_date": pl.Series(
                    [result_dt_1, result_dt_2], dtype=pl.Datetime("ms")
                ),
                "result_name": ["rname1", "rname2"],
                "class_name": ["cls1", "cls2"],
                "recipe_name": ["rec1", "rec2"],
                "defect_id": [1, 2],
                "chip_x": [0, 1],
                "chip_y": [0, 1],
                "coord_x": [10.0, 20.0],
                "coord_y": [10.0, 20.0],
                "abnormality": [1.0, 2.0],
                "id": [1, 2],
                "iid": [1, 2],
                "idx": [1, 2],
                "width": [5, 6],
                "height": [5, 6],
                "area": [25, 36],
                "caught_by": [1, 2],
                "rect_left": [0, 0],
                "rect_top": [0, 0],
                "rect_right": [5, 6],
                "rect_bottom": [5, 6],
                "gray": [100, 110],
                "gray_diff": [10, 15],
                "layers": [[1, 2], [3, 4]],
            }
        )
        annotation_table = pl.LazyFrame({"dataset_id": [1, 2], "category": [1, 2]})
        predicted_table = pl.LazyFrame({"predicted": [1, 2]})

        await create_test_arrow_files(
            dataset_dir, dataset_table, annotation_table, predicted_table
        )

        from mbmmi.db.query import FilterItem, FilterModel, SearchModel

        minute_start = datetime(2020, 1, 1, 0, 0, 0, tzinfo=timezone.utc)
        filter_model = FilterModel(
            logic_operator="and",
            items=[
                FilterItem(
                    field="tool_execution_date",
                    operator="is",
                    value=int(minute_start.timestamp()),
                )
            ],
        )
        search_model = SearchModel(filter=filter_model, start=0, limit=10)
        result = await dataset_manager.search_defects(
            "d2d", "test_date_is", search_model
        )

        assert result.total == 1
        assert len(result.results) == 1
        assert result.results[0].tool_execution_date == int(tool_dt_1.timestamp())

    @pytest.mark.anyio
    async def test_search_defects_filter_date_not(self, dataset_manager):
        """日時フィルタのnotが分単位で判定されることを確認"""
        dataset_dir = Path(dataset_manager.dataset_dir) / "d2d" / "test_date_not"

        tool_dt_1 = datetime(2020, 1, 1, 0, 0, 30, tzinfo=timezone.utc)
        tool_dt_2 = datetime(2020, 1, 1, 0, 1, 10, tzinfo=timezone.utc)
        result_dt_1 = datetime(2020, 1, 1, 0, 0, 31, tzinfo=timezone.utc)
        result_dt_2 = datetime(2020, 1, 1, 0, 1, 11, tzinfo=timezone.utc)

        dataset_table = pl.LazyFrame(
            {
                "dataset_id": [1, 2],
                "tool_execution_date": pl.Series(
                    [tool_dt_1, tool_dt_2], dtype=pl.Datetime("ms")
                ),
                "tool_name": ["name1", "name2"],
                "result_execution_date": pl.Series(
                    [result_dt_1, result_dt_2], dtype=pl.Datetime("ms")
                ),
                "result_name": ["rname1", "rname2"],
                "class_name": ["cls1", "cls2"],
                "recipe_name": ["rec1", "rec2"],
                "defect_id": [1, 2],
                "chip_x": [0, 1],
                "chip_y": [0, 1],
                "coord_x": [10.0, 20.0],
                "coord_y": [10.0, 20.0],
                "abnormality": [1.0, 2.0],
                "id": [1, 2],
                "iid": [1, 2],
                "idx": [1, 2],
                "width": [5, 6],
                "height": [5, 6],
                "area": [25, 36],
                "caught_by": [1, 2],
                "rect_left": [0, 0],
                "rect_top": [0, 0],
                "rect_right": [5, 6],
                "rect_bottom": [5, 6],
                "gray": [100, 110],
                "gray_diff": [10, 15],
                "layers": [[1, 2], [3, 4]],
            }
        )
        annotation_table = pl.LazyFrame({"dataset_id": [1, 2], "category": [1, 2]})
        predicted_table = pl.LazyFrame({"predicted": [1, 2]})

        await create_test_arrow_files(
            dataset_dir, dataset_table, annotation_table, predicted_table
        )

        from mbmmi.db.query import FilterItem, FilterModel, SearchModel

        minute_start = datetime(2020, 1, 1, 0, 0, 0, tzinfo=timezone.utc)
        filter_model = FilterModel(
            logic_operator="and",
            items=[
                FilterItem(
                    field="tool_execution_date",
                    operator="not",
                    value=int(minute_start.timestamp()),
                )
            ],
        )
        search_model = SearchModel(filter=filter_model, start=0, limit=10)
        result = await dataset_manager.search_defects(
            "d2d", "test_date_not", search_model
        )

        assert result.total == 1
        assert len(result.results) == 1
        assert result.results[0].tool_execution_date == int(tool_dt_2.timestamp())

    @pytest.mark.anyio
    async def test_search_defects_filter_date_after(self, dataset_manager):
        """日時フィルタのafterが分単位の境界で判定されることを確認"""
        dataset_dir = Path(dataset_manager.dataset_dir) / "d2d" / "test_date_after"

        tool_dt_1 = datetime(2020, 1, 1, 0, 0, 30, tzinfo=timezone.utc)
        tool_dt_2 = datetime(2020, 1, 1, 0, 1, 10, tzinfo=timezone.utc)
        result_dt_1 = datetime(2020, 1, 1, 0, 0, 31, tzinfo=timezone.utc)
        result_dt_2 = datetime(2020, 1, 1, 0, 1, 11, tzinfo=timezone.utc)

        dataset_table = pl.LazyFrame(
            {
                "dataset_id": [1, 2],
                "tool_execution_date": pl.Series(
                    [tool_dt_1, tool_dt_2], dtype=pl.Datetime("ms")
                ),
                "tool_name": ["name1", "name2"],
                "result_execution_date": pl.Series(
                    [result_dt_1, result_dt_2], dtype=pl.Datetime("ms")
                ),
                "result_name": ["rname1", "rname2"],
                "class_name": ["cls1", "cls2"],
                "recipe_name": ["rec1", "rec2"],
                "defect_id": [1, 2],
                "chip_x": [0, 1],
                "chip_y": [0, 1],
                "coord_x": [10.0, 20.0],
                "coord_y": [10.0, 20.0],
                "abnormality": [1.0, 2.0],
                "id": [1, 2],
                "iid": [1, 2],
                "idx": [1, 2],
                "width": [5, 6],
                "height": [5, 6],
                "area": [25, 36],
                "caught_by": [1, 2],
                "rect_left": [0, 0],
                "rect_top": [0, 0],
                "rect_right": [5, 6],
                "rect_bottom": [5, 6],
                "gray": [100, 110],
                "gray_diff": [10, 15],
                "layers": [[1, 2], [3, 4]],
            }
        )
        annotation_table = pl.LazyFrame({"dataset_id": [1, 2], "category": [1, 2]})
        predicted_table = pl.LazyFrame({"predicted": [1, 2]})

        await create_test_arrow_files(
            dataset_dir, dataset_table, annotation_table, predicted_table
        )

        from mbmmi.db.query import FilterItem, FilterModel, SearchModel

        minute_start = datetime(2020, 1, 1, 0, 0, 0, tzinfo=timezone.utc)
        filter_model = FilterModel(
            logic_operator="and",
            items=[
                FilterItem(
                    field="tool_execution_date",
                    operator="after",
                    value=int(minute_start.timestamp()),
                )
            ],
        )
        search_model = SearchModel(filter=filter_model, start=0, limit=10)
        result = await dataset_manager.search_defects(
            "d2d", "test_date_after", search_model
        )

        assert result.total == 1
        assert len(result.results) == 1
        assert result.results[0].tool_execution_date == int(tool_dt_2.timestamp())

    @pytest.mark.anyio
    async def test_search_defects_filter_date_on_or_after(self, dataset_manager):
        """日時フィルタのonOrAfterが値以上で判定されることを確認"""
        dataset_dir = (
            Path(dataset_manager.dataset_dir) / "d2d" / "test_date_on_or_after"
        )

        tool_dt_1 = datetime(2020, 1, 1, 0, 0, 30, tzinfo=timezone.utc)
        tool_dt_2 = datetime(2020, 1, 1, 0, 1, 10, tzinfo=timezone.utc)
        result_dt_1 = datetime(2020, 1, 1, 0, 0, 31, tzinfo=timezone.utc)
        result_dt_2 = datetime(2020, 1, 1, 0, 1, 11, tzinfo=timezone.utc)

        dataset_table = pl.LazyFrame(
            {
                "dataset_id": [1, 2],
                "tool_execution_date": pl.Series(
                    [tool_dt_1, tool_dt_2], dtype=pl.Datetime("ms")
                ),
                "tool_name": ["name1", "name2"],
                "result_execution_date": pl.Series(
                    [result_dt_1, result_dt_2], dtype=pl.Datetime("ms")
                ),
                "result_name": ["rname1", "rname2"],
                "class_name": ["cls1", "cls2"],
                "recipe_name": ["rec1", "rec2"],
                "defect_id": [1, 2],
                "chip_x": [0, 1],
                "chip_y": [0, 1],
                "coord_x": [10.0, 20.0],
                "coord_y": [10.0, 20.0],
                "abnormality": [1.0, 2.0],
                "id": [1, 2],
                "iid": [1, 2],
                "idx": [1, 2],
                "width": [5, 6],
                "height": [5, 6],
                "area": [25, 36],
                "caught_by": [1, 2],
                "rect_left": [0, 0],
                "rect_top": [0, 0],
                "rect_right": [5, 6],
                "rect_bottom": [5, 6],
                "gray": [100, 110],
                "gray_diff": [10, 15],
                "layers": [[1, 2], [3, 4]],
            }
        )
        annotation_table = pl.LazyFrame({"dataset_id": [1, 2], "category": [1, 2]})
        predicted_table = pl.LazyFrame({"predicted": [1, 2]})

        await create_test_arrow_files(
            dataset_dir, dataset_table, annotation_table, predicted_table
        )

        from mbmmi.db.query import FilterItem, FilterModel, SearchModel

        minute_start = datetime(2020, 1, 1, 0, 0, 0, tzinfo=timezone.utc)
        filter_model = FilterModel(
            logic_operator="and",
            items=[
                FilterItem(
                    field="tool_execution_date",
                    operator="onOrAfter",
                    value=int(minute_start.timestamp()),
                )
            ],
        )
        search_model = SearchModel(filter=filter_model, start=0, limit=10)
        result = await dataset_manager.search_defects(
            "d2d", "test_date_on_or_after", search_model
        )

        assert result.total == 2
        assert len(result.results) == 2
        assert [record.tool_execution_date for record in result.results] == [
            int(tool_dt_1.timestamp()),
            int(tool_dt_2.timestamp()),
        ]

    @pytest.mark.anyio
    async def test_search_defects_filter_date_before(self, dataset_manager):
        """日時フィルタのbeforeが値未満で判定されることを確認"""
        dataset_dir = Path(dataset_manager.dataset_dir) / "d2d" / "test_date_before"

        tool_dt_1 = datetime(2020, 1, 1, 0, 0, 30, tzinfo=timezone.utc)
        tool_dt_2 = datetime(2020, 1, 1, 0, 1, 10, tzinfo=timezone.utc)
        result_dt_1 = datetime(2020, 1, 1, 0, 0, 31, tzinfo=timezone.utc)
        result_dt_2 = datetime(2020, 1, 1, 0, 1, 11, tzinfo=timezone.utc)

        dataset_table = pl.LazyFrame(
            {
                "dataset_id": [1, 2],
                "tool_execution_date": pl.Series(
                    [tool_dt_1, tool_dt_2], dtype=pl.Datetime("ms")
                ),
                "tool_name": ["name1", "name2"],
                "result_execution_date": pl.Series(
                    [result_dt_1, result_dt_2], dtype=pl.Datetime("ms")
                ),
                "result_name": ["rname1", "rname2"],
                "class_name": ["cls1", "cls2"],
                "recipe_name": ["rec1", "rec2"],
                "defect_id": [1, 2],
                "chip_x": [0, 1],
                "chip_y": [0, 1],
                "coord_x": [10.0, 20.0],
                "coord_y": [10.0, 20.0],
                "abnormality": [1.0, 2.0],
                "id": [1, 2],
                "iid": [1, 2],
                "idx": [1, 2],
                "width": [5, 6],
                "height": [5, 6],
                "area": [25, 36],
                "caught_by": [1, 2],
                "rect_left": [0, 0],
                "rect_top": [0, 0],
                "rect_right": [5, 6],
                "rect_bottom": [5, 6],
                "gray": [100, 110],
                "gray_diff": [10, 15],
                "layers": [[1, 2], [3, 4]],
            }
        )
        annotation_table = pl.LazyFrame({"dataset_id": [1, 2], "category": [1, 2]})
        predicted_table = pl.LazyFrame({"predicted": [1, 2]})

        await create_test_arrow_files(
            dataset_dir, dataset_table, annotation_table, predicted_table
        )

        from mbmmi.db.query import FilterItem, FilterModel, SearchModel

        minute_start = datetime(2020, 1, 1, 0, 0, 0, tzinfo=timezone.utc)
        filter_model = FilterModel(
            logic_operator="and",
            items=[
                FilterItem(
                    field="tool_execution_date",
                    operator="before",
                    value=int(minute_start.timestamp()),
                )
            ],
        )
        search_model = SearchModel(filter=filter_model, start=0, limit=10)
        result = await dataset_manager.search_defects(
            "d2d", "test_date_before", search_model
        )

        assert result.total == 0
        assert len(result.results) == 0

    @pytest.mark.anyio
    async def test_search_defects_filter_date_on_or_before(self, dataset_manager):
        """日時フィルタのonOrBeforeが分単位の境界で判定されることを確認"""
        dataset_dir = (
            Path(dataset_manager.dataset_dir) / "d2d" / "test_date_on_or_before"
        )

        tool_dt_1 = datetime(2020, 1, 1, 0, 0, 30, tzinfo=timezone.utc)
        tool_dt_2 = datetime(2020, 1, 1, 0, 1, 10, tzinfo=timezone.utc)
        result_dt_1 = datetime(2020, 1, 1, 0, 0, 31, tzinfo=timezone.utc)
        result_dt_2 = datetime(2020, 1, 1, 0, 1, 11, tzinfo=timezone.utc)

        dataset_table = pl.LazyFrame(
            {
                "dataset_id": [1, 2],
                "tool_execution_date": pl.Series(
                    [tool_dt_1, tool_dt_2], dtype=pl.Datetime("ms")
                ),
                "tool_name": ["name1", "name2"],
                "result_execution_date": pl.Series(
                    [result_dt_1, result_dt_2], dtype=pl.Datetime("ms")
                ),
                "result_name": ["rname1", "rname2"],
                "class_name": ["cls1", "cls2"],
                "recipe_name": ["rec1", "rec2"],
                "defect_id": [1, 2],
                "chip_x": [0, 1],
                "chip_y": [0, 1],
                "coord_x": [10.0, 20.0],
                "coord_y": [10.0, 20.0],
                "abnormality": [1.0, 2.0],
                "id": [1, 2],
                "iid": [1, 2],
                "idx": [1, 2],
                "width": [5, 6],
                "height": [5, 6],
                "area": [25, 36],
                "caught_by": [1, 2],
                "rect_left": [0, 0],
                "rect_top": [0, 0],
                "rect_right": [5, 6],
                "rect_bottom": [5, 6],
                "gray": [100, 110],
                "gray_diff": [10, 15],
                "layers": [[1, 2], [3, 4]],
            }
        )
        annotation_table = pl.LazyFrame({"dataset_id": [1, 2], "category": [1, 2]})
        predicted_table = pl.LazyFrame({"predicted": [1, 2]})

        await create_test_arrow_files(
            dataset_dir, dataset_table, annotation_table, predicted_table
        )

        from mbmmi.db.query import FilterItem, FilterModel, SearchModel

        minute_start = datetime(2020, 1, 1, 0, 0, 0, tzinfo=timezone.utc)
        filter_model = FilterModel(
            logic_operator="and",
            items=[
                FilterItem(
                    field="tool_execution_date",
                    operator="onOrBefore",
                    value=int(minute_start.timestamp()),
                )
            ],
        )
        search_model = SearchModel(filter=filter_model, start=0, limit=10)
        result = await dataset_manager.search_defects(
            "d2d", "test_date_on_or_before", search_model
        )

        assert result.total == 1
        assert len(result.results) == 1
        assert result.results[0].tool_execution_date == int(tool_dt_1.timestamp())

    @pytest.mark.anyio
    async def test_search_defects_isanyof_non_layers(self, dataset_manager):
        """非 layers カラムでの isAnyOf フィルタ確認 (tool)"""
        dataset_dir = Path(dataset_manager.dataset_dir) / "d2d" / "test"

        tool_dt_1 = datetime.fromtimestamp(1, tz=timezone.utc)
        tool_dt_2 = datetime.fromtimestamp(2, tz=timezone.utc)
        result_dt_1 = datetime.fromtimestamp(1, tz=timezone.utc)
        result_dt_2 = datetime.fromtimestamp(2, tz=timezone.utc)

        dataset_table = pl.LazyFrame(
            {
                "dataset_id": [1, 2],
                "tool_execution_date": pl.Series(
                    [tool_dt_1, tool_dt_2], dtype=pl.Datetime("ms")
                ),
                "tool_name": ["name1", "name2"],
                "result_execution_date": pl.Series(
                    [result_dt_1, result_dt_2], dtype=pl.Datetime("ms")
                ),
                "result_name": ["rname1", "rname2"],
                "class_name": ["cls1", "cls2"],
                "recipe_name": ["rec1", "rec2"],
                "defect_id": [1, 2],
                "chip_x": [0, 1],
                "chip_y": [0, 1],
                "coord_x": [10.0, 20.0],
                "coord_y": [10.0, 20.0],
                "abnormality": [1.0, 2.0],
                "id": [1, 2],
                "iid": [1, 2],
                "idx": [1, 2],
                "width": [5, 6],
                "height": [5, 6],
                "area": [25, 36],
                "caught_by": [1, 2],
                "rect_left": [0, 0],
                "rect_top": [0, 0],
                "rect_right": [5, 6],
                "rect_bottom": [5, 6],
                "gray": [100, 110],
                "gray_diff": [10, 15],
                "layers": [[1, 2], [3, 4]],
            }
        )
        annotation_table = pl.LazyFrame({"dataset_id": [1, 2], "category": [1, 2]})
        predicted_table = pl.LazyFrame({"predicted": [1, 2]})

        await create_test_arrow_files(
            dataset_dir, dataset_table, annotation_table, predicted_table
        )

        from mbmmi.db.query import FilterItem, FilterModel, SearchModel

        # tool_execution_date に対する isAnyOf フィルタ (値 [1] を含む行を抽出)
        filter_model = FilterModel(
            logic_operator="and",
            items=[
                FilterItem(field="tool_execution_date", operator="isAnyOf", value=[1])
            ],
        )
        search_model = SearchModel(filter=filter_model, start=0, limit=10)
        result = await dataset_manager.search_defects("d2d", "test", search_model)
        assert result.total == 1
        assert len(result.results) == 1
        assert result.results[0].tool_execution_date == 1

    @pytest.mark.anyio
    async def test_search_defects_with_sort(self, dataset_manager):
        """ソート適用"""
        dataset_dir = Path(dataset_manager.dataset_dir) / "d2d" / "test"

        tool_dt_1 = datetime.fromtimestamp(1, tz=timezone.utc)
        tool_dt_2 = datetime.fromtimestamp(2, tz=timezone.utc)
        result_dt_1 = datetime.fromtimestamp(1, tz=timezone.utc)
        result_dt_2 = datetime.fromtimestamp(2, tz=timezone.utc)

        dataset_table = pl.LazyFrame(
            {
                "dataset_id": [1, 2],
                "tool_execution_date": pl.Series(
                    [tool_dt_2, tool_dt_1], dtype=pl.Datetime("ms")
                ),
                "tool_name": ["name1", "name2"],
                "result_execution_date": pl.Series(
                    [result_dt_1, result_dt_2], dtype=pl.Datetime("ms")
                ),
                "result_name": ["rname1", "rname2"],
                "class_name": ["cls1", "cls2"],
                "recipe_name": ["rec1", "rec2"],
                "defect_id": [1, 2],
                "chip_x": [0, 1],
                "chip_y": [0, 1],
                "coord_x": [10.0, 20.0],
                "coord_y": [10.0, 20.0],
                "abnormality": [1.0, 2.0],
                "id": [1, 2],
                "iid": [1, 2],
                "idx": [1, 2],
                "width": [5, 6],
                "height": [5, 6],
                "area": [25, 36],
                "caught_by": [1, 2],
                "rect_left": [0, 0],
                "rect_top": [0, 0],
                "rect_right": [5, 6],
                "rect_bottom": [5, 6],
                "gray": [100, 110],
                "gray_diff": [10, 15],
                "layers": [[1, 2], [3, 4]],
            }
        )
        annotation_table = pl.LazyFrame(
            {
                "dataset_id": [1, 2],
                "category": [1, 2],
            }
        )
        predicted_table = pl.LazyFrame(
            {
                "predicted": [1, 2],
            }
        )

        await create_test_arrow_files(
            dataset_dir, dataset_table, annotation_table, predicted_table
        )

        from mbmmi.db.query import SearchModel, SortItem

        sort_items = [SortItem(field="tool_execution_date", direction="asc")]
        search_model = SearchModel(sort=sort_items, start=0, limit=10)
        result = await dataset_manager.search_defects("d2d", "test", search_model)
        assert result.total == 2
        assert len(result.results) == 2
        assert result.results[0].tool_execution_date == 1  # ソート後

    @pytest.mark.anyio
    async def test_search_defects_with_pagination(self, dataset_manager):
        """ページネーション適用"""
        dataset_dir = Path(dataset_manager.dataset_dir) / "d2d" / "test"

        tool_dt_1 = datetime.fromtimestamp(1, tz=timezone.utc)
        tool_dt_2 = datetime.fromtimestamp(2, tz=timezone.utc)
        tool_dt_3 = datetime.fromtimestamp(3, tz=timezone.utc)
        result_dt_1 = datetime.fromtimestamp(1, tz=timezone.utc)
        result_dt_2 = datetime.fromtimestamp(2, tz=timezone.utc)
        result_dt_3 = datetime.fromtimestamp(3, tz=timezone.utc)

        dataset_table = pl.LazyFrame(
            {
                "dataset_id": [1, 2, 3],
                "tool_execution_date": pl.Series(
                    [tool_dt_1, tool_dt_2, tool_dt_3],
                    dtype=pl.Datetime("ms"),
                ),
                "tool_name": ["name1", "name2", "name3"],
                "result_execution_date": pl.Series(
                    [result_dt_1, result_dt_2, result_dt_3],
                    dtype=pl.Datetime("ms"),
                ),
                "result_name": ["rname1", "rname2", "rname3"],
                "class_name": ["cls1", "cls2", "cls3"],
                "recipe_name": ["rec1", "rec2", "rec3"],
                "defect_id": [1, 2, 3],
                "chip_x": [0, 1, 2],
                "chip_y": [0, 1, 2],
                "coord_x": [10.0, 20.0, 30.0],
                "coord_y": [10.0, 20.0, 30.0],
                "abnormality": [1.0, 2.0, 3.0],
                "id": [1, 2, 3],
                "iid": [1, 2, 3],
                "idx": [1, 2, 3],
                "width": [5, 6, 7],
                "height": [5, 6, 7],
                "area": [25, 36, 49],
                "caught_by": [1, 2, 3],
                "rect_left": [0, 0, 0],
                "rect_top": [0, 0, 0],
                "rect_right": [5, 6, 7],
                "rect_bottom": [5, 6, 7],
                "gray": [100, 110, 120],
                "gray_diff": [10, 15, 20],
                "layers": [[1, 2], [3, 4], [5, 6]],
            }
        )
        annotation_table = pl.LazyFrame(
            {
                "dataset_id": [1, 2, 3],
                "category": [1, 2, 3],
            }
        )
        predicted_table = pl.LazyFrame(
            {
                "predicted": [1, 2, 3],
            }
        )

        await create_test_arrow_files(
            dataset_dir, dataset_table, annotation_table, predicted_table
        )

        from mbmmi.db.query import SearchModel

        search_model = SearchModel(start=1, limit=1)
        result = await dataset_manager.search_defects("d2d", "test", search_model)
        assert result.total == 3
        assert len(result.results) == 1
        assert result.results[0].tool_execution_date == 2

    def test_model_files_path(self, dataset_manager):
        """model_files_path が期待するパスを返すことを確認"""
        paths = dataset_manager.model_files_path("d2d", "test1")

        assert len(paths) == 3
        assert paths[0].name == "annotation.arrow"
        assert paths[1].name == "predicted.arrow"
        assert paths[2].name == "model.pkl"
        assert str(paths[0]).endswith("d2d/test1/annotation.arrow")
        assert str(paths[1]).endswith("d2d/test1/predicted.arrow")
        assert str(paths[2]).endswith("d2d/test1/model.pkl")

    @pytest.mark.anyio
    async def test_update_category(
        self,
        mock_get_epoch_seconds,
        mock_get_settings,
        mock_settings,
        dataset_manager,
        dataset_engine,
    ):
        """update_category が正しく動作することを確認"""
        # mock_settings.dataset_dirをdataset_manager.dataset_dirに合わせる
        type(mock_settings).dataset_dir = property(
            lambda self: str(dataset_manager.dataset_dir)
        )

        # DBに初期データを挿入
        with dataset_engine.begin() as conn:
            conn.execute(
                insert(Dataset).values(
                    dataset_name="test",
                    dataset_type=DatasetType.TrainableD2D,
                    created_date=1000000000,
                    last_modified_date=1000000000,
                )
            )

        # 実際のディレクトリとファイルを作成
        dataset_dir = Path(dataset_manager.dataset_dir) / "TrainableD2D" / "test"
        dataset_dir.mkdir(parents=True)
        original_df = pl.LazyFrame(
            {
                "dataset_id": [1, 2, 3],
                "category": pl.Series("category", [1, 2, 3], dtype=pl.UInt8),
            }
        )
        await save_arrow_file(original_df, dataset_dir / "annotation.arrow")

        # 更新リクエスト
        from mbmmi.dataset.dataset_model import DatasetCategoryUpdateItem

        updates = [
            DatasetCategoryUpdateItem(id=1, category=0),
            DatasetCategoryUpdateItem(id=3, category=0),
        ]

        # 実行
        result = await dataset_manager.update_category("Trainable D2D", "test", updates)

        # 検証
        assert result == 2  # 更新された行数
        # ファイルが更新されたことを確認
        annotation_arrow = dataset_dir / "annotation.arrow"
        assert annotation_arrow.exists()
        saved_df = pl.read_ipc(str(annotation_arrow))
        expected_df = pl.DataFrame(
            {
                "dataset_id": [1, 2, 3],
                "category": pl.Series("category", [0, 2, 0], dtype=pl.UInt8),
            }
        )
        assert saved_df.equals(expected_df)
        assert saved_df.schema["category"] == pl.UInt8

        # DBのlast_modified_dateが更新されたことを確認
        with dataset_engine.connect() as conn:
            row = conn.execute(
                select(Dataset.last_modified_date).where(
                    Dataset.dataset_name == "test",
                    Dataset.dataset_type == DatasetType.TrainableD2D,
                )
            ).first()
            assert row is not None
            assert row[0] == 1234567890

        # record.jsonの内容を検証
        dataset_path = DatasetPath(dataset_manager.dataset_dir, "TrainableD2D", "test")
        record_path = dataset_path.record()
        assert record_path.exists()
        with record_path.open("rb") as f:
            record = orjson.loads(f.read())
        assert record["datasetName"] == "test"
        assert record["datasetType"] == "Trainable D2D"
        assert record["createdDate"] == 1000000000
        assert record["lastModifiedDate"] == 1234567890

    @pytest.mark.anyio
    async def test_update_category_mapping(
        self,
        mock_get_epoch_seconds,
        mock_get_settings,
        mock_settings,
        dataset_manager,
        dataset_engine,
    ):
        """update_category_mapping が正しく動作することを確認"""
        # mock_settings.dataset_dirをdataset_manager.dataset_dirに合わせる
        type(mock_settings).dataset_dir = property(
            lambda self: str(dataset_manager.dataset_dir)
        )

        # DBに初期データを挿入
        with dataset_engine.begin() as conn:
            conn.execute(
                insert(Dataset).values(
                    dataset_name="test",
                    dataset_type=DatasetType.TrainableD2D,
                    created_date=1000000000,
                    last_modified_date=1000000000,
                )
            )

        # 実際のディレクトリとファイルを作成
        dataset_dir = Path(dataset_manager.dataset_dir) / "TrainableD2D" / "test"
        dataset_dir.mkdir(parents=True)
        original_df = pl.LazyFrame(
            {
                "dataset_id": [1, 2, 3],
                "category": pl.Series("category", [1, 2, 3], dtype=pl.UInt8),
            }
        )
        await save_arrow_file(original_df, dataset_dir / "annotation.arrow")

        # 更新リクエスト
        from mbmmi.dataset.dataset_model import DatasetCategoryMappingItem

        updates = [
            DatasetCategoryMappingItem(from_category=1, to_category=0),
        ]

        # 実行
        result = await dataset_manager.update_category_mapping(
            "Trainable D2D", "test", updates
        )

        # 検証
        assert result == 1  # 更新された行数
        # ファイルが更新されたことを確認
        annotation_arrow = dataset_dir / "annotation.arrow"
        assert annotation_arrow.exists()
        saved_df = pl.read_ipc(str(annotation_arrow))
        expected_df = pl.DataFrame(
            {
                "dataset_id": [1, 2, 3],
                "category": pl.Series("category", [0, 2, 3], dtype=pl.UInt8),
            }
        )
        assert saved_df.equals(expected_df)
        assert saved_df.schema["category"] == pl.UInt8

        # DBのlast_modified_dateが更新されたことを確認
        with dataset_engine.connect() as conn:
            row = conn.execute(
                select(Dataset.last_modified_date).where(
                    Dataset.dataset_name == "test",
                    Dataset.dataset_type == DatasetType.TrainableD2D,
                )
            ).first()
            assert row is not None
            assert row[0] == 1234567890

        # record.jsonの内容を検証
        dataset_path = DatasetPath(dataset_manager.dataset_dir, "TrainableD2D", "test")
        record_path = dataset_path.record()
        assert record_path.exists()
        with record_path.open("rb") as f:
            record = orjson.loads(f.read())
        assert record["datasetName"] == "test"
        assert record["datasetType"] == "Trainable D2D"
        assert record["createdDate"] == 1000000000
        assert record["lastModifiedDate"] == 1234567890

    @pytest.mark.anyio
    async def test_search_defects_collect_failure(self, dataset_manager, monkeypatch):
        """pl.collect_allが失敗した場合、空のレスポンスを返すことを確認"""
        dataset_dir = Path(dataset_manager.dataset_dir) / "d2d" / "test_collect_fail"
        dataset_dir.mkdir(parents=True)

        dataset_table = pl.LazyFrame(
            {
                "dataset_id": [1],
                "tool_execution_date": [1],
                "tool_name": ["name1"],
                "result_execution_date": [1],
                "result_name": ["rname1"],
                "class_name": ["cls1"],
                "recipe_name": ["rec1"],
                "defect_id": [1],
                "chip_x": [0],
                "chip_y": [0],
                "coord_x": [10.0],
                "coord_y": [10.0],
                "abnormality": [1.0],
                "id": [1],
                "iid": [1],
                "idx": [0],
                "width": [5],
                "height": [5],
                "area": [25],
                "caught_by": [1],
                "rect_left": [0],
                "rect_top": [0],
                "rect_right": [5],
                "rect_bottom": [5],
                "gray": [100],
                "gray_diff": [10],
                "layers": [[1, 2]],
            }
        )
        annotation_table = pl.LazyFrame({"dataset_id": [1], "category": [1]})
        predicted_table = pl.LazyFrame({"predicted": [1]})

        await save_arrow_file(dataset_table, dataset_dir / "dataset.arrow")
        await save_arrow_file(annotation_table, dataset_dir / "annotation.arrow")
        await save_arrow_file(predicted_table, dataset_dir / "predicted.arrow")

        # pl.collect_allを強制的に失敗させる
        def raise_error(*args, **kwargs):
            raise RuntimeError("collect failed")

        monkeypatch.setattr(pl, "collect_all", raise_error)

        from mbmmi.db.query import SearchModel

        search_model = SearchModel(start=0, limit=10)
        result = await dataset_manager.search_defects(
            "d2d", "test_collect_fail", search_model
        )

        assert result.total == 0
        assert result.results == []

    @pytest.mark.anyio
    async def test_search_defects_without_job_type_column(self, dataset_manager):
        """job_typeカラムが存在しない旧dataset.arrowでも正常に処理できること"""
        dataset_dir = Path(dataset_manager.dataset_dir) / "d2d" / "test_no_job_type"
        dataset_dir.mkdir(parents=True)

        # job_typeを含まない旧定義
        dataset_table = pl.LazyFrame(
            {
                "dataset_id": [1],
                "tool_execution_date": [1],
                "tool_name": ["name1"],
                "result_execution_date": [1],
                "result_name": ["rname1"],
                "class_name": ["cls1"],
                "recipe_name": ["rec1"],
                "defect_id": [1],
                "chip_x": [0],
                "chip_y": [0],
                "coord_x": [10.0],
                "coord_y": [10.0],
                "abnormality": [1.0],
                "id": [1],
                "iid": [1],
                "idx": [0],
                "width": [5],
                "height": [5],
                "area": [25],
                "caught_by": [1],
                "rect_left": [0],
                "rect_top": [0],
                "rect_right": [5],
                "rect_bottom": [5],
                "gray": [100],
                "gray_diff": [10],
                "layers": [[1, 2]],
            }
        )

        annotation_table = pl.LazyFrame({"dataset_id": [1], "category": [1]})
        predicted_table = pl.LazyFrame({"predicted": [1]})

        await save_arrow_file(dataset_table, dataset_dir / "dataset.arrow")
        await save_arrow_file(annotation_table, dataset_dir / "annotation.arrow")
        await save_arrow_file(predicted_table, dataset_dir / "predicted.arrow")

        from mbmmi.db.query import SearchModel

        search_model = SearchModel(start=0, limit=10)
        result = await dataset_manager.search_defects(
            "d2d", "test_no_job_type", search_model
        )

        assert result.total == 1
        assert len(result.results) == 1
        assert result.results[0].blob == ""
        assert result.results[0].ref1 == ""
        assert result.results[0].ref2 == ""
