import logging
import os
from pathlib import Path
from unittest.mock import Mock

import pytest
from sqlalchemy.exc import SQLAlchemyError

from aiapp.model import file_manager


class TestAddAllGenerations:
    """add_all_generationsメソッドのテストクラス"""

    @pytest.mark.anyio
    async def test_add_all_generations(
        self,
        tmp_path,
        set_up_training_data_path,
        set_up_model_file_manager,
        monkeypatch,
    ):
        """add_all_generations 成功"""

        # add_modelモック
        mock_add_model = Mock()
        monkeypatch.setattr(file_manager.table, "add_model", mock_add_model)

        model_path = tmp_path / "Data" / "Model"

        # ディレクトリではないファイル
        invalid_file = tmp_path / "Data" / "Model" / "NOT_DIR"
        invalid_file.parent.mkdir(parents=True, exist_ok=True)
        invalid_file.write_text("this is a file, not a directory")

        path_list = [
            model_path / "D2D" / "Model1" / "20200102030405",
            model_path / "D2D" / "Model1" / "20200102030406",
            model_path / "D2D" / "Model1" / "20200102030407",
            model_path / "D2D" / "Model2" / "20200102030408",
            model_path / "D2DB" / "Model3" / "20200102030409",
            # 不正なディレクトリは登録されないこと
            model_path / "D3DB" / "Model3" / "20200102030409",
        ]
        [os.makedirs(path, exist_ok=True) for path in path_list]
        # シンボリックリンクは登録されないこと
        os.symlink(
            str(model_path / "D2D" / "Model1" / "20200102030406"),
            str(model_path / "D2D" / "Model1" / "20200102030406" / "latest"),
        )
        # 削除中モデルリストファイルに登録済みのモデルは登録されないこと
        training_data_path = set_up_training_data_path
        Path(training_data_path.deleting_target_file_path()).write_text(
            f"D2D,Model1,20200102030407,"
            f"{model_path / 'D2D' / 'Model1' / '20200102030407'!s}\n"
            f"D2D,Model2,,{model_path / 'D2D' / 'Model2'!s}\n"
        )
        model_file_manager = set_up_model_file_manager

        await model_file_manager.add_all_generations()

        # add_model の引数(登録パス)検証
        expected_calls = [
            f"{model_path}/D2D/Model1/20200102030405",
            f"{model_path}/D2D/Model1/20200102030406",
            f"{model_path}/D2DB/Model3/20200102030409",
        ].sort()
        actual_calls = [call.args[1] for call in mock_add_model.call_args_list].sort()
        assert expected_calls == actual_calls

    @pytest.mark.anyio
    async def test_add_all_generations_error(
        self,
        tmp_path,
        set_up_training_data_path,
        set_up_model_file_manager,
        monkeypatch,
        caplog,
    ):
        """add_all_generations_to_db 失敗"""

        # add_modelでDBエラー例外
        async def raise_sqlalchemyerror(conn, generation_dir, is_exist):
            raise SQLAlchemyError

        monkeypatch.setattr(
            file_manager.table,
            "add_model",
            raise_sqlalchemyerror,
        )

        model_path = tmp_path / "Data" / "Model"
        path_list = [
            model_path / "D2D" / "Model1" / "20200102030405",
        ]
        [os.makedirs(path, exist_ok=True) for path in path_list]
        model_file_manager = set_up_model_file_manager
        await model_file_manager.add_all_generations()

        record = caplog.records[-1]
        assert record.levelno == logging.ERROR
        assert record.message == f"Add model failed. generation_dir=[{path_list[0]}]"

    @pytest.mark.anyio
    async def test_upsert_latest(self, tmp_path, monkeypatch):
        """latestが最新世代の場合"""

        model_dir = tmp_path / "Model1"
        generation_dir = model_dir / "20240101010101"
        generation_dir.mkdir(parents=True)

        latest_path = model_dir / "latest"
        latest_path.symlink_to(generation_dir)

        manager = file_manager.ModelFileManager(
            training_data_path=Mock(
                model_db_path=lambda: tmp_path / "dummy.db",
            )
        )

        await manager.upsert_latest_link(str(generation_dir))
        assert latest_path.readlink() == generation_dir
