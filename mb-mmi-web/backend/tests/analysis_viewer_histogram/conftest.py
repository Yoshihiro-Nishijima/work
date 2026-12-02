import pytest
from sqlalchemy import create_engine, insert

from mbmmi.result.image import Defect
from mbmmi.result.path import ResultPath


class SnapshotSettings:
    def __init__(self, data_dir, tmp_dir):
        self.result_dir = data_dir / "Result"
        self.tmp_path = str(tmp_dir)
        self.analysis_viewer_snapshot_idle_ttl_sec = 21_600
        self.result_dir.mkdir(parents=True, exist_ok=True)
        tmp_dir.mkdir(parents=True, exist_ok=True)

    def result_path(self, name):
        return ResultPath(self.result_dir / name)


@pytest.fixture
def snapshot_settings(tmp_path):
    return SnapshotSettings(tmp_path / "data", tmp_path / "tmp")


@pytest.fixture
def histogram_result_factory():
    def create_result(settings, name="result-a"):
        result_dir = settings.result_dir / name
        result_dir.mkdir(parents=True, exist_ok=True)
        engine = create_engine(f"sqlite:///{result_dir / 'images.db'}")
        Defect.__table__.create(engine)
        with engine.begin() as connection:
            connection.execute(
                insert(Defect.__table__),
                [
                    {
                        "defectId": 1,
                        "chipX": 0,
                        "chipY": 0,
                        "coordX": 1.0,
                        "coordY": 2.0,
                        "abnormality": 1.0,
                        "defectClass": 1,
                        "mFOVno": 1,
                        "sFOVno": 1,
                        "defectNo": 1,
                        "sizeX": 10,
                        "sizeY": 20,
                        "area": 200,
                        "caughtBy": 0,
                        "topLeftX": 0,
                        "topLeftY": 0,
                        "bottomRightX": 10,
                        "bottomRightY": 20,
                        "gray": 30,
                        "grayDiff": 2,
                        "layers": [],
                    },
                    {
                        "defectId": 2,
                        "chipX": 0,
                        "chipY": 0,
                        "coordX": 3.0,
                        "coordY": 4.0,
                        "abnormality": 2.0,
                        "defectClass": 2,
                        "mFOVno": 1,
                        "sFOVno": 1,
                        "defectNo": 2,
                        "sizeX": 40,
                        "sizeY": 50,
                        "area": 2_000,
                        "caughtBy": 0,
                        "topLeftX": 0,
                        "topLeftY": 0,
                        "bottomRightX": 40,
                        "bottomRightY": 50,
                        "gray": 60,
                        "grayDiff": 3,
                        "layers": [],
                    },
                ],
            )
        engine.dispose()
        return result_dir

    return create_result
