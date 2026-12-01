import os
from pathlib import Path

from fastapi.testclient import TestClient
from mbmmi.env import Settings
from webapp.dependencies import aget_settings
from webapp.main import app

client = TestClient(app)

STORAGE_TXT = (
    """{"toolData":{"available":"11TB","use":"11%"},"""
    """"result":{"available":"11TB","use":"22%"}}"""
)


def test_get_storage_usage(tmp_path):
    print(f"Temporary path: {tmp_path}")
    run_dir = tmp_path / "run_dir"
    app.dependency_overrides[aget_settings] = lambda: Settings(run_dir=Path(run_dir))

    os.makedirs(run_dir, exist_ok=True)
    with open(run_dir / "storage.json", "w") as f:
        f.write(STORAGE_TXT)

    try:
        response = client.get("/api/storage")
        assert response.is_success
        assert response.text == STORAGE_TXT
    finally:
        app.dependency_overrides = {}
