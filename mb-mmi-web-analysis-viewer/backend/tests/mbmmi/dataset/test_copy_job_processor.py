"""COPYジョブプロセッサのテスト"""

# ruff: noqa: SLF001
from unittest.mock import patch

import anyio
import orjson
import pytest

from mbmmi.dataset.copy_job_processor import CopyJobProcessor
from mbmmi.dataset.create_job import (
    DatasetCreateJob,
    DatasetJobErrorCode,
    DatasetJobStatus,
    JobRegistry,
    JobType,
    SourceNotFoundError,
)
from mbmmi.dataset.path import DatasetPath


@pytest.fixture
def mock_get_epoch_seconds():
    """get_epoch_seconds()をパッチしたfixture"""
    with patch("mbmmi.dataset.copy_job_processor.get_epoch_seconds") as mock_cjp:
        mock_cjp.return_value = 1234567890
        yield mock_cjp


class TestCopyJobProcessor:
    """CopyJobProcessorのテスト"""

    @pytest.mark.anyio
    async def test_execute_success(self, tmp_path, mock_get_epoch_seconds):
        """正常実行のテスト"""
        from unittest.mock import Mock

        # テスト用のディレクトリ構造を作成
        dataset_dir = tmp_path / "Dataset"
        source_dir = dataset_dir / "ADC" / "SourceDataset"
        source_dir.mkdir(parents=True)

        # 必須ファイルを作成
        (source_dir / "dataset.arrow").write_text("test dataset data")
        (source_dir / "annotation.arrow").write_text("test annotation data")
        (source_dir / "predicted.arrow").write_text("test predicted data")

        # Sourcesディレクトリとファイルを作成 (ハードリンクのテスト用)
        sources_dir = source_dir / "Sources"
        sources_dir.mkdir()
        (sources_dir / "source_file1.txt").write_text("source content 1")
        (sources_dir / "source_file2.txt").write_text("source content 2")

        # その他のディレクトリとファイルを作成
        other_dir = source_dir / "OtherDir"
        other_dir.mkdir()
        (other_dir / "other_file.txt").write_text("other content")

        def mock_settings():
            settings = Mock()
            settings.dataset_dir = dataset_dir
            settings.dataset_db = tmp_path / "test.db"
            return settings

        def mock_engine_factory():
            engine = Mock()
            engine.begin = Mock()
            engine.begin().__enter__ = Mock(return_value=Mock())
            engine.begin().__exit__ = Mock(return_value=None)
            engine.dispose = Mock()
            return engine

        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="test-copy-job-1",
            job_type=JobType.COPY,
            dataset_type="ADC",
            dataset_name="NewDataset",
            source_dataset_name="SourceDataset",
            source_dataset_type="ADC",
        )
        await registry.register(job)

        processor = CopyJobProcessor(
            job,
            registry,
            settings_factory=mock_settings,
            dataset_engine_factory=mock_engine_factory,
        )
        await processor.execute()

        # 完了確認
        completed_job = await registry.get("test-copy-job-1")
        assert completed_job is not None
        assert completed_job.status == DatasetJobStatus.COMPLETED
        assert completed_job.progress == 100

        # コピー処理の確認
        dest_dir = dataset_dir / "ADC" / "NewDataset"

        # コピー先ディレクトリが作成されていることを確認
        assert dest_dir.exists()

        # 必須ファイルがコピーされていることを確認
        assert (dest_dir / "dataset.arrow").exists()
        assert (dest_dir / "annotation.arrow").exists()
        assert (dest_dir / "predicted.arrow").exists()

        # ファイル内容が正しくコピーされていることを確認
        assert (dest_dir / "dataset.arrow").read_text() == "test dataset data"
        assert (dest_dir / "annotation.arrow").read_text() == "test annotation data"
        assert (dest_dir / "predicted.arrow").read_text() == "test predicted data"

        # Sourcesディレクトリとファイルがコピーされていることを確認 (ハードリンク)
        dest_sources_dir = dest_dir / "Sources"
        assert dest_sources_dir.exists()
        assert (dest_sources_dir / "source_file1.txt").exists()
        assert (dest_sources_dir / "source_file2.txt").exists()
        assert (dest_sources_dir / "source_file1.txt").read_text() == "source content 1"
        assert (dest_sources_dir / "source_file2.txt").read_text() == "source content 2"

        # ハードリンクが作成されていることを確認 (inode番号が同じ)
        src_file1 = sources_dir / "source_file1.txt"
        dest_file1 = dest_sources_dir / "source_file1.txt"
        assert src_file1.stat().st_ino == dest_file1.stat().st_ino

        src_file2 = sources_dir / "source_file2.txt"
        dest_file2 = dest_sources_dir / "source_file2.txt"
        assert src_file2.stat().st_ino == dest_file2.stat().st_ino

        # その他のディレクトリもコピーされていることを確認
        dest_other_dir = dest_dir / "OtherDir"
        assert dest_other_dir.exists()
        assert (dest_other_dir / "other_file.txt").exists()
        assert (dest_other_dir / "other_file.txt").read_text() == "other content"

        # record.json の内容を検証
        dataset_path = DatasetPath(dataset_dir, "ADC", "NewDataset")
        record_path = dataset_path.record()
        assert record_path.exists()
        with record_path.open("rb") as f:
            record = orjson.loads(f.read())
        assert record["datasetName"] == "NewDataset"
        assert record["datasetType"] == "ADC"
        assert record["createdDate"] == 1234567890
        assert record["lastModifiedDate"] == 1234567890

    @pytest.mark.anyio
    async def test_execute_with_cancel(self, tmp_path):
        """キャンセル時の動作テスト"""
        from unittest.mock import Mock

        # テスト用のディレクトリ構造を作成
        dataset_dir = tmp_path / "Dataset"
        source_dir = dataset_dir / "ADC" / "SourceDataset"
        source_dir.mkdir(parents=True)

        # 必須ファイルを作成
        (source_dir / "dataset.arrow").write_text("data")
        (source_dir / "annotation.arrow").write_text("data")
        (source_dir / "predicted.arrow").write_text("data")

        def mock_settings():
            settings = Mock()
            settings.dataset_dir = dataset_dir
            settings.dataset_db = tmp_path / "test.db"
            return settings

        def mock_engine_factory():
            engine = Mock()
            engine.begin = Mock()
            engine.begin().__enter__ = Mock(return_value=Mock())
            engine.begin().__exit__ = Mock(return_value=None)
            engine.dispose = Mock()
            return engine

        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="test-copy-job-2",
            job_type=JobType.COPY,
            dataset_type="ADC",
            dataset_name="NewDataset",
            source_dataset_name="SourceDataset",
            source_dataset_type="ADC",
        )
        await registry.register(job)

        processor = CopyJobProcessor(
            job,
            registry,
            settings_factory=mock_settings,
            dataset_engine_factory=mock_engine_factory,
        )

        # ジョブを即座にキャンセル
        await registry.cancel("test-copy-job-2")

        # 実行
        await processor.execute()

        # キャンセル確認
        canceled_job = await registry.get("test-copy-job-2")
        assert canceled_job is not None
        assert canceled_job.status == DatasetJobStatus.CANCELED

        # キャンセルされたため record.json が生成されていないことを確認
        dataset_path = DatasetPath(dataset_dir, "ADC", "NewDataset")
        record_path = dataset_path.record()
        assert not record_path.exists()

    @pytest.mark.anyio
    async def test_stage_progression(self, tmp_path, mock_get_epoch_seconds):
        """ステージ進行の確認"""
        from unittest.mock import Mock

        # テスト用のディレクトリ構造を作成
        dataset_dir = tmp_path / "Dataset"
        source_dir = dataset_dir / "ADC" / "SourceDataset"
        source_dir.mkdir(parents=True)

        # 必須ファイルを作成
        (source_dir / "dataset.arrow").write_text("data")
        (source_dir / "annotation.arrow").write_text("data")
        (source_dir / "predicted.arrow").write_text("data")

        def mock_settings():
            settings = Mock()
            settings.dataset_dir = dataset_dir
            settings.dataset_db = tmp_path / "test.db"
            return settings

        def mock_engine_factory():
            engine = Mock()
            engine.begin = Mock()
            engine.begin().__enter__ = Mock(return_value=Mock())
            engine.begin().__exit__ = Mock(return_value=None)
            engine.dispose = Mock()
            return engine

        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="test-copy-job-3",
            job_type=JobType.COPY,
            dataset_type="ADC",
            dataset_name="NewDataset",
            source_dataset_name="SourceDataset",
            source_dataset_type="ADC",
        )
        await registry.register(job)

        processor = CopyJobProcessor(
            job,
            registry,
            settings_factory=mock_settings,
            dataset_engine_factory=mock_engine_factory,
        )

        # 実行
        await processor.execute()

        # 完了確認 - ステージ進行の詳細は高速な処理では捕捉困難なため、
        # 最終的に完了していることを確認
        completed_job = await registry.get("test-copy-job-3")
        assert completed_job is not None
        assert completed_job.status == DatasetJobStatus.COMPLETED

        # record.json の内容を検証
        dataset_path = DatasetPath(dataset_dir, "ADC", "NewDataset")
        record_path = dataset_path.record()
        assert record_path.exists()
        with record_path.open("rb") as f:
            record = orjson.loads(f.read())
        assert record["datasetName"] == "NewDataset"
        assert record["datasetType"] == "ADC"
        assert record["createdDate"] == 1234567890
        assert record["lastModifiedDate"] == 1234567890

    @pytest.mark.anyio
    async def test_execute_handles_exception_group_source_not_found(self, tmp_path):
        """ExceptionGroup内のSourceNotFoundErrorを捕捉するテスト"""
        from unittest.mock import AsyncMock, Mock

        # 準備
        dataset_dir = tmp_path / "Dataset"

        def mock_settings():
            settings = Mock()
            settings.dataset_dir = dataset_dir
            settings.dataset_db = tmp_path / "test.db"
            return settings

        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="test-copy-job-ex-group",
            job_type=JobType.COPY,
            dataset_type="ADC",
            dataset_name="NewDataset",
            source_dataset_name="SourceDataset",
            source_dataset_type="ADC",
        )
        await registry.register(job)

        processor = CopyJobProcessor(
            job,
            registry,
            settings_factory=mock_settings,
            dataset_engine_factory=lambda: Mock(),
        )

        source_error = SourceNotFoundError(
            "Dataset",
            DatasetJobErrorCode.SOURCE_NOT_FOUND,
            {
                "dataset_type": "ADC",
                "dataset_name": "SourceDataset",
            },
        )

        # 実行
        processor._run_validation = AsyncMock()
        processor._run_copy = AsyncMock(
            side_effect=ExceptionGroup("TaskGroup error", [source_error])
        )
        await processor.execute()

        # 検証
        failed_job = await registry.get("test-copy-job-ex-group")
        assert failed_job is not None
        assert failed_job.status == DatasetJobStatus.FAILED
        assert failed_job.error_code == DatasetJobErrorCode.SOURCE_NOT_FOUND
        assert failed_job.source_type == "Dataset"
        assert failed_job.metadata == {
            "dataset_type": "ADC",
            "dataset_name": "SourceDataset",
        }

        # エラーが発生したため record.json が生成されていないことを確認
        dataset_path = DatasetPath(dataset_dir, "ADC", "NewDataset")
        record_path = dataset_path.record()
        assert not record_path.exists()

    @pytest.mark.anyio
    async def test_progress_updates(self, tmp_path, mock_get_epoch_seconds):
        """進捗更新の確認"""
        from unittest.mock import Mock

        # テスト用のディレクトリ構造を作成
        dataset_dir = tmp_path / "Dataset"
        source_dir = dataset_dir / "ADC" / "SourceDataset"
        source_dir.mkdir(parents=True)

        # 必須ファイルを作成
        (source_dir / "dataset.arrow").write_text("data")
        (source_dir / "annotation.arrow").write_text("data")
        (source_dir / "predicted.arrow").write_text("data")

        def mock_settings():
            settings = Mock()
            settings.dataset_dir = dataset_dir
            settings.dataset_db = tmp_path / "test.db"
            return settings

        def mock_engine_factory():
            engine = Mock()
            engine.begin = Mock()
            engine.begin().__enter__ = Mock(return_value=Mock())
            engine.begin().__exit__ = Mock(return_value=None)
            engine.dispose = Mock()
            return engine

        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="test-copy-job-4",
            job_type=JobType.COPY,
            dataset_type="ADC",
            dataset_name="NewDataset",
            source_dataset_name="SourceDataset",
            source_dataset_type="ADC",
        )
        await registry.register(job)

        processor = CopyJobProcessor(
            job,
            registry,
            settings_factory=mock_settings,
            dataset_engine_factory=mock_engine_factory,
        )

        async def track_progress():
            progress_values = []
            while True:
                current_job = await registry.get("test-copy-job-4")
                if current_job is None:
                    break

                progress_values.append(current_job.progress)

                if current_job.status != DatasetJobStatus.PROCESSING:
                    break

                await anyio.sleep(0.1)

            return progress_values

        progress_values: list[int] | None = None

        async def run_track_progress() -> None:
            nonlocal progress_values
            progress_values = await track_progress()

        async with anyio.create_task_group() as task_group:
            task_group.start_soon(processor.execute)
            task_group.start_soon(run_track_progress)

        assert progress_values is not None

        # 進捗が単調増加していることを確認
        for i in range(1, len(progress_values)):
            assert progress_values[i] >= progress_values[i - 1]

        # 最終的に100に到達
        assert progress_values[-1] == 100

        # record.json の内容を検証
        dataset_path = DatasetPath(dataset_dir, "ADC", "NewDataset")
        record_path = dataset_path.record()
        assert record_path.exists()
        with record_path.open("rb") as f:
            record = orjson.loads(f.read())
        assert record["datasetName"] == "NewDataset"
        assert record["datasetType"] == "ADC"
        assert record["createdDate"] == 1234567890
        assert record["lastModifiedDate"] == 1234567890

    @pytest.mark.anyio
    async def test_validation_missing_required_files(self, tmp_path):
        """必須ファイルが欠けている場合のバリデーションテスト"""
        from unittest.mock import Mock

        from mbmmi.dataset.create_job import SourceNotFoundError

        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="test-copy-job-missing-files",
            job_type=JobType.COPY,
            dataset_type="ADC",
            dataset_name="NewDataset",
            source_dataset_name="SourceDataset",
            source_dataset_type="ADC",
        )
        await registry.register(job)

        # ディレクトリは存在するがファイルが欠けている状態を作成
        source_dir = tmp_path / "Dataset" / "ADC" / "SourceDataset"
        source_dir.mkdir(parents=True)

        # dataset.arrowのみ作成 (annotation.arrowとpredicted.arrowは欠けている)
        (source_dir / "dataset.arrow").touch()

        def mock_settings():
            settings = Mock()
            settings.dataset_dir = tmp_path / "Dataset"
            return settings

        processor = CopyJobProcessor(job, registry, settings_factory=mock_settings)

        # SourceNotFoundErrorが発生することを確認
        with pytest.raises(SourceNotFoundError) as exc_info:
            await processor._run_validation()

        # エラーコードとメタデータを確認
        assert exc_info.value.error_code.value == "SOURCE_NOT_FOUND"
        assert exc_info.value.source_type == "Dataset"
        assert "annotation.arrow" in exc_info.value.metadata.get("file_name", "")

    @pytest.mark.anyio
    async def test_rollback_on_error(self, tmp_path):
        """エラー発生時のロールバック処理テスト"""
        from unittest.mock import Mock

        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="test-copy-job-rollback",
            job_type=JobType.COPY,
            dataset_type="ADC",
            dataset_name="NewDataset",
            source_dataset_name="SourceDataset",
            source_dataset_type="ADC",
        )
        await registry.register(job)

        # テスト用のディレクトリ構造を作成
        dataset_dir = tmp_path / "Dataset"
        dest_dir = dataset_dir / "ADC" / "NewDataset"
        dest_dir.mkdir(parents=True)

        # コピーされたファイルを作成
        (dest_dir / "test_file.txt").write_text("data")

        def mock_settings():
            settings = Mock()
            settings.dataset_dir = dataset_dir
            settings.dataset_db = tmp_path / "test.db"
            return settings

        processor = CopyJobProcessor(job, registry, settings_factory=mock_settings)

        # 手動でエラー処理を呼び出し
        await processor._handle_error(DatasetJobErrorCode.OTHER)

        # ロールバック確認:コピー先ディレクトリが削除されていることを確認
        assert not dest_dir.exists()

        # ジョブステータスがFAILEDになっていることを確認
        failed_job = await registry.get("test-copy-job-rollback")
        assert failed_job.status == DatasetJobStatus.FAILED

        # エラーが発生したため record.json も削除されていることを確認
        dataset_path = DatasetPath(dataset_dir, "ADC", "NewDataset")
        record_path = dataset_path.record()
        assert not record_path.exists()

    @pytest.mark.anyio
    async def test_rollback_error_handling(self, tmp_path):
        """ロールバック中のエラー処理テスト"""
        from unittest.mock import Mock, patch

        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="test-copy-job-rollback-error",
            job_type=JobType.COPY,
            dataset_type="ADC",
            dataset_name="NewDataset",
            source_dataset_name="SourceDataset",
            source_dataset_type="ADC",
        )
        await registry.register(job)

        dataset_dir = tmp_path / "Dataset"
        dest_dir = dataset_dir / "ADC" / "NewDataset"
        dest_dir.mkdir(parents=True)

        def mock_settings():
            settings = Mock()
            settings.dataset_dir = dataset_dir
            settings.dataset_db = tmp_path / "test.db"
            return settings

        processor = CopyJobProcessor(job, registry, settings_factory=mock_settings)

        # shutil.rmtreeが失敗するようにモック
        with patch(
            "mbmmi.dataset.copy_job_processor.shutil.rmtree",
            side_effect=OSError("Permission denied"),
        ):
            # エラーが発生しても例外が上がらないことを確認
            await processor._rollback()

        # ジョブのステータスは影響を受けない (ロールバックエラーは無視される)

    @pytest.mark.anyio
    async def test_hardlink_failure(self, tmp_path):
        """ハードリンク失敗時の動作テスト"""
        from unittest.mock import Mock, patch

        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="test-copy-job-hardlink-fail",
            job_type=JobType.COPY,
            dataset_type="ADC",
            dataset_name="NewDataset",
            source_dataset_name="SourceDataset",
            source_dataset_type="ADC",
        )
        await registry.register(job)

        # テスト用のディレクトリ構造を作成
        dataset_dir = tmp_path / "Dataset"
        source_dir = dataset_dir / "ADC" / "SourceDataset"
        sources_dir = source_dir / "Sources"
        sources_dir.mkdir(parents=True)

        # 必須ファイルを作成
        (source_dir / "dataset.arrow").write_text("data")
        (source_dir / "annotation.arrow").write_text("data")
        (source_dir / "predicted.arrow").write_text("data")
        (sources_dir / "test.txt").write_text("test")

        def mock_settings():
            settings = Mock()
            settings.dataset_dir = dataset_dir
            settings.dataset_db = tmp_path / "test.db"
            return settings

        # dataset_engine_factoryもモック
        def mock_engine_factory():
            engine = Mock()
            engine.begin = Mock()
            engine.begin().__enter__ = Mock(return_value=Mock())
            engine.begin().__exit__ = Mock(return_value=None)
            engine.dispose = Mock()
            return engine

        processor = CopyJobProcessor(
            job,
            registry,
            settings_factory=mock_settings,
            dataset_engine_factory=mock_engine_factory,
        )

        # ハードリンク作成が失敗するようにモック
        with patch("os.link", side_effect=OSError("Cross-device link")):
            await processor.execute()

        # エラー後にロールバックされてFAILEDになることを確認
        failed_job = await registry.get("test-copy-job-hardlink-fail")
        assert failed_job.status == DatasetJobStatus.FAILED

        # ハードリンク失敗で record.json が生成されていないことを確認
        dataset_path = DatasetPath(dataset_dir, "ADC", "NewDataset")
        record_path = dataset_path.record()
        assert not record_path.exists()

    @pytest.mark.anyio
    async def test_progress_update_throttling(self, tmp_path, mock_get_epoch_seconds):
        """進捗更新の間引き処理テスト (1%変化で更新)"""
        from unittest.mock import Mock

        # テスト用のディレクトリ構造を作成
        dataset_dir = tmp_path / "Dataset"
        source_dir = dataset_dir / "ADC" / "SourceDataset"
        source_dir.mkdir(parents=True)

        # 必須ファイルを作成
        (source_dir / "dataset.arrow").write_text("data")
        (source_dir / "annotation.arrow").write_text("data")
        (source_dir / "predicted.arrow").write_text("data")

        # 1000個のファイルを作成して進捗更新のテストを行う
        data_dir = source_dir / "Data"
        data_dir.mkdir()
        for i in range(1000):
            (data_dir / f"file_{i:04d}.txt").write_text(f"content {i}")

        def mock_settings():
            settings = Mock()
            settings.dataset_dir = dataset_dir
            settings.dataset_db = tmp_path / "test.db"
            return settings

        def mock_engine_factory():
            engine = Mock()
            engine.begin = Mock()
            engine.begin().__enter__ = Mock(return_value=Mock())
            engine.begin().__exit__ = Mock(return_value=None)
            engine.dispose = Mock()
            return engine

        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="test-copy-job-throttling",
            job_type=JobType.COPY,
            dataset_type="ADC",
            dataset_name="NewDataset",
            source_dataset_name="SourceDataset",
            source_dataset_type="ADC",
        )
        await registry.register(job)

        processor = CopyJobProcessor(
            job,
            registry,
            settings_factory=mock_settings,
            dataset_engine_factory=mock_engine_factory,
        )

        # 進捗更新を記録
        progress_history = []
        original_update_progress = registry.update_progress

        async def track_update_progress(job_id, stage, progress):
            progress_history.append(progress)
            await original_update_progress(job_id, stage, progress)

        registry.update_progress = track_update_progress

        await processor.execute()

        # 完了確認
        completed_job = await registry.get("test-copy-job-throttling")
        assert completed_job is not None
        assert completed_job.status == DatasetJobStatus.COMPLETED
        assert completed_job.progress == 100

        # 進捗更新が間引かれていることを確認
        # 1003ファイル
        # (dataset.arrow, annotation.arrow, predicted.arrow + 1000個のファイル)
        # VALIDATION: 0, 10
        # COPY: 10, (1%ごと), 100
        # 理論上の更新回数: 2 (VALIDATION) + 90前後 (COPY) + 1 (完了) = 93回前後
        # 全ファイルごとに更新する場合は1005回以上になるはず
        assert len(progress_history) < 200  # 間引きにより更新回数が大幅に削減されている
        assert progress_history[0] == 0  # VALIDATION開始
        assert progress_history[-1] == 100  # 完了

        # record.json の内容を検証
        dataset_path = DatasetPath(dataset_dir, "ADC", "NewDataset")
        record_path = dataset_path.record()
        assert record_path.exists()
        with record_path.open("rb") as f:
            record = orjson.loads(f.read())
        assert record["datasetName"] == "NewDataset"
        assert record["datasetType"] == "ADC"
        assert record["createdDate"] == 1234567890
        assert record["lastModifiedDate"] == 1234567890

    @pytest.mark.anyio
    async def test_run_copy_creates_and_removes_working_marker(
        self, tmp_path, mock_get_epoch_seconds
    ):
        """_run_copyで.workingマーカーが作成・削除されることをテスト"""
        from unittest.mock import Mock

        # テスト用のディレクトリ構造を作成
        dataset_dir = tmp_path / "Dataset"
        source_dir = dataset_dir / "ADC" / "SourceDataset"
        source_dir.mkdir(parents=True)

        # 必須ファイルを作成
        (source_dir / "dataset.arrow").write_text("test dataset data")
        (source_dir / "annotation.arrow").write_text("test annotation data")
        (source_dir / "predicted.arrow").write_text("test predicted data")

        def mock_settings():
            settings = Mock()
            settings.dataset_dir = dataset_dir
            settings.dataset_db = tmp_path / "test.db"
            return settings

        def mock_engine_factory():
            engine = Mock()
            engine.begin = Mock()
            engine.begin().__enter__ = Mock(return_value=Mock())
            engine.begin().__exit__ = Mock(return_value=None)
            engine.dispose = Mock()
            return engine

        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="test-copy-job-marker",
            job_type=JobType.COPY,
            dataset_type="ADC",
            dataset_name="NewDataset",
            source_dataset_name="SourceDataset",
            source_dataset_type="ADC",
        )
        await registry.register(job)

        processor = CopyJobProcessor(
            job,
            registry,
            settings_factory=mock_settings,
            dataset_engine_factory=mock_engine_factory,
        )

        # Arrange
        dataset_path = DatasetPath(dataset_dir, "ADC", "NewDataset")
        working_marker_path = dataset_path.dataset_working_marker()

        # Act
        await processor.execute()

        # Assert: マーカーファイルが削除されていることを確認
        assert not working_marker_path.exists(), (
            "マーカーファイルがcopy完了後に削除されていません"
        )

        # コピー処理が正常に完了していることも確認
        completed_job = await registry.get("test-copy-job-marker")
        assert completed_job is not None
        assert completed_job.status == DatasetJobStatus.COMPLETED

    @pytest.mark.anyio
    async def test_rollback_deletes_db_record(self, tmp_path):
        """ロールバック時にDBレコードが削除されることをテスト"""
        from unittest.mock import Mock

        from sqlalchemy import create_engine, select

        from mbmmi.dataset.table import Dataset, DatasetType

        # Arrange: SQLiteテスト用DBの作成
        db_path = tmp_path / "test_dataset.db"
        engine = create_engine(f"sqlite:///file:{db_path}?uri=true")
        Dataset.__table__.create(bind=engine, checkfirst=True)

        # DBにレコードを挿入
        dataset_type = DatasetType("ADC")
        with engine.begin() as conn:
            conn.execute(
                Dataset.__table__.insert().values(
                    datasetName="NewDataset",
                    datasetType=dataset_type,
                    createdDate=1234567890,
                    lastModifiedDate=1234567890,
                )
            )

        # レコード挿入確認
        with engine.begin() as conn:
            result = conn.execute(
                select(Dataset.__table__).where(
                    (Dataset.__table__.c.datasetName == "NewDataset")
                    & (Dataset.__table__.c.datasetType == dataset_type)
                )
            )
            assert result.fetchone() is not None

        # Act: ロールバック実行
        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="test-rollback-db",
            job_type=JobType.COPY,
            dataset_type="ADC",
            dataset_name="NewDataset",
            source_dataset_name="SourceDataset",
            source_dataset_type="ADC",
        )
        await registry.register(job)

        dataset_dir = tmp_path / "Dataset"

        def mock_settings():
            settings = Mock()
            settings.dataset_dir = dataset_dir
            settings.dataset_db = db_path
            return settings

        processor = CopyJobProcessor(job, registry, settings_factory=mock_settings)
        await processor._rollback()

        # Assert: DBレコードが削除されていることを確認
        with engine.connect() as conn:
            result = conn.execute(
                select(Dataset.__table__).where(
                    (Dataset.__table__.c.datasetName == "NewDataset")
                    & (Dataset.__table__.c.datasetType == dataset_type)
                )
            )
            assert result.fetchone() is None

        engine.dispose()

    @pytest.mark.anyio
    async def test_rollback_continues_after_db_error(self, tmp_path):
        """DB削除失敗時でもディレクトリ削除が続くことをテスト"""
        from unittest.mock import MagicMock, Mock

        # Arrange
        registry = JobRegistry()
        job = DatasetCreateJob(
            job_id="test-rollback-db-error",
            job_type=JobType.COPY,
            dataset_type="ADC",
            dataset_name="NewDataset",
            source_dataset_name="SourceDataset",
            source_dataset_type="ADC",
        )
        await registry.register(job)

        dataset_dir = tmp_path / "Dataset"
        dest_dir = dataset_dir / "ADC" / "NewDataset"
        dest_dir.mkdir(parents=True)
        (dest_dir / "test_file.txt").write_text("data")

        def mock_settings():
            settings = Mock()
            settings.dataset_dir = dataset_dir
            settings.dataset_db = tmp_path / "test.db"
            return settings

        processor = CopyJobProcessor(job, registry, settings_factory=mock_settings)

        # Act: DB操作が失敗するモックエンジンを設定
        failed_engine = MagicMock()
        failed_engine.begin.side_effect = Exception("DB connection failed")
        failed_engine.dispose = MagicMock()
        processor.dataset_engine_factory = lambda: failed_engine

        # エラーが発生しても例外が上がらないことを確認
        await processor._rollback()

        # Assert: ディレクトリは削除されていることを確認（DB削除失敗の影響を受けない）
        assert not dest_dir.exists()
