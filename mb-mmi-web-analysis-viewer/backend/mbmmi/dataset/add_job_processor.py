import logging
import shutil
from collections.abc import Callable

import anyio
from sqlalchemy import select
from sqlalchemy.engine import Engine

from mbmmi.dataset.create_job import (
    DatasetCreateJob,
    DatasetJobErrorCode,
    DatasetJobStatus,
    JobRegistry,
    JobStage,
    SourceNotFoundError,
)
from mbmmi.dataset.data_extractor import DataExtractor
from mbmmi.dataset.dataset_model import (
    AddDatasetSourceDataset,
    AddDatasetSourceResult,
    ArrowTableTuple,
)
from mbmmi.dataset.path import DatasetPath
from mbmmi.dataset.record import DatasetRecord
from mbmmi.dataset.record_merger import RecordMerger, SchemaIncompatibilityError
from mbmmi.dataset.source_file_copier import SourceFileCopier
from mbmmi.dataset.table import Dataset, DatasetType, upsert_dataset_from_record
from mbmmi.db import create_engine_readonly, create_engine_readwrite
from mbmmi.delete_queue.queue_manager import DeleteQueueService
from mbmmi.env import Settings, get_settings
from mbmmi.result import Result
from mbmmi.tool_data.table import TOOLData
from mbmmi.util.job_utils import calculate_stage_progress
from mbmmi.util.queue_manager import JobStatus
from mbmmi.util.utils import get_epoch_seconds

logger = logging.getLogger(__name__)


class AddJobProcessor:
    """
    ADDジョブプロセッサ

    VALIDATION → IMPORT のステージを順次実行
    """

    # 各ステージの進捗率の重み
    VALIDATION_WEIGHT = 10
    IMPORT_WEIGHT = 80
    DB_REGISTRATION_WEIGHT = 10
    IMPORT_EXTRACT_WEIGHT = 40

    def __init__(
        self,
        job: DatasetCreateJob,
        registry: JobRegistry,
        delete_queue_factory: Callable[[], DeleteQueueService] | None = None,
        data_engine_factory: Callable[[], Engine] | None = None,
        dataset_engine_factory: Callable[[], Engine] | None = None,
        settings_factory: Callable[[], Settings] | None = None,
    ):
        """
        初期化

        Args:
            job: 処理対象のジョブ
            registry: ジョブレジストリ
            delete_queue_factory: DeleteQueueServiceを生成するファクトリ関数
            data_engine_factory: DB Engineを生成するファクトリ関数
            dataset_engine_factory: Dataset DB Engineを生成するファクトリ関数
            settings_factory: Settingsを生成するファクトリ関数
        """
        self.job = job
        self.registry = registry
        # Validation時に取得したResult/TOOLData情報のキャッシュ Key:name
        self._result_cache: dict[str, Result] = {}
        self._tool_cache: dict[str, TOOLData] = {}

        self.settings_factory = settings_factory or get_settings

        self.delete_queue_factory = (
            delete_queue_factory or self._default_delete_queue_factory
        )
        self.data_engine_factory = data_engine_factory or (
            lambda: self._default_data_engine_factory(self.settings_factory)
        )

        self.dataset_path = DatasetPath(
            self.settings_factory().dataset_dir, job.dataset_type, job.dataset_name
        )

        self.dataset_engine_factory = dataset_engine_factory or (
            lambda: self._default_dataset_engine_factory(self.settings_factory)
        )

        # 依存クラスの初期化
        self.source_file_copier = SourceFileCopier(self.dataset_path)
        self.data_extractor = DataExtractor()
        self.record_merger = RecordMerger(lambda: self.dataset_path)

    @staticmethod
    def _default_delete_queue_factory() -> DeleteQueueService:
        """デフォルトのDeleteQueueServiceファクトリ"""
        return DeleteQueueService()

    @staticmethod
    def _default_data_engine_factory(
        settings_factory: Callable[[], Settings],
    ) -> Engine:
        """デフォルトのDBエンジンファクトリ"""
        settings = settings_factory()
        return create_engine_readonly(settings.data_db)

    @staticmethod
    def _default_dataset_engine_factory(
        settings_factory: Callable[[], Settings],
    ) -> Engine:
        """デフォルトのDataset DBエンジンファクトリ"""
        settings = settings_factory()
        engine = create_engine_readwrite(settings.dataset_db)
        # DB初期化: `Datasets` テーブルが存在しない場合は作成
        Dataset.__table__.create(bind=engine, checkfirst=True)
        return engine

    async def execute(self) -> None:
        """
        ADDジョブを実行

        VALIDATION → IMPORT → DB_REGISTRATION の順で実行し、
        IMPORT ステージ終了までキャンセルフラグを監視する

        Raises:
            SourceNotFoundError: ソース検証失敗時
            OSError: ファイルシステムエラー発生時
            Exception: その他の予期しないエラー発生時
        """
        try:
            # VALIDATION ステージ
            await self._run_validation()

            if self.job.is_cancelled:
                await self._handle_cancel()
                return

            # IMPORT ステージ
            await self._run_import()

            if self.job.is_cancelled:
                await self._handle_cancel()
                return

            # DB_REGISTRATION ステージ
            await self._run_db_registration()

            # 完了
            await self.registry.update_status(
                self.job.job_id,
                DatasetJobStatus.COMPLETED,
            )
            await self.registry.update_progress(
                self.job.job_id,
                JobStage.DB_REGISTRATION,
                100,
            )

        except SourceNotFoundError as e:
            logger.exception("Source not found during job execution")
            await self._handle_error(
                error_code=e.error_code,
                source_type=e.source_type,
                metadata=e.metadata,
            )
        except ExceptionGroup as eg:
            # TaskGroup内で発生した例外を処理
            source_not_found_error = None
            for exc in eg.exceptions:
                if isinstance(exc, SourceNotFoundError):
                    source_not_found_error = exc
                    break
            if source_not_found_error:
                logger.exception("Source not found during job execution (in TaskGroup)")
                await self._handle_error(
                    error_code=source_not_found_error.error_code,
                    source_type=source_not_found_error.source_type,
                    metadata=source_not_found_error.metadata,
                )
            else:
                logger.exception(
                    "Unexpected error during job execution (ExceptionGroup)"
                )
                await self._handle_error(DatasetJobErrorCode.OTHER)
        except SchemaIncompatibilityError as e:
            logger.error("Schema incompatibility during job execution", exc_info=False)
            await self._handle_error(
                DatasetJobErrorCode.SCHEMA_INCOMPATIBLE,
                metadata={"message": str(e)},
            )
        except Exception:
            logger.exception("Unexpected error during job execution")
            await self._handle_error(DatasetJobErrorCode.OTHER)

    async def _run_validation(self) -> None:
        """
        VALIDATIONステージを実行

        ソースの存在チェックのみを行いデータ自体の型や値の検証は行わない

        Raises:
            SourceNotFoundError: ソースが削除キューに存在、DBに存在しない、
                                 またはArrowファイルが見つからない場合
        """
        await self.registry.update_progress(
            self.job.job_id,
            JobStage.VALIDATION,
            0,
        )

        delete_queue = self.delete_queue_factory()
        engine = self.data_engine_factory()

        try:
            total_sources = len(self.job.sources)
            with engine.connect() as conn:
                for idx, source in enumerate(self.job.sources):
                    if self.job.is_cancelled:
                        return
                    # Result ソースの場合
                    if source.source_type == "Result":
                        # 削除キューのジョブ取得
                        job = await delete_queue.get_job(source.result_name)
                        # 削除ジョブ進行中
                        if job is not None and job.status is JobStatus.RUNNING:
                            raise SourceNotFoundError(
                                "Result",
                                DatasetJobErrorCode.SOURCE_NOT_FOUND,
                                {
                                    "result_name": source.result_name,
                                    "recipe_name": source.recipe_name,
                                    "execution_date": source.execution_date,
                                },
                            )
                        # 削除キューに存在
                        if job is not None:
                            raise SourceNotFoundError(
                                "Result",
                                DatasetJobErrorCode.SOURCE_IN_DELETION_QUEUE,
                                {
                                    "result_name": source.result_name,
                                    "recipe_name": source.recipe_name,
                                    "execution_date": source.execution_date,
                                },
                            )
                        # DBからResult情報を取得
                        result_row = (
                            conn.execute(
                                select(Result).where(Result.name == source.result_name)
                            )
                            .mappings()
                            .first()
                        )
                        if result_row is None:
                            logger.error(
                                f"Result not found: {source.result_name} in DB"
                            )
                            raise SourceNotFoundError(
                                "Result",
                                DatasetJobErrorCode.SOURCE_NOT_FOUND,
                                {
                                    "result_name": source.result_name,
                                    "recipe_name": source.recipe_name,
                                    "execution_date": source.execution_date,
                                },
                            )

                        # DBからTOOLData情報を取得
                        tool_row = (
                            conn.execute(
                                select(TOOLData).where(
                                    TOOLData.name == result_row["toolData"]
                                )
                            )
                            .mappings()
                            .first()
                        )
                        if tool_row is None:
                            logger.error(
                                f"TOOLData not found: {result_row['toolData']} in DB"
                            )
                            raise SourceNotFoundError(
                                "Result",
                                DatasetJobErrorCode.SOURCE_NOT_FOUND,
                                {
                                    "result_name": source.result_name,
                                    "recipe_name": source.recipe_name,
                                    "execution_date": source.execution_date,
                                },
                            )
                        # 後続処理で使用するためキャッシュに保存
                        self._result_cache[source.result_name] = result_row
                        self._tool_cache[result_row["toolData"]] = tool_row

                    # Dataset ソースの場合
                    elif source.source_type == "Dataset":
                        dataset_path = DatasetPath(
                            self.settings_factory().dataset_dir,
                            source.dataset_type,
                            source.dataset_name,
                        )
                        arrow_file = dataset_path.dataset_arrow()

                        if not arrow_file.exists():
                            raise SourceNotFoundError(
                                "Dataset",
                                DatasetJobErrorCode.SOURCE_NOT_FOUND,
                                {
                                    "dataset_type": source.dataset_type,
                                    "dataset_name": source.dataset_name,
                                },
                            )

                    progress = calculate_stage_progress(
                        idx + 1, total_sources, self.VALIDATION_WEIGHT
                    )
                    await self.registry.update_progress(
                        self.job.job_id,
                        JobStage.VALIDATION,
                        progress,
                    )
        finally:
            engine.dispose()

    async def _run_import(self) -> None:
        """
        IMPORTステージを実行

        各ソースに対してEXTRACT→MERGEを実行し、
        重複除去しながらArrowファイルを生成し、ファイルをコピーする

        Raises:
            OSError: Arrowファイルの読み書き失敗時
            Exception: データ抽出やマージ処理の失敗時
        """
        await self.registry.update_progress(
            self.job.job_id,
            JobStage.IMPORT,
            self.VALIDATION_WEIGHT,
        )

        # ディレクトリが存在しない場合は作成
        self.dataset_path.dataset_dir().mkdir(parents=True, exist_ok=True)

        # 作業途中マーカーファイルを作成
        working_marker = anyio.Path(self.dataset_path.dataset_working_marker())
        await working_marker.touch()

        total_sources = len(self.job.sources)
        if total_sources == 0:
            return

        extracted_sources: list[
            tuple[AddDatasetSourceResult | AddDatasetSourceDataset, ArrowTableTuple]
        ] = []

        for idx, source in enumerate(self.job.sources):
            if self.job.is_cancelled:
                return

            # EXTRACT - ソースからデータを抽出
            if source.source_type == "Result":
                tables = await self.data_extractor.extract_from_result(
                    source, self._result_cache, self._tool_cache
                )
            elif source.source_type == "Dataset":
                tables = await self.data_extractor.extract_from_dataset(
                    source,
                    DatasetPath(
                        self.settings_factory().dataset_dir,
                        source.dataset_type,
                        source.dataset_name,
                    ),
                )
            else:
                continue

            extracted_sources.append((source, tables))

            # 進捗更新 (抽出フェーズ)
            progress = calculate_stage_progress(
                idx + 1,
                total_sources,
                self.IMPORT_EXTRACT_WEIGHT,
                self.VALIDATION_WEIGHT,
            )
            await self.registry.update_progress(
                self.job.job_id,
                JobStage.IMPORT,
                progress,
            )

        if self.job.is_cancelled:
            return

        merged_results = await self.record_merger.merge_records_batch(extracted_sources)

        for source, dataset_table in merged_results:
            if self.job.is_cancelled:
                return
            await self.source_file_copier.copy_source_files(
                source, dataset_table, self.settings_factory()
            )

        await self.registry.update_progress(
            self.job.job_id,
            JobStage.IMPORT,
            self.VALIDATION_WEIGHT + self.IMPORT_WEIGHT,
        )

    async def _run_db_registration(self) -> None:
        """
        DB_REGISTRATIONステージを実行

        Dataset レコードの作成と、関連ファイルの確定を行う

        Raises:
            Exception: DB登録処理中に発生した例外
        """
        await self.registry.update_progress(
            self.job.job_id,
            JobStage.DB_REGISTRATION,
            self.VALIDATION_WEIGHT + self.IMPORT_WEIGHT,
        )

        # Datasetテーブルに新規レコードを追加
        dataset_engine = self.dataset_engine_factory()
        current_time = get_epoch_seconds()

        # record.json を作成
        dataset_record = DatasetRecord(
            dataset_name=self.job.dataset_name,
            dataset_type=DatasetType(self.job.dataset_type),
            created_date=current_time,
            last_modified_date=current_time,
        )

        try:
            await dataset_record.write_tmp(self.settings_factory())

            # DBにレコードを追加
            with dataset_engine.begin() as conn:
                upsert_dataset_from_record(conn, dataset_record)
                # arrow.tmpファイルを正式なファイルにリネーム
                await self._finalize_arrow_files()
                # record.json.tmpを正式なファイルにリネーム
                await dataset_record.finalize_tmp(self.settings_factory())
                # 作業途中マーカーファイルを削除
                working_marker = anyio.Path(self.dataset_path.dataset_working_marker())
                await working_marker.unlink(missing_ok=True)

            # DB登録完了時の進捗更新
            await self.registry.update_progress(
                self.job.job_id,
                JobStage.DB_REGISTRATION,
                100,
            )
        except Exception:
            # ロールバック時は一時ファイルを削除
            await dataset_record.cleanup_tmp(self.settings_factory())
            raise
        finally:
            dataset_engine.dispose()

    async def _finalize_arrow_files(self) -> None:
        """
        一時Arrowファイルを正式なファイルにリネーム

        dataset.arrow.tmp → dataset.arrow
        annotation.arrow.tmp → annotation.arrow
        predicted.arrow.tmp → predicted.arrow

        Raises:
            OSError: ファイルのリネーム失敗時
        """
        dataset_path = self.dataset_path

        dataset_arrow_tmp = anyio.Path(dataset_path.dataset_arrow_tmp())
        dataset_arrow = anyio.Path(dataset_path.dataset_arrow())
        annotation_arrow_tmp = anyio.Path(dataset_path.annotation_arrow_tmp())
        annotation_arrow = anyio.Path(dataset_path.annotation_arrow())
        predicted_arrow_tmp = anyio.Path(dataset_path.predicted_arrow_tmp())
        predicted_arrow = anyio.Path(dataset_path.predicted_arrow())

        # ファイル操作を非同期で実行
        try:
            await dataset_arrow_tmp.rename(dataset_arrow)
        except FileNotFoundError:
            pass

        try:
            await annotation_arrow_tmp.rename(annotation_arrow)
        except FileNotFoundError:
            pass

        try:
            await predicted_arrow_tmp.rename(predicted_arrow)
        except FileNotFoundError:
            pass

    async def _handle_cancel(self) -> None:
        """
        キャンセル処理

        ステージに応じて部分的に作成されたファイルを削除

        Raises:
            Exception: ロールバック処理の失敗時
        """
        await self.registry.update_status(
            self.job.job_id,
            DatasetJobStatus.CANCELED,
        )

        # ロールバック: ステージに応じたクリーンアップ
        await self._rollback()

    async def _handle_error(
        self,
        error_code: DatasetJobErrorCode,
        source_type: str | None = None,
        metadata: dict | None = None,
    ) -> None:
        """
        エラー処理

        Args:
            error_code: エラーコード
            source_type: ソースタイプ
            metadata: エラーメタデータ

        Raises:
            Exception: ロールバック処理の失敗時
        """
        await self.registry.update_status(
            self.job.job_id,
            DatasetJobStatus.FAILED,
            error_code=error_code,
            source_type=source_type,
            metadata=metadata,
        )

        # ロールバック: ステージに応じたクリーンアップ
        await self._rollback()

    async def _rollback(self) -> None:
        """
        ロールバック処理

        作成されたディレクトリ、DBレコードを削除する。
        DB登録成功後にキャンセルされた場合も、データ整合性のため削除を実行する。
        各削除処理は独立して試行され、一方が失敗しても他方は実行される。
        """
        # DBレコード削除
        dataset_engine = self.dataset_engine_factory()
        try:
            dataset_type = DatasetType(self.job.dataset_type)
            with dataset_engine.begin() as conn:
                conn.execute(
                    Dataset.__table__.delete().where(
                        (Dataset.__table__.c.datasetName == self.job.dataset_name)
                        & (Dataset.__table__.c.datasetType == dataset_type)
                    )
                )
        except Exception:
            # DB削除失敗はログに記録するが、ディレクトリ削除は継続
            logger.exception(
                "Failed to delete DB record during rollback: dataset_name=%s, dataset_type=%s",
                self.job.dataset_name,
                self.job.dataset_type,
            )
        finally:
            dataset_engine.dispose()

        # Datasetディレクトリを削除
        try:
            dir_path = anyio.Path(self.dataset_path.dataset_dir())
            await anyio.to_thread.run_sync(lambda: shutil.rmtree(str(dir_path)))
        except FileNotFoundError:
            # ディレクトリが存在しない場合は無視
            pass
        except OSError:
            # ロールバック中のエラーはログに記録するが処理は継続
            logger.exception(
                "Failed to remove directory during rollback: %s",
                dir_path,
            )
