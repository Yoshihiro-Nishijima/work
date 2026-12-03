import logging
import os
import re
from logging import INFO, WARN, FileHandler, Logger, getLogger
from pathlib import Path, PurePath
from typing import ClassVar, Final

import pytest
from anyio import CapacityLimiter

from aiapp.cli.__main__ import (
    CommandStatus,
    FlowNo,
    compose_flow_no,
    read_parameter_files,
    set_logger,
    training_cli,
)
from aiapp.parameter.configure import (
    Configure,
)
from aiapp.parameter.engineer import EngineerParameter
from aiapp.path import AiAppPath
from aiapp.preprocessing.common import FovSummary
from mbmmi.env import Settings, init_settings
from mbmmi.result.path import ResultPath
from mbmmi.training.parameter.user import UserParameter
from mbmmi.training.path import WorkDirPath
from mbmmi.util.async_tempdir import TemporaryDirectory


class TestSetLogger:
    @pytest.fixture(autouse=True)
    def set_logger_fixture(self):
        """set_loggerテスト用のロガー初期化/後処理"""
        logger: Final[Logger] = getLogger("aiapp")
        yield logger
        logger.handlers.clear()

    def assert_log_file(self, logger, expect_log_file):
        """ロガー内のログファイル検証"""

        def assert_file_name(handler):
            if isinstance(handler, FileHandler):
                assert handler.baseFilename == expect_log_file

        [assert_file_name(handler) for handler in logger.handlers]

    @pytest.mark.anyio
    async def test_default(self, set_logger_fixture, monkeypatch):
        """ロガー初期化(レベル未指定、ログファイル未指定)"""
        logger = set_logger_fixture
        async with TemporaryDirectory() as d:
            path = Path(d) / "test.log"
            expect_log_file = str(path.absolute())
            monkeypatch.setattr(
                AiAppPath, "default_cli_log_path", lambda: PurePath(path)
            )
            set_logger()
            assert logger.level == INFO
            self.assert_log_file(logger, expect_log_file)

    @pytest.mark.anyio
    async def test_with_level(self, set_logger_fixture, monkeypatch):
        """ロガー初期化(レベル指定、ログファイル未指定)"""
        logger = set_logger_fixture
        async with TemporaryDirectory() as d:
            path = Path(d) / "test.log"
            expect_log_file = str(path.absolute())
            monkeypatch.setattr(
                AiAppPath, "default_cli_log_path", lambda: PurePath(path)
            )
            set_logger(WARN)
            assert logger.level == WARN
            self.assert_log_file(logger, expect_log_file)

    @pytest.mark.anyio
    async def test_with_file(self, set_logger_fixture):
        """ロガー初期化(レベル未指定、ログファイル指定)"""
        logger = set_logger_fixture
        async with TemporaryDirectory() as d:
            path = Path(d) / "test.log"
            expect_log_file = str(path.absolute())
            set_logger(log_file=expect_log_file)
            assert logger.level == INFO
            self.assert_log_file(logger, expect_log_file)


class TestComposeFlowNo:
    @pytest.mark.anyio
    async def test(self):
        """使用処理フロー決定"""
        user_parameter_d2db = UserParameter(
            training_type="D2DB",
            model_name="model",
            result_name="result",
            is_segmentation_training=None,
            is_re_training=None,
        )
        user_parameter_d2d = UserParameter(
            training_type="D2D",
            model_name="model",
            result_name="result",
            is_segmentation_training=False,
            is_re_training=False,
        )
        user_parameter_d2d_segmentation = UserParameter(
            training_type="D2D",
            model_name="model",
            result_name="result",
            is_segmentation_training=True,
            is_re_training=False,
        )
        user_parameter_d2d_re_training = UserParameter(
            training_type="D2D",
            model_name="model",
            result_name="result",
            is_segmentation_training=True,
            is_re_training=True,
        )
        engineer_parameter_1_step = EngineerParameter(
            should_use_2_step=False,
            crtbrt_area=1,
            crtbrt_th=2,
            capacity_limiter=CapacityLimiter(10),
            progress_interval=3,
            metrics_output_interval=4,
        )
        engineer_parameter_2_step = EngineerParameter(
            should_use_2_step=True,
            crtbrt_area=1,
            crtbrt_th=2,
            capacity_limiter=CapacityLimiter(10),
            progress_interval=3,
            metrics_output_interval=4,
        )

        assert (
            compose_flow_no(engineer_parameter_1_step, user_parameter_d2db)
            == FlowNo.D2DB
        )
        assert (
            compose_flow_no(engineer_parameter_2_step, user_parameter_d2db)
            == FlowNo.D2DB_2_STEP
        )
        assert (
            compose_flow_no(engineer_parameter_2_step, user_parameter_d2d) == FlowNo.D2D
        )
        assert (
            compose_flow_no(engineer_parameter_2_step, user_parameter_d2d_segmentation)
            == FlowNo.D2D_SEGMENTATION
        )
        assert (
            compose_flow_no(engineer_parameter_2_step, user_parameter_d2d_re_training)
            == FlowNo.RE_TRAIN_SEGMENTATION
        )


class TestReadParameterFiles:
    config_json = """{
        "General": {
            "GPU": 8
        }
    }"""

    def assert_configure(self, configure: Configure):
        assert configure == Configure(gpu_id=8)

    user_json = """{
        "training_type": "D2D",
        "model_name": "modelName",
        "result_name": "resultName",
        "is_segmentation_training": false,
        "is_re_training": false,
        "training_count_type": "Epoch",
        "segments_training_count_type": "Iteration",
        "training_count": 4,
        "segments_training_count": 25,
        "clip_limit": 2,
        "block_size": 256,
        "sigma_color": 8,
        "sigma_space": 1,
        "ratio": 1.0,
        "number_of_segments": 5,
        "dummy_ratio": 1,
        "brightness": true,
        "blur": false,
        "zoom": false,
        "segmentation": true,
        "iteration": 500,
        "shading_correction": true,
        "shading_level": 3,
        "gauss_filter": true,
        "gauss_filter_level": 3,
        "dyadic": true
    }"""

    def assert_user_parameter(self, user_parameter: UserParameter):
        assert user_parameter == UserParameter(
            training_type="D2D",
            model_name="modelName",
            result_name="resultName",
            is_segmentation_training=False,
            is_re_training=False,
            training_count_type="Epoch",
            segments_training_count_type="Iteration",
            training_count=4,
            segments_training_count=25,
            clip_limit=2,
            block_size=256,
            sigma_color=8,
            sigma_space=1,
            ratio=1.0,
            number_of_segments=5,
            dummy_ratio=1,
            brightness=True,
            blur=False,
            zoom=False,
            segmentation=True,
            iteration=500,
            shading_correction=True,
            shading_level=3,
            gauss_filter=True,
            gauss_filter_level=3,
            dyadic=True,
        )

    image_id_list_json = """{
        "result_name": "resultName",
        "image_id_list": [1, 4, 5]
    }"""

    def assert_fov_list(self, fov_list: list[FovSummary]):
        assert fov_list == [
            {"image_no": 1, "mfov_no": 2, "sfov_no": 3, "area_no": 5, "poly_no": 10},
            {"image_no": 4, "mfov_no": 3, "sfov_no": 3, "area_no": 2, "poly_no": 13},
            {"image_no": 5, "mfov_no": 3, "sfov_no": 4, "area_no": 3, "poly_no": 14},
        ]

    engineer_toml = """
        [D2DB_2_step]
        should_use = true
        crtbrt_area = 10
        crtbrt_th = 20
        [preprocessing]
        num_thread = 2
        mocked = true
        [training]
        progress_interval=30
        metrics_output_interval=40
        mocked = false
    """

    def assert_engineer_parameter(self, param: EngineerParameter):
        assert param.should_use_2_step is True
        assert param.crtbrt_area == 10
        assert param.crtbrt_th == 20
        assert isinstance(param.capacity_limiter, CapacityLimiter) is True
        assert param.capacity_limiter.total_tokens == 2
        assert param.progress_interval == 30
        assert param.metrics_output_interval == 40

    record_json = """{
        "toolData": "tool_name_test"
    }"""

    @pytest.mark.anyio
    async def test_success(self, tmp_path, monkeypatch):
        """read_parameter_files"""
        monkeypatch.setattr(
            "aiapp.path.AiAppPath.configure_path",
            lambda: (tmp_path / "ai_training/system/Configure.json"),
        )

        os.makedirs(tmp_path / "ai_training/system", exist_ok=True)
        Path(AiAppPath.configure_path()).write_text(self.config_json)

        work_dir_path = WorkDirPath(tmp_path)
        Path(work_dir_path.user_parameter_path()).write_text(self.user_json)

        Path(work_dir_path.image_id_list_path()).write_text(self.image_id_list_json)

        monkeypatch.setattr(
            "aiapp.path.AiAppPath.engineer_parameter_path",
            lambda: (tmp_path / "ai_training/engineer_param.toml"),
        )
        Path(AiAppPath.engineer_parameter_path()).write_text(self.engineer_toml)

        result_name = "resultName"
        target_dir = tmp_path / result_name
        os.makedirs(target_dir, exist_ok=True)
        monkeypatch.setattr(
            Settings,
            "result_path",
            lambda self, result_name: ResultPath(target_dir),
        )
        init_settings()
        # DB接続を使用せず、FOV一覧生成処理をモックする
        # 呼び出し元(__main__)でシンボルがインポートされているため、
        # aiapp.cli.__main__.get_fov_summary_list を差し替える
        monkeypatch.setattr(
            "aiapp.cli.__main__.get_fov_summary_list",
            lambda _image_id_list: [
                {
                    "image_no": 1,
                    "mfov_no": 2,
                    "sfov_no": 3,
                    "area_no": 5,
                    "poly_no": 10,
                },
                {
                    "image_no": 4,
                    "mfov_no": 3,
                    "sfov_no": 3,
                    "area_no": 2,
                    "poly_no": 13,
                },
                {
                    "image_no": 5,
                    "mfov_no": 3,
                    "sfov_no": 4,
                    "area_no": 3,
                    "poly_no": 14,
                },
            ],
        )
        record_path = target_dir / "record.json"
        record_path.write_text(self.record_json)

        (
            configure,
            engineer_parameter,
            user_parameter,
            fov_list,
        ) = await read_parameter_files(tmp_path)
        self.assert_configure(configure)
        self.assert_engineer_parameter(engineer_parameter)
        self.assert_user_parameter(user_parameter)
        self.assert_fov_list(fov_list)

    @pytest.mark.anyio
    async def test_configure_file_error(self, tmp_path, monkeypatch, caplog):
        """設定ファイルエラー"""

        monkeypatch.setattr(
            "aiapp.path.AiAppPath.configure_path",
            lambda: (tmp_path / "ai_training/system/Configure.json"),
        )

        with pytest.raises(FileNotFoundError):
            await read_parameter_files(tmp_path)
        assert re.search("Configure file read error\\.", caplog.records[-1].message)
        assert caplog.records[-1].levelno == logging.ERROR

    @pytest.mark.anyio
    async def test_engineer_parameter_file_error(self, tmp_path, monkeypatch, caplog):
        """エンジニアパラメータファイルエラー"""
        monkeypatch.setattr(
            "aiapp.path.AiAppPath.configure_path",
            lambda: (tmp_path / "ai_training/system/Configure.json"),
        )

        os.makedirs(tmp_path / "ai_training/system", exist_ok=True)
        Path(AiAppPath.configure_path()).write_text(self.config_json)

        monkeypatch.setattr(
            "aiapp.path.AiAppPath.engineer_parameter_path",
            lambda: (tmp_path / "ai_training/system/engineer_param.toml"),
        )

        with pytest.raises(FileNotFoundError):
            await read_parameter_files(tmp_path)
        assert re.search(
            "Engineer parameter file read error\\.", caplog.records[-1].message
        )
        assert caplog.records[-1].levelno == logging.ERROR

    @pytest.mark.anyio
    async def test_user_parameter_file_error(self, tmp_path, monkeypatch, caplog):
        """ユーザパラメータファイルエラー"""
        monkeypatch.setattr(
            "aiapp.path.AiAppPath.configure_path",
            lambda: (tmp_path / "ai_training/system/Configure.json"),
        )
        os.makedirs(tmp_path / "ai_training/system", exist_ok=True)
        Path(AiAppPath.configure_path()).write_text(self.config_json)

        monkeypatch.setattr(
            "aiapp.path.AiAppPath.engineer_parameter_path",
            lambda: (tmp_path / "ai_training/system/engineer_param.toml"),
        )
        Path(AiAppPath.engineer_parameter_path()).write_text(self.engineer_toml)

        with pytest.raises(FileNotFoundError):
            await read_parameter_files(tmp_path)
        assert re.search(
            "User parameter file read error\\.", caplog.records[-1].message
        )
        assert caplog.records[-1].levelno == logging.ERROR

    @pytest.mark.anyio
    async def test_image_id_list_error(self, tmp_path, monkeypatch, caplog):
        """画像IDリストエラー"""
        monkeypatch.setattr(
            "aiapp.path.AiAppPath.configure_path",
            lambda: (tmp_path / "ai_training/system/Configure.json"),
        )
        os.makedirs(tmp_path / "ai_training/system", exist_ok=True)
        Path(AiAppPath.configure_path()).write_text(self.config_json)

        monkeypatch.setattr(
            "aiapp.path.AiAppPath.engineer_parameter_path",
            lambda: (tmp_path / "ai_training/system/engineer_param.toml"),
        )
        Path(AiAppPath.engineer_parameter_path()).write_text(self.engineer_toml)

        work_dir_path = WorkDirPath(tmp_path)
        Path(work_dir_path.user_parameter_path()).write_text(self.user_json)

        with pytest.raises(FileNotFoundError):
            await read_parameter_files(tmp_path)
        assert re.search(
            "Image Id List file read error\\.",
            caplog.records[-1].message,
        )
        assert caplog.records[-1].levelno == logging.ERROR

    @pytest.mark.anyio
    async def test_db_error(self, tmp_path, monkeypatch, caplog):
        """images.dbエラー"""
        monkeypatch.setattr(
            "aiapp.path.AiAppPath.configure_path",
            lambda: (tmp_path / "ai_training/system/Configure.json"),
        )
        os.makedirs(tmp_path / "ai_training/system", exist_ok=True)
        Path(AiAppPath.configure_path()).write_text(self.config_json)

        monkeypatch.setattr(
            "aiapp.path.AiAppPath.engineer_parameter_path",
            lambda: (tmp_path / "ai_training/system/engineer_param.toml"),
        )
        Path(AiAppPath.engineer_parameter_path()).write_text(self.engineer_toml)

        work_dir_path = WorkDirPath(tmp_path)
        Path(work_dir_path.user_parameter_path()).write_text(self.user_json)

        with pytest.raises(FileNotFoundError):
            await read_parameter_files(tmp_path)
        assert re.search(
            "Image Id List file read error\\.",
            caplog.records[-1].message,
        )
        assert caplog.records[-1].levelno == logging.ERROR


class TestTrainingCli:
    gpu_id = 1
    work_dir = "/ai/app"
    user_parameter = UserParameter(
        training_type="D2D",
        model_name="model_name",
        result_name="yyyymmdd_hhmmss_test_tool",
        is_segmentation_training=True,
        is_re_training=False,
        training_count_type="Epoch",
        segments_training_count_type="Iteration",
        training_count=1,
        segments_training_count=2,
        clip_limit=3,
        block_size=4,
        sigma_color=5,
        sigma_space=6,
        ratio=7.1,
        number_of_segments=8,
        dummy_ratio=9,
        brightness=True,
        blur=False,
        zoom=True,
        segmentation=True,
        iteration=10,
        shading_correction=False,
        shading_level=11,
        gauss_filter=True,
        gauss_filter_level=12,
        dyadic=False,
    )

    async def get_engineer_parameter(self):
        return EngineerParameter(
            should_use_2_step=False,
            crtbrt_area=1,
            crtbrt_th=2,
            capacity_limiter=CapacityLimiter(3),
            progress_interval=4,
            metrics_output_interval=5,
        )

    def assert_engineer_parameter(self, param: EngineerParameter):
        assert param.should_use_2_step is False
        assert param.crtbrt_area == 1
        assert param.crtbrt_th == 2
        assert isinstance(param.capacity_limiter, CapacityLimiter) is True
        assert param.capacity_limiter.total_tokens == 3
        assert param.progress_interval == 4
        assert param.metrics_output_interval == 5

    fov_list: ClassVar[list[FovSummary]] = [
        FovSummary(
            image_no=2,
            mfov_no=2,
            sfov_no=4,
            area_no=6,
            poly_no=11,
        ),
        FovSummary(
            image_no=4,
            mfov_no=3,
            sfov_no=3,
            area_no=2,
            poly_no=13,
        ),
    ]

    @pytest.fixture
    async def read_parameter_files_mock(self, monkeypatch):
        async def _read_parameter_files_mock(_):
            engineer_parameter = await self.get_engineer_parameter()
            return (
                Configure(gpu_id=2),
                engineer_parameter,
                self.user_parameter,
                self.fov_list,
            )

        monkeypatch.setattr(
            "aiapp.cli.__main__.read_parameter_files", _read_parameter_files_mock
        )

    called = False

    async def train_mock(
        self, gpu_id, ai_app_path, engineer_parameter, user_parameter, fov_list
    ):
        assert gpu_id == self.gpu_id
        assert ai_app_path.__fspath__() == self.work_dir
        self.assert_engineer_parameter(engineer_parameter)
        assert user_parameter == self.user_parameter
        assert fov_list == self.fov_list
        self.called = True
        return CommandStatus.SUCCESS

    @pytest.mark.anyio
    async def test_read_parameter_files_error(self, tmp_path, monkeypatch, caplog):
        """read_parameter_files エラー"""

        async def _read_parameter_files_mock(_):
            raise FileNotFoundError

        monkeypatch.setattr(
            "aiapp.cli.__main__.read_parameter_files", _read_parameter_files_mock
        )

        result = await training_cli(tmp_path, self.gpu_id)
        assert result == CommandStatus.READ_ERROR

    @pytest.mark.anyio
    async def test_gpu_id_error(
        self, tmp_path, monkeypatch, caplog, read_parameter_files_mock
    ):
        """不正なGPU ID"""

        result = await training_cli(tmp_path, -1)

        assert result == CommandStatus.OTHER_ERROR
        assert len(caplog.records) == 1
        assert re.search("Invalid GPU_NO\\.", caplog.records[-1].message)
        assert caplog.records[-1].levelno == logging.ERROR

    @pytest.mark.anyio
    async def test_train_d2db(self, monkeypatch, read_parameter_files_mock):
        """train_d2db"""

        def compose_flow_no_mock(_, __):
            return FlowNo.D2DB

        monkeypatch.setattr("aiapp.cli.__main__.compose_flow_no", compose_flow_no_mock)

        self.called = False

        monkeypatch.setattr("aiapp.cli.train_d2db.train_d2db", self.train_mock)
        result = await training_cli(self.work_dir, self.gpu_id)
        assert result == CommandStatus.SUCCESS
        assert self.called is True

    @pytest.mark.anyio
    async def test_train_d2db_2_step(self, monkeypatch, read_parameter_files_mock):
        """train_d2db_2_step"""

        def compose_flow_no_mock(_, __):
            return FlowNo.D2DB_2_STEP

        monkeypatch.setattr("aiapp.cli.__main__.compose_flow_no", compose_flow_no_mock)

        self.called = False

        monkeypatch.setattr(
            "aiapp.cli.train_d2db_2_step.train_d2db_2_step", self.train_mock
        )
        result = await training_cli(self.work_dir, self.gpu_id)
        assert result == CommandStatus.SUCCESS
        assert self.called is True

    @pytest.mark.anyio
    async def test_train_d2d(self, monkeypatch, read_parameter_files_mock):
        """train_d2d"""

        def compose_flow_no_mock(_, __):
            return FlowNo.D2D

        monkeypatch.setattr("aiapp.cli.__main__.compose_flow_no", compose_flow_no_mock)

        self.called = False

        monkeypatch.setattr("aiapp.cli.train_d2d.train_d2d", self.train_mock)
        result = await training_cli(self.work_dir, self.gpu_id)
        assert result == CommandStatus.SUCCESS
        assert self.called is True

    @pytest.mark.anyio
    async def test_train_d2d_segmentation(self, monkeypatch, read_parameter_files_mock):
        """train_d2d_segmentation"""

        def compose_flow_no_mock(_, __):
            return FlowNo.D2D_SEGMENTATION

        monkeypatch.setattr("aiapp.cli.__main__.compose_flow_no", compose_flow_no_mock)

        self.called = False

        monkeypatch.setattr(
            "aiapp.cli.train_d2d_segmentation.train_d2d_segmentation",
            self.train_mock,
        )
        result = await training_cli(self.work_dir, self.gpu_id)
        assert result == CommandStatus.SUCCESS
        assert self.called is True

    @pytest.mark.anyio
    async def test_re_train_segmentation(self, monkeypatch, read_parameter_files_mock):
        """re_train_segmentation"""

        def compose_flow_no_mock(_, __):
            return FlowNo.RE_TRAIN_SEGMENTATION

        monkeypatch.setattr("aiapp.cli.__main__.compose_flow_no", compose_flow_no_mock)

        self.called = False

        monkeypatch.setattr(
            "aiapp.cli.re_train_segmentation.re_train_segmentation",
            self.train_mock,
        )
        result = await training_cli(self.work_dir, self.gpu_id)
        assert result == CommandStatus.SUCCESS
        assert self.called is True

    @pytest.mark.anyio
    async def test_invalid_flow_no(self, monkeypatch, read_parameter_files_mock):
        def compose_flow_no_mock(_, __):
            return FlowNo.NO_FLOW

        monkeypatch.setattr("aiapp.cli.__main__.compose_flow_no", compose_flow_no_mock)

        self.called = False

        result = await training_cli(self.work_dir, self.gpu_id)
        assert result == CommandStatus.OTHER_ERROR
