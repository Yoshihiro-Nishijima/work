import os
import re
import signal
from logging import ERROR, INFO
from typing import ClassVar

import pytest
from aiapp.cli.command_status import CommandStatus
from aiapp.cli.signal_handler import (
    is_process_alive,
    logger,
    remove_tmp_dir,
    reset_signal_handlers,
    set_signal_handlers,
    signal_handler,
    terminate_ai_process,
)
from aiapp.cli.state import CliState


@pytest.fixture
def set_logger():
    logger.setLevel(INFO)


class TestSetSignalHandlers:
    called_signum: ClassVar[list[int]] = []

    def signal_mock(self, signum, handler):
        TestSetSignalHandlers.called_signum.append(signum)
        assert handler == signal_handler

    @pytest.fixture
    def set_mock(self, monkeypatch):
        TestSetSignalHandlers.called_signum = []
        monkeypatch.setattr("signal.signal", self.signal_mock)

    def test(self, monkeypatch, set_mock):
        """set_signal_handler 引数確認"""
        set_signal_handlers()
        assert sorted(TestSetSignalHandlers.called_signum) == [
            signal.SIGINT,
            signal.SIGTERM,
        ]


class TestResetSignalHandlers:
    called_signum: ClassVar[list[int]] = []

    def signal_mock(self, signum, handler):
        TestSetSignalHandlers.called_signum.append(signum)
        assert handler == signal.SIG_DFL

    @pytest.fixture
    def set_mock(self, monkeypatch):
        TestSetSignalHandlers.called_signum = []
        monkeypatch.setattr("signal.signal", self.signal_mock)

    def test(self, monkeypatch, set_mock):
        """reset_signal_handler 引数確認"""
        reset_signal_handlers()
        assert sorted(TestSetSignalHandlers.called_signum) == [
            signal.SIGINT,
            signal.SIGTERM,
        ]


class TestIsProcessAlive:
    pid = 12
    is_alive = True

    def kill_mock(self, pid, signum):
        assert pid == TestIsProcessAlive.pid
        assert signum == 0
        if not TestIsProcessAlive.is_alive:
            raise OSError

    @pytest.fixture
    def set_mock(self, monkeypatch):
        monkeypatch.setattr("os.kill", self.kill_mock)

    def test_alive(self, monkeypatch, set_mock):
        """is_process_alive プロセスあり"""
        TestIsProcessAlive.is_alive = True
        assert is_process_alive(TestIsProcessAlive.pid) is True

    def test_not_alive(self, monkeypatch, set_mock):
        """is_process_alive プロセスなし"""
        TestIsProcessAlive.is_alive = False
        assert is_process_alive(TestIsProcessAlive.pid) is False


class ProcessMock:
    terminate_called = False
    kill_called = False
    returncode = None

    def __init__(self, pid):
        self.pid = pid

    @classmethod
    def reset(cls):
        ProcessMock.terminate_called = False
        ProcessMock.kill_called = False
        ProcessMock.returncode = None

    def terminate(self):
        ProcessMock.terminate_called = True

    def kill(self):
        ProcessMock.kill_called = True


class TestTerminateAiProcess:
    is_alive = False
    pid = 13

    def is_process_alive_mock(self, pid):
        assert pid == TestTerminateAiProcess.pid
        return TestTerminateAiProcess.is_alive

    @pytest.fixture
    def set_mock(self, monkeypatch):
        ProcessMock.reset()
        monkeypatch.setattr(
            "aiapp.cli.signal_handler.is_process_alive", self.is_process_alive_mock
        )

    def test_terminate(self, monkeypatch, set_mock):
        """terminate_ai_process SIGTERMで終了した"""
        TestTerminateAiProcess.is_alive = False
        terminate_ai_process(ProcessMock(TestTerminateAiProcess.pid))
        assert ProcessMock.terminate_called is True
        assert ProcessMock.kill_called is False

    def test_kill(self, monkeypatch, set_mock):
        """terminate_ai_process SIGTERMで終了しなかった"""
        TestTerminateAiProcess.is_alive = True
        terminate_ai_process(ProcessMock(TestTerminateAiProcess.pid))
        assert ProcessMock.terminate_called is True
        assert ProcessMock.kill_called is True


class TestRemoveTmpDir:
    def test_success(self, tmp_path):
        """remove_tmp_dir 成功"""
        tmp_dir = tmp_path / "aiapp" / "work"
        os.makedirs(tmp_dir, exist_ok=True)
        with open(tmp_dir / "test.txt", "w") as f:
            f.write("test text")

        remove_tmp_dir(tmp_dir)

        assert os.path.exists(tmp_dir) is False

    def test_file_not_found(self, tmp_path, caplog):
        """remove_tmp_dir ディレクトリが存在しない場合（正常ケース）"""
        tmp_dir = tmp_path / "aiapp" / "work"

        remove_tmp_dir(tmp_dir)

        # FileNotFoundErrorは正常ケースなので、エラーログは出力されない
        assert len(caplog.records) == 0

    def test_os_error(self, tmp_path, caplog, monkeypatch):
        """remove_tmp_dir OSError発生時（エラーケース）"""
        tmp_dir = tmp_path / "aiapp" / "work"

        def rmtree_mock(path):
            raise PermissionError("Permission denied")

        monkeypatch.setattr("shutil.rmtree", rmtree_mock)

        remove_tmp_dir(tmp_dir)

        assert len(caplog.records) > 0
        assert re.search(
            f"rmtree\\({tmp_dir}\\) error\\.",
            caplog.records[-1].message,
        )
        assert caplog.records[-1].levelno == ERROR


class TestSignalHander:
    terminate_ai_process_called = False
    reset_gpu_called = False
    remove_tmp_dir_called = False
    reset_signal_handlers_called = False
    exit_called = False

    def terminate_ai_process_mock(self, process):
        assert process == CliState.ai_process
        TestSignalHander.terminate_ai_process_called = True

    def reset_gpu_mock(self, gpu_id):
        assert gpu_id == CliState.gpu_id
        TestSignalHander.reset_gpu_called = True

    def remove_tmp_dir_mock(self, tmp_dir):
        assert tmp_dir == "/tmp/dir"
        TestSignalHander.remove_tmp_dir_called = True

    def reset_signal_handlers_mock(self):
        TestSignalHander.reset_signal_handlers_called = True

    def exit_mock(self, status):
        assert status == CommandStatus.INTERRUPTION_BY_USER
        TestSignalHander.exit_called = True

    @pytest.fixture
    def set_mock(self, monkeypatch):
        TestSignalHander.terminate_ai_process_called = False
        TestSignalHander.reset_gpu_called = False
        TestSignalHander.remove_tmp_dir_called = False
        TestSignalHander.reset_signal_handlers_called = False
        TestSignalHander.exit_called = False

        ProcessMock.reset()

        CliState.ai_process = ProcessMock(14)
        CliState.gpu_id = 3
        CliState.tmp_dir = "/tmp/dir"

        monkeypatch.setattr(
            "aiapp.cli.signal_handler.terminate_ai_process",
            self.terminate_ai_process_mock,
        )
        monkeypatch.setattr("aiapp.training.training.reset_gpu", self.reset_gpu_mock)
        monkeypatch.setattr(
            "aiapp.cli.signal_handler.remove_tmp_dir", self.remove_tmp_dir_mock
        )
        monkeypatch.setattr(
            "aiapp.cli.signal_handler.reset_signal_handlers",
            self.reset_signal_handlers_mock,
        )
        monkeypatch.setattr("os._exit", self.exit_mock)

    def test_success(self, monkeypatch, set_mock):
        """signal_handler 学習AI 動作中"""
        signal_handler(signal.SIGINT, "")
        assert TestSignalHander.terminate_ai_process_called is True
        assert TestSignalHander.reset_gpu_called is True
        assert TestSignalHander.remove_tmp_dir_called is True
        assert TestSignalHander.reset_signal_handlers_called is True
        assert TestSignalHander.exit_called is True

    def test_no_process(self, monkeypatch, set_mock):
        """signal_handler 学習AI 動作前"""
        CliState.ai_process = None
        signal_handler(signal.SIGINT, "")
        assert TestSignalHander.terminate_ai_process_called is False
        assert TestSignalHander.reset_gpu_called is False
        assert TestSignalHander.remove_tmp_dir_called is True
        assert TestSignalHander.reset_signal_handlers_called is True
        assert TestSignalHander.exit_called is True

    def test_process_completed(self, monkeypatch, set_mock):
        """signal_handler 学習AI 動作後"""
        CliState.ai_process.returncode = 0
        signal_handler(signal.SIGINT, "")
        assert TestSignalHander.terminate_ai_process_called is False
        assert TestSignalHander.reset_gpu_called is False
        assert TestSignalHander.remove_tmp_dir_called is True
        assert TestSignalHander.reset_signal_handlers_called is True
        assert TestSignalHander.exit_called is True

    def test_no_tmp_dir(self, monkeypatch, set_mock):
        """signal_handler 学習AI作業ディレクトリ作成前"""
        CliState.ai_process = None
        CliState.tmp_dir = ""
        signal_handler(signal.SIGINT, "")
        assert TestSignalHander.terminate_ai_process_called is False
        assert TestSignalHander.reset_gpu_called is False
        assert TestSignalHander.remove_tmp_dir_called is False
        assert TestSignalHander.reset_signal_handlers_called is True
        assert TestSignalHander.exit_called is True
