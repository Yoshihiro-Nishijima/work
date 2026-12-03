import os
from datetime import datetime

import pytest

from aiapp.model.path import TrainingDataPath


class TestMakeGenerationDir:
    """make_generation_dirメソッドのテストクラス"""

    @pytest.mark.anyio
    async def test_make_generation_dir(self, tmp_path, set_up_model_file_manager):
        """make_generation_dir"""
        model_file_manager = set_up_model_file_manager
        model_file_manager.training_data_path = TrainingDataPath(tmp_path)
        # 既存ならば、1秒ずらして作成する
        os.makedirs(
            tmp_path / "Model" / "D2D" / "model1" / "20000102030405", exist_ok=True
        )
        assert await model_file_manager.make_generation_dir(
            "D2D", "model1", datetime(2000, 1, 2, 3, 4, 5)
        ) == ("20000102030406", f"{tmp_path}/Model/D2D/model1/20000102030406")
        # 既存でなければ、そのまま作成する
        assert await model_file_manager.make_generation_dir(
            "D2D", "model1", datetime(2000, 1, 2, 3, 4, 8)
        ) == ("20000102030408", f"{tmp_path}/Model/D2D/model1/20000102030408")
