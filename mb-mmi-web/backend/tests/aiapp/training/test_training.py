import os
import subprocess
from logging import ERROR, INFO, Logger, getLogger
from typing import Final

import pytest
from aiapp.path import AiAppPath, AiAppTmpPath

# from aiapp.training.run_training import run_training
from aiapp.training.training import (
    copy_result_files,
    make_training_dirs_d2d,
    make_training_dirs_d2d_segmentation,
    make_training_dirs_d2db,
    reset_gpu,
    start,
)

logger: Final[Logger] = getLogger("aiapp")


@pytest.fixture
def set_logger():
    logger.setLevel(INFO)


class TestMakeTrainingDirsD2D:
    @pytest.mark.anyio
    async def test_no_dir(self, tmp_path):
        """make_training_dirs_d2d ディレクトリなし"""
        ai_app_path = AiAppPath(tmp_path / "aiapp")

        await make_training_dirs_d2d(ai_app_path)

        assert os.path.isdir(ai_app_path.model_file_dir()) is True

    @pytest.mark.anyio
    async def test_dir_exists(self, tmp_path):
        """make_training_dirs_d2d ディレクトリあり"""
        ai_app_path = AiAppPath(tmp_path / "aiapp")
        os.makedirs(ai_app_path.model_file_dir())
        os.makedirs(os.path.dirname(ai_app_path.training_log_path()))

        # ディレクトリが存在しても例外が発生しないこと
        await make_training_dirs_d2d(ai_app_path)

        assert os.path.isdir(ai_app_path.model_file_dir()) is True


class TestMakeTrainingDirsD2DSegmentation:
    @pytest.mark.anyio
    async def test_no_dir(self, tmp_path):
        """make_training_dirs_d2d_segmentation ディレクトリなし"""
        ai_app_path = AiAppPath(tmp_path / "aiapp")
        ai_app_tmp_path = AiAppTmpPath(tmp_path / "aiapp" / "tmp")

        await make_training_dirs_d2d_segmentation(ai_app_path, ai_app_tmp_path)

        assert os.path.isdir(ai_app_path.model_file_dir()) is True
        assert os.path.isdir(ai_app_tmp_path.work_dir()) is True
        assert os.path.isdir(ai_app_path.assessment_img_dir()) is True

    @pytest.mark.anyio
    async def test_dir_exists(self, tmp_path):
        """make_training_dirs_d2d_segmentation ディレクトリあり"""
        ai_app_path = AiAppPath(tmp_path / "aiapp")
        ai_app_tmp_path = AiAppTmpPath(tmp_path / "aiapp" / "tmp")
        os.makedirs(ai_app_path.model_file_dir(), exist_ok=True)
        os.makedirs(ai_app_tmp_path.work_dir(), exist_ok=True)
        os.makedirs(ai_app_path.assessment_img_dir(), exist_ok=True)
        os.makedirs(os.path.dirname(ai_app_path.training_log_path()))

        # ディレクトリが存在しても例外が発生しないこと
        await make_training_dirs_d2d_segmentation(ai_app_path, ai_app_tmp_path)

        assert os.path.isdir(ai_app_path.model_file_dir()) is True
        assert os.path.isdir(ai_app_tmp_path.work_dir()) is True
        assert os.path.isdir(ai_app_path.assessment_img_dir()) is True


class TestMakeTrainingDirsD2DB:
    @pytest.mark.anyio
    async def test_no_dir(self, tmp_path):
        """make_training_dirs_d2db ディレクトリなし"""
        ai_app_path = AiAppPath(tmp_path / "aiapp")
        ai_app_tmp_path = AiAppTmpPath(tmp_path / "aiapp" / "tmp")

        await make_training_dirs_d2db(ai_app_path, ai_app_tmp_path)

        assert os.path.isdir(ai_app_path.model_file_dir()) is True
        assert os.path.isdir(ai_app_tmp_path.work_dir()) is True

    @pytest.mark.anyio
    async def test_dir_exists(self, tmp_path):
        """make_training_dirs_d2db ディレクトリあり"""
        ai_app_path = AiAppPath(tmp_path / "aiapp")
        ai_app_tmp_path = AiAppTmpPath(tmp_path / "aiapp" / "tmp")
        os.makedirs(ai_app_path.model_file_dir(), exist_ok=True)
        os.makedirs(ai_app_tmp_path.work_dir(), exist_ok=True)
        os.makedirs(os.path.dirname(ai_app_path.training_log_path()))

        # ディレクトリが存在しても例外が発生しないこと
        await make_training_dirs_d2db(ai_app_path, ai_app_tmp_path)

        assert os.path.isdir(ai_app_path.model_file_dir()) is True
        assert os.path.isdir(ai_app_tmp_path.work_dir()) is True


class TestStart:
    @pytest.mark.anyio
    async def test_start_training(self, monkeypatch):
        """start_training 引数確認"""
        engine_python_path = "aiapp/venv/python3.9"
        script_path = "aiapp/script/path"
        system_parameter_path = "aiapp/system/path"
        training_parameter_path = "aiapp/training/path"

        async def run_training_mock(
            actual_engine_python_path,
            actual_script_path,
            actual_system_parameter_path,
            actual_training_parameter_path,
        ):
            assert actual_engine_python_path == engine_python_path
            assert actual_script_path == script_path
            assert actual_system_parameter_path == system_parameter_path
            assert actual_training_parameter_path == training_parameter_path

        monkeypatch.setattr("aiapp.training.importer.run_training", run_training_mock)

        await start(
            engine_python_path,
            script_path,
            system_parameter_path,
            training_parameter_path,
        )


class TestResetGpu:
    gpu_id = 1

    def test_success(self, monkeypatch, caplog):
        "reset_gpu 成功時"

        def run_process_mock(
            actual_command, start_new_session=False, timeout=0, check=False
        ):
            assert actual_command == [
                "sudo",
                "nvidia-smi",
                "--gpu-reset",
                "-i",
                str(self.gpu_id),
            ]
            assert start_new_session is True
            assert timeout == 10
            assert check is True
            return 0

        monkeypatch.setattr("subprocess.run", run_process_mock)

        reset_gpu(self.gpu_id)
        assert len(caplog.records) == 0

    def test_error(self, monkeypatch, caplog):
        "reset_gpu 失敗時"

        def run_process_mock(
            actual_command, start_new_session=False, timeout=0, check=False
        ):
            raise subprocess.CalledProcessError(1, "CMD")

        monkeypatch.setattr("subprocess.run", run_process_mock)

        reset_gpu(self.gpu_id)
        assert caplog.records[-1].levelno == ERROR
        assert caplog.records[-1].message == f"reset_gpu({self.gpu_id}) error."


class TestCopyResultFiles:
    def shutil_copy_mock(self, actual_src, actual_dst):
        match self.call_count:
            case 0:
                assert actual_src == self.ai_app_tmp_path.progress_flie_path()
                assert actual_dst == self.ai_app_path.progress_flie_path()
            case 1:
                assert actual_src == self.ai_app_tmp_path.metrics_file_path()
                assert actual_dst == self.ai_app_path.metrics_file_path()
        self.call_count += 1

    @pytest.mark.anyio
    async def test_success(self, tmp_path, monkeypatch):
        self.call_count = 0
        self.ai_app_path = AiAppPath(tmp_path / "aiapp")
        self.ai_app_tmp_path = AiAppTmpPath(tmp_path / "tmp" / "aiapp")

        monkeypatch.setattr("shutil.copy", self.shutil_copy_mock)

        await copy_result_files(self.ai_app_tmp_path, self.ai_app_path)

        assert self.call_count == 2
