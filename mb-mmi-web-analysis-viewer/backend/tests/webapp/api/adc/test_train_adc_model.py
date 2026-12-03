import pytest

from webapp.routers.api.adc import (
    train_adc_model,
)

from .adc_helpers import make_completed_process


@pytest.mark.anyio
async def test_train_adc_model_success(tmp_path):
    """正常系: Dataset存在、学習・検証成功"""

    # 実際のディレクトリとファイルを作成
    dataset_dir = tmp_path / "ADC" / "test_dataset"
    dataset_dir.mkdir(parents=True)
    (dataset_dir / "dataset.arrow").write_text("dataset")
    (dataset_dir / "annotation.arrow").write_text("annotation")

    class DummyManager:
        async def exists(self, dataset_type, dataset_name):
            return True

    class DummyConfigPath:
        def dwa(self):
            # 存在しないパスを返す (デフォルトを使用)
            return tmp_path / "nonexistent.dwa"

    class DummySettings:
        @property
        def dataset_dir(self):
            return str(tmp_path)

    async def mock_train(_dataset, _annotation, model_file, *, settings):
        # create model.pkl
        model_file.write_text("model")
        return make_completed_process(0)

    async def mock_validate(_dataset, _model, predicted_file, _dwa, *, settings):
        # create predicted.arrow
        predicted_file.write_text("predicted")
        return make_completed_process(0)

    dummy_settings = DummySettings()

    resp = await train_adc_model(
        "test_dataset",
        DummyConfigPath(),
        DummyManager(),
        dummy_settings,
        train_adc=mock_train,
        validate_adc=mock_validate,
    )

    assert getattr(resp, "status_code", None) == 200


@pytest.mark.anyio
async def test_train_adc_model_dataset_not_found(tmp_path):
    """Dataset不存在で404を返す"""

    class DummyManager:
        async def exists(self, dataset_type, dataset_name):
            return False

    class DummyConfigPath:
        pass

    class DummySettings:
        @property
        def dataset_dir(self):
            return str(tmp_path)

    dummy_settings = DummySettings()

    resp = await train_adc_model(
        "nonexistent_dataset",
        DummyConfigPath(),
        DummyManager(),
        dummy_settings,
    )

    assert getattr(resp, "status_code", None) == 404


@pytest.mark.anyio
async def test_train_adc_model_files_not_found(tmp_path):
    """学習用ファイル不存在で503を返す"""

    # ディレクトリを作成するがファイルは作成しない
    dataset_dir = tmp_path / "ADC" / "test_dataset"
    dataset_dir.mkdir(parents=True)

    class DummyManager:
        async def exists(self, dataset_type, dataset_name):
            return True

    class DummyConfigPath:
        pass

    class DummySettings:
        @property
        def dataset_dir(self):
            return str(tmp_path)

    dummy_settings = DummySettings()

    resp = await train_adc_model(
        "test_dataset",
        DummyConfigPath(),
        DummyManager(),
        dummy_settings,
    )

    assert getattr(resp, "status_code", None) == 503


@pytest.mark.anyio
async def test_train_adc_model_train_failed(tmp_path):
    """model.pkl生成失敗で500を返す"""

    # 実際のディレクトリとファイルを作成
    dataset_dir = tmp_path / "ADC" / "test_dataset"
    dataset_dir.mkdir(parents=True)
    (dataset_dir / "dataset.arrow").write_text("dataset")
    (dataset_dir / "annotation.arrow").write_text("annotation")

    class DummyManager:
        async def exists(self, dataset_type, dataset_name):
            return True

    class DummyConfigPath:
        pass

    class DummySettings:
        @property
        def dataset_dir(self):
            return str(tmp_path)

    async def mock_train_fail(_dataset, _annotation, _model_file, *, settings):
        # model.pklを生成しない
        return make_completed_process(0)

    dummy_settings = DummySettings()

    resp = await train_adc_model(
        "test_dataset",
        DummyConfigPath(),
        DummyManager(),
        dummy_settings,
        train_adc=mock_train_fail,
    )

    assert getattr(resp, "status_code", None) == 500


@pytest.mark.anyio
async def test_train_adc_model_validate_failed(tmp_path):
    """predicted.arrow生成失敗で503を返す"""

    # 実際のディレクトリとファイルを作成
    dataset_dir = tmp_path / "ADC" / "test_dataset"
    dataset_dir.mkdir(parents=True)
    (dataset_dir / "dataset.arrow").write_text("dataset")
    (dataset_dir / "annotation.arrow").write_text("annotation")

    class DummyManager:
        async def exists(self, dataset_type, dataset_name):
            return True

    class DummyConfigPath:
        def dwa(self):
            return tmp_path / "nonexistent.dwa"

    class DummySettings:
        @property
        def dataset_dir(self):
            return str(tmp_path)

    async def mock_train(_dataset, _annotation, model_file, *, settings):
        model_file.write_text("model")
        return make_completed_process(0)

    async def mock_validate_fail(_dataset, _model, _predicted_file, _dwa, *, settings):
        # predicted.arrowを生成しない
        return make_completed_process(0)

    dummy_settings = DummySettings()

    resp = await train_adc_model(
        "test_dataset",
        DummyConfigPath(),
        DummyManager(),
        dummy_settings,
        train_adc=mock_train,
        validate_adc=mock_validate_fail,
    )

    assert getattr(resp, "status_code", None) == 503
