import pytest

from webapp.routers.api.adc import (
    validate_adc_model,
)

from .adc_helpers import make_completed_process


@pytest.mark.anyio
async def test_validate_adc_model_success(tmp_path):
    """正常系: Dataset存在、モデルファイル存在、検証成功"""

    # 実際のディレクトリとファイルを作成
    dataset_dir = tmp_path / "ADC" / "test_dataset"
    dataset_dir.mkdir(parents=True)
    (dataset_dir / "dataset.arrow").write_text("dataset")

    class DummyManager:
        def __init__(self):
            self.dataset_dir = self

        async def exists(self, dataset_type, dataset_name):
            return True

    class DummySettings:
        @property
        def dataset_dir(self):
            return str(tmp_path)

        def adc_model_path(self, name):
            model_dir = tmp_path / "models" / name
            model_dir.mkdir(parents=True, exist_ok=True)
            model_pkl = model_dir / "model.pkl"
            model_pkl.write_text("model")
            return model_dir

    class DummyConfigPath:
        def dwa(self):
            return tmp_path / "nonexistent.dwa"

    async def mock_validate(_dataset, _model, predicted_file, _dwa, *, settings):
        # create predicted.arrow
        predicted_file.write_text("predicted")
        return make_completed_process(0)

    resp = await validate_adc_model(
        "test_model",
        "test_dataset",
        DummyConfigPath(),
        DummyManager(),
        DummySettings(),
        validate_adc=mock_validate,
    )

    assert getattr(resp, "status_code", None) == 200


@pytest.mark.anyio
async def test_validate_adc_model_dataset_not_found(tmp_path):
    """Dataset不存在で404を返す"""

    class DummyManager:
        async def exists(self, dataset_type, dataset_name):
            return False

    class DummySettings:
        @property
        def dataset_dir(self):
            return str(tmp_path)

    class DummyConfigPath:
        pass

    resp = await validate_adc_model(
        "test_model",
        "nonexistent_dataset",
        DummyConfigPath(),
        DummyManager(),
        DummySettings(),
    )

    assert getattr(resp, "status_code", None) == 404


@pytest.mark.anyio
async def test_validate_adc_model_files_not_found(tmp_path):
    """学習用ファイル不存在で503を返す"""

    class DummyManager:
        def __init__(self):
            self.dataset_dir = self

        async def exists(self, dataset_type, dataset_name):
            return True

    class DummySettings:
        @property
        def dataset_dir(self):
            return str(tmp_path)

        def adc_model_path(self, name):
            # model.pklが存在しない
            return tmp_path / "nonexistent_models" / name

    class DummyConfigPath:
        pass

    resp = await validate_adc_model(
        "test_model",
        "test_dataset",
        DummyConfigPath(),
        DummyManager(),
        DummySettings(),
    )

    assert getattr(resp, "status_code", None) == 503


@pytest.mark.anyio
async def test_validate_adc_model_validate_failed(tmp_path):
    """predicted.arrow生成失敗で503を返す"""

    # 実際のディレクトリとファイルを作成
    dataset_dir = tmp_path / "ADC" / "test_dataset"
    dataset_dir.mkdir(parents=True)
    (dataset_dir / "dataset.arrow").write_text("dataset")

    class DummyManager:
        def __init__(self):
            self.dataset_dir = self

        async def exists(self, dataset_type, dataset_name):
            return True

    class DummySettings:
        @property
        def dataset_dir(self):
            return str(tmp_path)

        def adc_model_path(self, name):
            model_dir = tmp_path / "models" / name
            model_dir.mkdir(parents=True, exist_ok=True)
            model_pkl = model_dir / "model.pkl"
            model_pkl.write_text("model")
            return model_dir

    class DummyConfigPath:
        def dwa(self):
            return tmp_path / "nonexistent.dwa"

    async def mock_validate_fail(_dataset, _model, _predicted_file, _dwa, *, settings):
        # predicted.arrowを生成しない
        return make_completed_process(0)

    resp = await validate_adc_model(
        "test_model",
        "test_dataset",
        DummyConfigPath(),
        DummyManager(),
        DummySettings(),
        validate_adc=mock_validate_fail,
    )

    assert getattr(resp, "status_code", None) == 503
