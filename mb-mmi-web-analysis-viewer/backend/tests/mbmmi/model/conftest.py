"""Model モジュールのテスト用fixture"""

from pathlib import Path

import pytest

from mbmmi.env import Settings


@pytest.fixture
def mock_settings(tmp_path: Path) -> Settings:
    """テスト用の Settings を作成する."""
    model_dir = tmp_path / "Model" / "ADC"
    model_db = tmp_path / "model.db"

    # Settings のモック
    class MockSettings:
        def adc_model_path(self, name: str = "") -> Path:
            return model_dir / name

        @property
        def model_db(self) -> str:
            return str(model_db)

    return MockSettings()  # type: ignore
