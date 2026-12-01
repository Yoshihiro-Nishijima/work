"""webapp/api テスト用の共通フィクスチャ

このファイルはpytestによって自動的に読み込まれ、
tests/webapp/api/ 以下のすべてのテストで利用可能なフィクスチャを提供します。

内容:
    - engine: テスト用のSQLiteエンジン
    - mock_settings_env: テスト用の設定環境

Note:
    Delete Queue専用のヘルパーは delete_queue_helpers.py に定義されています。
"""

import pytest
from mbmmi.result.path import ResultPath
from mbmmi.tool_data.path import TOOLDataPath
from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool


@pytest.fixture
def engine():
    """テスト用のSQLiteエンジン"""
    eng = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    try:
        yield eng
    finally:
        eng.dispose()


@pytest.fixture
def mock_settings_env(tmp_path):
    """テスト用の設定環境を提供するfixture"""

    class SettingsProxy:
        def __init__(self, root):
            self.root = root
            self._bin_dir = root / "bin"
            self._bin_dir.mkdir(parents=True, exist_ok=True)

        @property
        def mmi_data_command(self):
            return str(self._bin_dir / "mb-mmi-data")

        def result_path(self, name):
            return ResultPath(self.root / "Result" / name)

        def result_trash_path(self, name):
            return ResultPath(self.root / "Result" / "trash" / name)

        def tool_data_path(self, name):
            return TOOLDataPath(self.root / "Tool" / name)

        def tool_data_trash_path(self, name):
            return TOOLDataPath(self.root / "Tool" / "trash" / name)

    base = tmp_path
    (base / "Result" / "trash").mkdir(parents=True, exist_ok=True)
    (base / "Tool" / "trash").mkdir(parents=True, exist_ok=True)

    return SettingsProxy(base), base
