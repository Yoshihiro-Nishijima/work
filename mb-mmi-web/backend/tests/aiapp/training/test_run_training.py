import pytest
from aiapp.cli.state import CliState
from aiapp.training.error import TrainingEngineError
from aiapp.training.run_training import run_training


class ProcessMock:
    called = False

    def __init__(self, status=0):
        self.status = status

    async def wait(self):
        ProcessMock.called = True
        return self.status


class TestRunTraining:
    engine_python_path = "aiapp/venv/python3.9"
    script_path = "aiapp/script/path"
    system_parameter_path = "aiapp/system/path"
    training_parameter_path = "aiapp/training/path"

    @pytest.mark.anyio
    async def test_run_training(self, monkeypatch):
        "run_training 正常時"

        async def open_process_mock(actual_command, start_new_session):
            assert actual_command == [
                f"{self.engine_python_path}",
                f"{self.script_path}",
                f"{self.system_parameter_path}",
                f"{self.training_parameter_path}",
            ]
            assert start_new_session is True
            return ProcessMock()

        monkeypatch.setattr("anyio.open_process", open_process_mock)

        await run_training(
            self.engine_python_path,
            self.script_path,
            self.system_parameter_path,
            self.training_parameter_path,
        )
        assert isinstance(CliState.ai_process, ProcessMock) is True
        assert ProcessMock.called is True

    @pytest.mark.anyio
    async def test_run_training_error(self, monkeypatch):
        "run_training 学習Engineプロセス異常終了"

        async def open_process_mock(actual_command, start_new_session):
            return ProcessMock(1)

        monkeypatch.setattr("anyio.open_process", open_process_mock)

        with pytest.raises(TrainingEngineError):
            await run_training(
                self.engine_python_path,
                self.script_path,
                self.system_parameter_path,
                self.training_parameter_path,
            )
        assert isinstance(CliState.ai_process, ProcessMock) is True
        assert ProcessMock.called is True
