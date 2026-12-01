import os
from unittest.mock import Mock

import pytest

from aiapp.model import file_manager
from aiapp.model.file_manager import (
    DeletedModelList,
    GenerationItem,
    TargetList,
)
from aiapp.model.table import lock_model


class TestRegisterDeletingTargets:
    """register_deleting_targetsメソッドのテストクラス"""

    @pytest.mark.anyio
    async def test_register_deleting_targets(
        self,
        tmp_path,
        set_up_training_data_path,
        set_up_model_file_manager,
        monkeypatch,
    ):
        """register_deleting_targets 成功"""

        # get_deletable_modelsモック
        def mock_get_deletable_models(conn, target_list):
            return [
                [
                    {
                        "modelName": "Model4",
                        "generationName": "",
                        "type": "D2D",
                    },
                ],
                [
                    {
                        "modelName": "Model3",
                        "generationName": "20200102030406",
                        "type": "D2D",
                    },
                    {
                        "modelName": "Model3",
                        "generationName": "20200102030407",
                        "type": "D2D",
                    },
                ],
                [
                    {
                        "modelName": "Model1",
                        "generationName": "",
                        "type": "D2D",
                    },
                    {
                        "modelName": "Model2",
                        "generationName": "",
                        "type": "D2D",
                    },
                ],
                [
                    {
                        "modelName": "Model1",
                        "generationName": "20200102030406",
                        "type": "D2D",
                    },
                    {
                        "modelName": "Model1",
                        "generationName": "20200102030407",
                        "type": "D2D",
                    },
                    {
                        "modelName": "Model2",
                        "generationName": "20200102030408",
                        "type": "D2D",
                    },
                ],
            ]

        monkeypatch.setattr(
            file_manager.table, "get_deletable_models", mock_get_deletable_models
        )

        # delete_modelモック
        mock_delete_model = Mock()
        monkeypatch.setattr(file_manager.table, "delete_model", mock_delete_model)
        # delete_generationモック
        mock_delete_generation = Mock()
        monkeypatch.setattr(
            file_manager.table, "delete_generation", mock_delete_generation
        )

        data_path = tmp_path / "Data"
        model_path = data_path / "Model"
        path_list = [
            model_path / "D2D" / "Model1" / "20200102030405",
            model_path / "D2D" / "Model1" / "20200102030406",
            model_path / "D2D" / "Model1" / "20200102030407",
            model_path / "D2D" / "Model2" / "20200102030408",
            model_path / "D2D" / "Model3" / "20200102030405",
            model_path / "D2D" / "Model3" / "20200102030406",
            model_path / "D2D" / "Model3" / "20200102030407",
            model_path / "D2D" / "Model4" / "20200102030408",
        ]
        [os.makedirs(path, exist_ok=True) for path in path_list]
        traingin_data_path = set_up_training_data_path

        model_file_manager = set_up_model_file_manager

        # ロックされたモデルは削除しない
        lock_model(model_file_manager.conn, "Model1")
        lock_model(model_file_manager.conn, "Model2")

        deleting_target = TargetList(
            items=[
                GenerationItem(modelName="Model1", generationName="20200102030406"),
                GenerationItem(modelName="Model1", generationName="20200102030407"),
                GenerationItem(modelName="Model2", generationName=""),
                GenerationItem(modelName="Model3", generationName="20200102030406"),
                GenerationItem(modelName="Model3", generationName="20200102030407"),
                GenerationItem(modelName="Model4", generationName=""),
                # DBに存在しないモデルは無視する
                GenerationItem(modelName="Model5", generationName="20200102030407"),
                GenerationItem(modelName="Model6", generationName=""),
            ]
        )

        expected_result = DeletedModelList(
            deleted=TargetList(
                items=[
                    GenerationItem(modelName="Model4", generationName=""),
                    GenerationItem(modelName="Model3", generationName="20200102030406"),
                    GenerationItem(modelName="Model3", generationName="20200102030407"),
                ]
            ),
            locked=TargetList(
                items=[
                    GenerationItem(modelName="Model1", generationName=""),
                    GenerationItem(modelName="Model2", generationName=""),
                    GenerationItem(modelName="Model1", generationName="20200102030406"),
                    GenerationItem(modelName="Model1", generationName="20200102030407"),
                    GenerationItem(modelName="Model2", generationName="20200102030408"),
                ]
            ),
        )

        actual_result = await model_file_manager.register_deleting_targets(
            deleting_target
        )

        expected_deleted_set = {
            (item.modelName, item.generationName)
            for item in expected_result.deleted.items
        }
        expected_locked_set = {
            (item.modelName, item.generationName)
            for item in expected_result.locked.items
        }
        actual_deleted_set = {
            (item.modelName, item.generationName)
            for item in actual_result.deleted.items
        }
        actual_locked_set = {
            (item.modelName, item.generationName) for item in actual_result.locked.items
        }

        assert expected_deleted_set == actual_deleted_set
        assert expected_locked_set == actual_locked_set

        with open(traingin_data_path.deleting_target_file_path()) as f:
            assert f.readlines() == [
                f"D2D,Model4,,{path_list[7].parent}\n",
                f"D2D,Model3,20200102030406,{path_list[5]}\n",
                f"D2D,Model3,20200102030407,{path_list[6]}\n",
            ]
