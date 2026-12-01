import os
from pathlib import Path
from unittest.mock import Mock

import pytest
from sqlalchemy.exc import SQLAlchemyError

from aiapp.model import file_manager


class TestRegisterDeletingModel:
    """register_deleting_modelメソッドのテストクラス"""

    @pytest.mark.anyio
    async def test_register_deleting_model(
        self,
        tmp_path,
        set_up_training_data_path,
        set_up_model_file_manager,
        monkeypatch,
    ):
        "register_deleting_model 成功"
        # delete_modelモック
        mock_delete_model = Mock()
        monkeypatch.setattr(file_manager.table, "delete_model", mock_delete_model)

        model_path = tmp_path / "Data" / "Model"
        path_list = [
            model_path / "D2D" / "Model1" / "20200102030405",
            model_path / "D2D" / "Model1" / "20200102030406",
            model_path / "D2D" / "Model2" / "20200102030407",
        ]
        [os.makedirs(path, exist_ok=True) for path in path_list]
        delete_path = str(model_path / "D2D" / "Model1")
        model_file_manager = set_up_model_file_manager
        await model_file_manager.register_deleting_model(delete_path)

        # delete_model の引数(model_name)検証
        expected_calls = ["Model1"]
        actual_calls = [call.args[1] for call in mock_delete_model.call_args_list]
        assert expected_calls == actual_calls

        # ディレクトリは削除しないこと
        assert Path(delete_path).exists()

        # latestシンボリックリンクは削除される
        latest_path = model_path / "D2D" / "Model1" / "latest"
        assert Path(latest_path).exists() is False

    @pytest.mark.anyio
    async def test_register_deleting_model_error(
        self,
        tmp_path,
        set_up_training_data_path,
        set_up_model_file_manager,
        monkeypatch,
    ):
        "register_deleting_model 失敗"

        # add_modelでDBエラー例外
        def raise_sqlalchemyerror(conn, model_name):
            raise SQLAlchemyError

        monkeypatch.setattr(
            file_manager.table,
            "delete_model",
            raise_sqlalchemyerror,
        )

        model_path = tmp_path / "Data" / "Model"
        path_list = [
            model_path / "D2D" / "Model1" / "20200102030406",
        ]
        [os.makedirs(path, exist_ok=True) for path in path_list]
        delete_path = str(model_path / "D2D" / "Model1")
        model_file_manager = set_up_model_file_manager
        with pytest.raises(SQLAlchemyError):
            await model_file_manager.register_deleting_model(delete_path)
