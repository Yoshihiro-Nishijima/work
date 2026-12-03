"""main.py のテストモジュール

- _lifespan 関数での DB 初期化処理をテストする
"""

from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from fastapi import FastAPI

from mbmmi.env import get_settings
from webapp.main import _lifespan


@pytest.fixture
def mock_init_dataset_db():
    """Dataset DB 初期化関数のモック"""
    with patch("webapp.main.init_dataset_db", new_callable=MagicMock) as mock:
        mock.return_value = 3  # 3件のレコードを返す
        yield mock


@pytest.fixture
def mock_init_model_db():
    """Model DB 初期化関数のモック"""
    with patch("webapp.main.init_model_db", new_callable=MagicMock) as mock:
        mock.return_value = 5  # 5件のレコードを返す
        yield mock


@pytest.fixture(autouse=True)
def mock_background_tasks():
    """バックグラウンドタスクを無効化してテストを高速化する."""
    with (
        patch("webapp.main.cleanup_tmp_datasets", new_callable=AsyncMock),
        patch("webapp.main.watch_delete_job", new_callable=AsyncMock),
        patch("webapp.main.watch_dataset_job_timeout", new_callable=AsyncMock),
        patch("webapp.main._signal_handler", new_callable=AsyncMock),
    ):
        yield


@pytest.mark.anyio
async def test_lifespan_calls_init_dataset_db(mock_init_dataset_db):
    """_lifespan が init_dataset_db を呼び出すことをテストする"""
    # Arrange
    app = FastAPI()

    # Act
    async with _lifespan(app):
        pass

    # Assert
    mock_init_dataset_db.assert_called_once()
    # Settings インスタンスが渡されていることを確認
    assert mock_init_dataset_db.call_args[0][0] == get_settings()


@pytest.mark.anyio
async def test_lifespan_calls_init_model_db(mock_init_model_db):
    """_lifespan が init_model_db を呼び出すことをテストする"""
    # Arrange
    app = FastAPI()

    # Act
    async with _lifespan(app):
        pass

    # Assert
    mock_init_model_db.assert_called_once()
    # Settings インスタンスが渡されていることを確認
    assert mock_init_model_db.call_args[0][0] == get_settings()
