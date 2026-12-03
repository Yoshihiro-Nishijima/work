"""Datasetモジュールのテスト用fixture"""

from unittest.mock import MagicMock

import pytest


@pytest.fixture
def data_engine():
    """Data DB Engine のモック"""
    mock_engine = MagicMock()

    # Data DB Engine のモック設定
    mock_conn = MagicMock()
    mock_engine.connect.return_value.__enter__ = MagicMock(return_value=mock_conn)
    mock_engine.connect.return_value.__exit__ = MagicMock(return_value=None)
    mock_conn.execute.return_value.first.return_value = MagicMock()  # Result exists
    return mock_engine
