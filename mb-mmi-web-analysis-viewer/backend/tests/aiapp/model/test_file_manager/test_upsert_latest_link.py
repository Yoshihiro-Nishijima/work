import os

import pytest


class TestUpsertLatestLink:
    """upsert_latest_linkメソッドのテストクラス"""

    @pytest.mark.anyio
    async def test_upsert_latest_link_create(
        self, tmp_path, set_up_training_data_path, set_up_model_file_manager
    ):
        """upsert_latest_link リンク新規作成"""
        root_path = tmp_path / "Model"
        target_path = root_path / "Target"
        latest_path = root_path / "latest"
        os.makedirs(target_path, exist_ok=True)
        model_file_manager = set_up_model_file_manager

        await model_file_manager.upsert_latest_link(str(target_path))

        assert latest_path.exists() is True
        assert os.readlink(latest_path) == str(target_path)

    @pytest.mark.anyio
    async def test_upsert_latest_link_update(
        self, tmp_path, set_up_training_data_path, set_up_model_file_manager
    ):
        """upsert_latest_link リンク更新"""
        root_path = tmp_path / "Model"
        target_path = root_path / "Target"
        old_target_path = root_path / "OldTarget"
        latest_path = root_path / "latest"
        os.makedirs(old_target_path, exist_ok=True)
        os.makedirs(target_path, exist_ok=True)
        os.symlink(old_target_path, latest_path)
        model_file_manager = set_up_model_file_manager
        assert latest_path.exists() is True
        assert os.readlink(latest_path) == str(old_target_path)

        await model_file_manager.upsert_latest_link(str(target_path))

        assert latest_path.exists() is True
        assert os.readlink(latest_path) == str(target_path)
