# ruff: noqa: SLF001

import pytest
from mbmmi.env import Settings
from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool

from tests.dbutils import create_results, create_tool_data


@pytest.fixture
async def test_env(tmp_path):
    """テスト用の実ディレクトリ環境を作成するフィクスチャ"""
    # 必要なディレクトリを作成
    data_dir = tmp_path / "data"
    data_dir.mkdir(parents=True, exist_ok=True)

    result_dir = data_dir / "Result"
    result_dir.mkdir(parents=True, exist_ok=True)

    result_trash_dir = result_dir / "trash"
    result_trash_dir.mkdir(parents=True, exist_ok=True)

    tool_dir = data_dir / "Tool"
    tool_dir.mkdir(parents=True, exist_ok=True)

    tool_trash_dir = tool_dir / "trash"
    tool_trash_dir.mkdir(parents=True, exist_ok=True)

    run_dir = tmp_path / "run"
    run_dir.mkdir(parents=True, exist_ok=True)

    # Settingsオブジェクトのテスト用実装
    class TestSettings(Settings):
        model_config = None

        def __init__(self):
            # 親クラスの初期化をスキップして直接属性を設定
            object.__setattr__(self, "data_dir", data_dir)
            object.__setattr__(self, "run_dir", run_dir)
            object.__setattr__(self, "_tmp_path", tmp_path)

        # 本番環境と同じ型を返すようにオーバーライド
        def result_path(self, name: str):
            from mbmmi.result.path import ResultPath

            return ResultPath(result_dir / name)

        def result_trash_path(self, name: str):
            from mbmmi.result.path import ResultPath

            return ResultPath(result_trash_dir / name)

        def tool_data_path(self, name: str):
            from mbmmi.tool_data.path import TOOLDataPath

            return TOOLDataPath(tool_dir / name)

        def tool_data_trash_path(self, name: str):
            from mbmmi.tool_data.path import TOOLDataPath

            return TOOLDataPath(tool_trash_dir / name)

        @property
        def data_db(self):
            return self.run_dir / "data.db"

        @property
        def tmp_path(self):
            return self._tmp_path

    return TestSettings()


@pytest.fixture
async def test_db():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    # テーブル作成、データ挿入
    create_results(engine)
    create_tool_data(engine)

    try:
        yield engine
    finally:
        engine.dispose()
