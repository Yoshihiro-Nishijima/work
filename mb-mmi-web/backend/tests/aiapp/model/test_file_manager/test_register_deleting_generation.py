import os
from pathlib import Path
from unittest.mock import Mock

import pytest
from sqlalchemy.exc import SQLAlchemyError

from aiapp.model import file_manager
from mbmmi.training.training_model import TrainingModelPage, TrainingModelRecord


class TestRegisterDeletingGeneration:
    """register_deleting_generationメソッドのテストクラス"""

    @pytest.mark.anyio
    async def test_register_deleting_generation(
        self,
        tmp_path,
        set_up_training_data_path,
        set_up_model_file_manager,
        monkeypatch,
    ):
        "register_deleting_generation 成功"
        # delete_generationモック
        mock_delete_generation = Mock()
        monkeypatch.setattr(
            file_manager.table, "delete_generation", mock_delete_generation
        )

        # get_generationsモック
        def mock_get_generations(conn, search_model):
            return TrainingModelPage(
                total=1,
                trainings=[
                    TrainingModelRecord(
                        modelName="Model1",
                        generationName="20200102030406",
                        type="D2D",
                        dirPath=str(model_path / "D2D" / "Model1" / "20200102030406"),
                        executionDate=1,
                        lock=0,
                        status=2,
                        jobType="jobType",
                        processTime=3,
                        error="",
                        imageNum=4,
                        recipe="recipe1",
                        resultName="result_name1",
                    )
                ],
            )

        monkeypatch.setattr(file_manager.table, "get_generations", mock_get_generations)

        model_path = tmp_path / "Data" / "Model"
        path_list = [
            model_path / "D2D" / "Model1" / "20200102030405",
            model_path / "D2D" / "Model1" / "20200102030406",
        ]
        [os.makedirs(path, exist_ok=True) for path in path_list]
        delete_path = str(model_path / "D2D" / "Model1" / "20200102030405")
        model_file_manager = set_up_model_file_manager

        await model_file_manager.register_deleting_generation(delete_path)

        # mock_delete_generation の引数(model_name, generation_name)検証
        expected_calls = [("Model1", "20200102030405")]
        actual_calls = [
            (call.args[1], call.args[2])
            for call in mock_delete_generation.call_args_list
        ]
        assert expected_calls == actual_calls

        # ディレクトリは削除しないこと
        assert Path(delete_path).exists()

        # latestシンボリックリンクはそのままであること
        latest_path = model_path / "D2D" / "Model1" / "latest"
        assert Path(latest_path).exists() is True
        assert os.readlink(str(latest_path)) == str(
            model_path / "D2D" / "Model1" / "20200102030406"
        )

    @pytest.mark.anyio
    async def test_register_deleting_generation_update_latest(
        self,
        tmp_path,
        set_up_training_data_path,
        set_up_model_file_manager,
        monkeypatch,
    ):
        "register_deleting_generation 成功(最新レコード削除時はlatestを更新する)"
        # delete_generationモック
        mock_delete_generation = Mock()
        monkeypatch.setattr(
            file_manager.table, "delete_generation", mock_delete_generation
        )

        # get_generationsモック
        def mock_get_generations(conn, search_model):
            return TrainingModelPage(
                total=1,
                trainings=[
                    TrainingModelRecord(
                        modelName="Model1",
                        generationName="20200102030405",
                        type="D2D",
                        dirPath=str(model_path / "D2D" / "Model1" / "20200102030405"),
                        executionDate=1,
                        lock=0,
                        status=2,
                        jobType="jobType",
                        processTime=3,
                        error="",
                        imageNum=4,
                        recipe="recipe1",
                        resultName="result_name1",
                    )
                ],
            )

        monkeypatch.setattr(file_manager.table, "get_generations", mock_get_generations)

        model_path = tmp_path / "Data" / "Model"
        path_list = [
            model_path / "D2D" / "Model1" / "20200102030405",
            model_path / "D2D" / "Model1" / "20200102030406",
        ]
        [os.makedirs(path, exist_ok=True) for path in path_list]
        delete_path = str(model_path / "D2D" / "Model1" / "20200102030406")
        model_file_manager = set_up_model_file_manager

        await model_file_manager.register_deleting_generation(delete_path)

        # mock_delete_generation の引数(model_name, generation_name)検証
        expected_calls = [("Model1", "20200102030406")]
        actual_calls = [
            (call.args[1], call.args[2])
            for call in mock_delete_generation.call_args_list
        ]
        assert expected_calls == actual_calls

        # ディレクトリは削除しないこと
        assert Path(delete_path).exists()

        # latestシンボリックリンクは更新されること
        latest_path = model_path / "D2D" / "Model1" / "latest"
        assert Path(latest_path).exists() is True
        assert os.readlink(str(latest_path)) == str(
            model_path / "D2D" / "Model1" / "20200102030405"
        )

    @pytest.mark.anyio
    async def test_register_deleting_generation_delete_latest(
        self,
        tmp_path,
        set_up_training_data_path,
        set_up_model_file_manager,
        monkeypatch,
    ):
        "register_deleting_generation 成功(全世代を削除時はlatestも削除する)"
        # delete_generationモック
        mock_delete_generation = Mock()
        monkeypatch.setattr(
            file_manager.table, "delete_generation", mock_delete_generation
        )

        # get_generationsモック
        def mock_get_generations(conn, search_model):
            return TrainingModelPage(
                total=0,
                trainings=[],
            )

        monkeypatch.setattr(file_manager.table, "get_generations", mock_get_generations)

        model_path = tmp_path / "Data" / "Model"
        path_list = [
            model_path / "D2D" / "Model1" / "20200102030406",
        ]
        [os.makedirs(path, exist_ok=True) for path in path_list]
        delete_path = str(model_path / "D2D" / "Model1" / "20200102030406")
        model_file_manager = set_up_model_file_manager

        await model_file_manager.register_deleting_generation(delete_path)

        # mock_delete_generation の引数(model_name, generation_name)検証
        expected_calls = [("Model1", "20200102030406")]
        actual_calls = [
            (call.args[1], call.args[2])
            for call in mock_delete_generation.call_args_list
        ]
        assert expected_calls == actual_calls

        # ディレクトリは削除しないこと
        assert Path(delete_path).exists()

        # latestシンボリックリンクは削除されること
        assert Path(model_path / "D2D" / "Model1" / "latest").exists() is False

    @pytest.mark.anyio
    async def test_register_deleting_generation_error(
        self,
        tmp_path,
        set_up_training_data_path,
        set_up_model_file_manager,
        monkeypatch,
    ):
        "register_deleting_generation 失敗"

        # delete_generationでDBエラー例外
        def raise_sqlalchemyerror(conn, model_name, generation_name):
            raise SQLAlchemyError

        monkeypatch.setattr(
            file_manager.table,
            "delete_generation",
            raise_sqlalchemyerror,
        )

        model_path = tmp_path / "Data" / "Model"
        path_list = [
            model_path / "D2D" / "Model1" / "20200102030406",
        ]
        [os.makedirs(path, exist_ok=True) for path in path_list]
        delete_path = str(model_path / "D2D" / "Model1" / "20200102030406")
        model_file_manager = set_up_model_file_manager

        with pytest.raises(SQLAlchemyError):
            await model_file_manager.register_deleting_generation(delete_path)
