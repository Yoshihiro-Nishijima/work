"""Datasetモジュールのテスト用fixture"""

from pathlib import Path
from unittest.mock import MagicMock

import pytest
from sqlalchemy import create_engine

from mbmmi.dataset.table import Dataset
from mbmmi.env import Settings


@pytest.fixture
def dataset_engine():
    """テスト用のインメモリDataset DBエンジン"""
    engine = create_engine("sqlite:///:memory:")
    Dataset.__table__.create(bind=engine, checkfirst=True)

    # dispose()をno-opにして, テスト中にエンジンが破棄されないようにする
    original_dispose = engine.dispose
    engine.dispose = lambda: None

    yield engine

    # テスト終了後に実際のdispose()を呼ぶ
    original_dispose()


@pytest.fixture
def mock_settings(tmp_path: Path) -> Settings:
    """テスト用の Settings を作成する."""
    dataset_dir = tmp_path / "Dataset"
    dataset_db = tmp_path / "dataset.db"

    # Settings のモック
    class MockSettings:
        @property
        def dataset_dir(self) -> Path:
            return dataset_dir

        @property
        def dataset_db(self) -> str:
            return str(dataset_db)

    return MockSettings()  # type: ignore


@pytest.fixture
def mock_delete_queue():
    """DeleteQueueService のモック"""
    mock_delete_queue = MagicMock()

    async def async_get_job(name: str):
        # 削除キューに存在しない扱い
        return None

    mock_delete_queue.get_job = async_get_job
    return mock_delete_queue
