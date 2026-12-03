import os
import pathlib

from fastapi.testclient import TestClient
from mbmmi.env import Settings
from webapp.dependencies import aget_settings
from webapp.main import app

client = TestClient(app)


learning_prm_txt = """{
  "T-D2D": {
    "Iteration": 25,
    "Unit": "Epoch"
  },
  "Segmentation": {
    "Exec": 1,
    "Iteration": 25,
    "Unit": "Epoch",
    "NumberOfSegments": 4,
    "DummyRatio": 5
  }
}
"""


def test_segmentation_info(tmp_path):
    data_dir = tmp_path / "mmi/data"
    model_data_dir = data_dir / "Model/D2D/MyModel"
    dataset_dir = model_data_dir / "Dataset"
    app.dependency_overrides[aget_settings] = lambda: Settings(
        data_dir=pathlib.Path(data_dir)
    )

    os.makedirs(dataset_dir, exist_ok=True)
    with open(model_data_dir / "learning_prm.txt", "w") as f:
        f.write(learning_prm_txt)

    try:
        response = client.get("/api/models/MyModel/segmentation-info")
        assert response.status_code == 200
        assert response.json() == {
            "exec": 1,
            "numberOfSegments": 4,
            "sensitivity": [100.0, 100.0, 100.0, 100.0],
        }
    finally:
        app.dependency_overrides = {}


def test_segmentation_image_list(tmp_path):
    data_dir = tmp_path / "mmi/data"
    model_data_dir = data_dir / "Model/D2D/MyModel"
    dataset_dir = model_data_dir / "Dataset"
    app.dependency_overrides[aget_settings] = lambda: Settings(
        data_dir=pathlib.Path(data_dir)
    )

    os.makedirs(dataset_dir, exist_ok=True)
    pathlib.Path(dataset_dir, "1_1_1_1.png").touch()
    pathlib.Path(dataset_dir, "1_1_1_2.png").touch()

    try:
        response = client.get("/api/models/MyModel/segmentation-image-list")
        assert response.status_code == 200
        assert response.json() == ["1_1_1_1.png", "1_1_1_2.png"]
    finally:
        app.dependency_overrides = {}
