"""aiapp/webapp/job テスト用の共通フィクスチャ

このファイルはpytestによって自動的に読み込まれ、
tests/aiapp/webapp/job/ 以下のすべてのテストで利用可能なフィクスチャを提供します。

内容:
    - set_logger: テスト用のログレベル設定
    - mock_image_list: 画像ID一覧の読み込みモック
"""

from logging import INFO

import pytest

import mbmmi.training.parameter
from aiapp.webapp.logging import logger

from .job_helper import (
    read_image_id_list_json_mock,
)


@pytest.fixture
def set_logger():
    """テスト用のログレベル設定"""
    logger.setLevel(INFO)


@pytest.fixture
def mock_image_list(monkeypatch):
    """画像ID一覧の読み込みモック"""
    monkeypatch.setattr(
        mbmmi.training.parameter.image_id_list,
        "read_image_id_list_json",
        read_image_id_list_json_mock,
    )
