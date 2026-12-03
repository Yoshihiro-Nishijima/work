import os
from pathlib import PurePath

from aiapp.path import AiAppPath, AiAppTmpPath


class TestAiAppPath:
    def test_fspass(self):
        path = AiAppPath("aiapp/test")
        assert os.fspath(path) == "aiapp/test"

    def test_output_image_dir(self):
        assert AiAppPath("aiapp/test").output_image_dir() == PurePath(
            "aiapp/test/output_image"
        )

    def test_output_image_path(self):
        assert AiAppPath("aiapp/test").output_image_path("test_tool", 4, 5) == PurePath(
            "aiapp/test/output_image/test_tool/0000004/005.tif"
        )

    def test_fill_image_dir(self):
        assert AiAppPath("aiapp/test").fill_image_dir() == PurePath(
            "aiapp/test/fill_image"
        )

    def test_fill_image_path(self):
        assert AiAppPath("aiapp/test").fill_image_path("test_tool", 4, 5) == PurePath(
            "aiapp/test/fill_image/test_tool/0000004/005.tif"
        )

    def test_division_images_1st_dir(self):
        assert AiAppPath("aiapp/test").division_images_1st_dir() == PurePath(
            "aiapp/test/division_image_1st"
        )

    def test_division_images_2nd_dir(self):
        assert AiAppPath("aiapp/test").division_images_2nd_dir() == PurePath(
            "aiapp/test/division_image_2nd"
        )

    def test_model_file_dir(self):
        assert AiAppPath("aiapp/test").model_file_dir() == PurePath(
            "aiapp/test/model_file/gen"
        )

    def test_training_parameter(self):
        assert AiAppPath("aiapp/test").training_parameter_path() == PurePath(
            "aiapp/test/training_config_prm.ini"
        )

    def test_input_file_list(self):
        assert AiAppPath("aiapp/test").input_file_list_path() == PurePath(
            "aiapp/test/training_data_list.csv"
        )

    def test_log_dir(self):
        assert AiAppPath("aiapp/test").log_dir() == PurePath("aiapp/test/log")

    def test_training_log(self):
        assert AiAppPath("aiapp/test").training_log_path() == PurePath(
            "aiapp/test/log/training.log"
        )

    def test_progress_flie(self):
        ai_app_path = AiAppPath("aiapp/test")
        assert ai_app_path.progress_flie_path() == PurePath(
            "aiapp/test/training_progress.txt"
        )
        assert ai_app_path.progress_flie_path("_segmentation") == PurePath(
            "aiapp/test/training_progress_segmentation.txt"
        )

    def test_metrics_file(self):
        ai_app_path = AiAppPath("aiapp/test")
        assert ai_app_path.metrics_file_path() == PurePath(
            "aiapp/test/training_loss.txt"
        )
        assert ai_app_path.metrics_file_path("_segmentation") == PurePath(
            "aiapp/test/training_loss_segmentation.txt"
        )

    def test_assessment_img_dir(self):
        assert AiAppPath("aiapp/test").assessment_img_dir() == PurePath(
            "aiapp/test/Dataset"
        )

    def test_copy_dest_system_parameter(self):
        assert AiAppPath("aiapp/test").copy_dest_system_parameter_path() == PurePath(
            "aiapp/test/system.txt"
        )

    def test_cli_progress_file(self):
        assert AiAppPath("aiapp/test").cli_progress_file_path() == PurePath(
            "aiapp/test/cli_progress.txt"
        )

    def test_preprocessing_parameter_path(self) -> PurePath:
        # TODO 顧客回答待ち
        assert AiAppPath("aiapp/test").preprocessing_parameter_path() == PurePath(
            "aiapp/test/model_prm.txt"
        )

    def test_engineer_parameter(self):
        assert AiAppPath.engineer_parameter_path() == PurePath(
            "/HITACHI/ai_training/system/engineer_param.toml"
        )

    def test_configure_json(self):
        assert AiAppPath.configure_path() == PurePath(
            "/HITACHI/ai_training/system/Configure.json"
        )

    def test_engine_python_path(self):
        assert AiAppPath.engine_python_path() == PurePath(
            "/HITACHI/ai_training/venv/bin/python3.9"
        )

    def test_engine_dir(self):
        assert AiAppPath.engine_dir() == PurePath("/HITACHI/ai_training/engine")

    def test_engine_d2db_dir(self):
        assert AiAppPath.engine_d2db_dir() == PurePath(
            "/HITACHI/ai_training/engine/InspectionD2DB"
        )

    def test_engine_d2db_script(self):
        assert AiAppPath.engine_d2db_script_path() == PurePath(
            "/HITACHI/ai_training/engine/InspectionD2DB/train_mmi.py"
        )

    def test_engine_d2db_system_parameter(self):
        assert AiAppPath.engine_d2db_system_parameter_path() == PurePath(
            "/HITACHI/ai_training/engine/InspectionD2DB/system.txt"
        )

    def test_engine_d2d_dir(self):
        assert AiAppPath.engine_d2d_dir() == PurePath(
            "/HITACHI/ai_training/engine/InspectionD2D"
        )

    def test_engine_d2d_script(self):
        assert AiAppPath.engine_d2d_script_path() == PurePath(
            "/HITACHI/ai_training/engine/InspectionD2D/train_USAD.py"
        )

    def test_engine_d2d_system_parameter(self):
        assert AiAppPath.engine_d2d_system_parameter_path() == PurePath(
            "/HITACHI/ai_training/engine/InspectionD2D/system.txt"
        )

    def test_engine_segment_dir(self):
        assert AiAppPath.engine_segment_dir() == PurePath(
            "/HITACHI/ai_training/engine/Segment"
        )

    def test_engine_segment_script(self):
        assert AiAppPath.engine_segment_script_path() == PurePath(
            "/HITACHI/ai_training/engine/Segment/train_segment.py"
        )

    def test_engine_segment_system_parametert(self):
        assert AiAppPath.engine_segment_system_parameter_path() == PurePath(
            "/HITACHI/ai_training/engine/Segment/system.txt"
        )

    def test_default_cli_log(self):
        assert AiAppPath.default_cli_log_path() == PurePath("./aiapp.log")

    def test_cli_script(self):
        assert AiAppPath.cli_script_path() == PurePath(
            os.fspath(PurePath(__file__).parents[2] / "bin" / "mb-mmi-train")
        )


class TestAiAppTmpPath:
    def test_tmp_fspass(self):
        path = AiAppTmpPath("/tmp/test")
        assert os.fspath(path) == "/tmp/test"

    def test_tmp_progress_flie(self):
        path = AiAppTmpPath("/tmp/test")
        assert path.progress_flie_path() == PurePath("/tmp/test/training_progress.txt")

    def test_tmp_metrics_file(self):
        path = AiAppTmpPath("/tmp/test")
        assert path.metrics_file_path() == PurePath("/tmp/test/training_loss.txt")

    def test_tmp_work_dir(self):
        path = AiAppTmpPath("/tmp/test")
        assert path.work_dir() == PurePath("/tmp/test/work")
