import os
import pathlib

from fastapi.testclient import TestClient
from mbmmi.env import Settings
from webapp.dependencies import aget_settings
from webapp.main import app

client = TestClient(app)


def test_segmentation_image(tmp_path):
    data_dir = tmp_path / "mmi/data"
    model_data_dir = data_dir / "Model/D2D/MyModel"
    dataset_dir = model_data_dir / "Dataset"
    app.dependency_overrides[aget_settings] = lambda: Settings(
        data_dir=pathlib.Path(data_dir)
    )

    os.makedirs(dataset_dir, exist_ok=True)
    segmentation = pathlib.Path(dataset_dir, "001_0001_0000001_001_lbl.png")
    segmentation.touch()

    try:
        response = client.get("/models/MyModel/1-1-1-1-segmentation.png")
        assert response.status_code == 200
    finally:
        app.dependency_overrides = {}


def test_sem_image(tmp_path):
    data_dir = tmp_path / "mmi/data"
    model_data_dir = data_dir / "Model/D2D/MyModel"
    dataset_dir = model_data_dir / "Dataset"
    app.dependency_overrides[aget_settings] = lambda: Settings(
        data_dir=pathlib.Path(data_dir)
    )

    os.makedirs(dataset_dir, exist_ok=True)
    sem = pathlib.Path(dataset_dir, "001_0001_0000001_001.bmp")
    sem.touch()

    try:
        response = client.get("/models/MyModel/1-1-1-1-sem.bmp")
        assert response.status_code == 200
    finally:
        app.dependency_overrides = {}
