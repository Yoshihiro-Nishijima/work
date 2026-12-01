from mbmmi.adc.path import ADCPath
from mbmmi.env import Settings
from webapp.routers.api.adc import (
    save_model,
)


def test_save_model(tmp_path):
    # 入力
    workspace = ADCPath(tmp_path)
    source_file = workspace.model()

    source_file.write_text("test_save_model")

    # 出力
    settings = Settings(
        bin_dir=tmp_path,
        config_dir=tmp_path,
        data_dir=tmp_path,
        log_dir=tmp_path,
        run_dir=tmp_path,
        temp_dir=tmp_path,
    )
    model_name = "testModel"
    destination_dir = settings.adc_model_path(model_name)

    destination_dir.parent.mkdir(parents=True)
    save_model(workspace, settings, model_name)

    destination_file = destination_dir / "model.pkl"
    assert source_file.read_text() == destination_file.read_text()
