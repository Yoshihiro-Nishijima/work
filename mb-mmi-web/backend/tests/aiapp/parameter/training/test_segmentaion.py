import os
from pathlib import Path

import pytest
from anyio import CapacityLimiter

from aiapp.parameter.engineer import EngineerParameter
from aiapp.parameter.training.segmentation import (
    write_training_parameter_files,
)
from aiapp.path import AiAppPath, AiAppTmpPath
from mbmmi.training.parameter.user import UserParameter
from mbmmi.util.async_shutils import read


class TestWriteTrainingParameterFiles:
    gpu_id = 8
    ai_app_tmp_path = AiAppTmpPath("/tmp/aiapp")
    user_parameter = UserParameter(
        training_type="D2DB",
        model_name="modelName",
        result_name="resultName",
        is_segmentation_training=True,
        is_re_training=False,
        training_count_type="Epoch",
        segments_training_count_type="Iteration",
        training_count=4,
        segments_training_count=25,
        clip_limit=2,
        block_size=256,
        sigma_color=8,
        sigma_space=1,
        ratio=1.0,
        number_of_segments=5,
        dummy_ratio=6,
        brightness=True,
        blur=False,
        zoom=False,
        segmentation=True,
        iteration=500,
        shading_correction=True,
        shading_level=3,
        gauss_filter=True,
        gauss_filter_level=3,
        dyadic=True,
    )

    async def create_mock(self, tmp_path):
        ai_app_dir = tmp_path / "aiapp"
        os.makedirs(ai_app_dir, exist_ok=True)
        self.ai_app_path = AiAppPath(tmp_path)

        self.engineer_parameter = EngineerParameter(
            should_use_2_step=False,
            crtbrt_area=1,
            crtbrt_th=2,
            capacity_limiter=CapacityLimiter(10),
            progress_interval=3,
            metrics_output_interval=4,
        )

    @pytest.mark.anyio
    async def test_success(self, tmp_path):
        """write_training_parameter_files 成功"""
        await self.create_mock(tmp_path)

        await write_training_parameter_files(
            self.gpu_id,
            self.ai_app_path,
            self.ai_app_tmp_path,
            self.engineer_parameter,
            self.user_parameter,
        )

        # 学習パラメータファイル確認
        file_data = await read(Path(str(self.ai_app_path.training_parameter_path())))
        assert (
            file_data
            == """[Common]
Iteration=25
TrainUnit=Iteration
GPU=8
IInputFileListPath={tmp_path}/training_data_list.csv
ILogFilePath={tmp_path}/log/training.log
OModelFilePath={tmp_path}/model_file/gen
WorkPath=/tmp/aiapp/work
CategoryNum=5
DummySampleRatio=6
OProgressFilePath=/tmp/aiapp/training_progress.txt
ProgressInterval=3
OMetricsFilePath=/tmp/aiapp/training_loss.txt
MetricsOutputInterval=4
OAssessmentImgPath={tmp_path}/Dataset
AssessmentProcessNum=10

""".replace("{tmp_path}", str(tmp_path))
        )

    @pytest.mark.anyio
    async def test_write_training_parameter_error(self, tmp_path):
        """_write_training_parameter エラー"""
        await self.create_mock(tmp_path)
        os.makedirs(self.ai_app_path.training_parameter_path())

        with pytest.raises(IsADirectoryError):
            await write_training_parameter_files(
                self.gpu_id,
                self.ai_app_path,
                self.ai_app_tmp_path,
                self.engineer_parameter,
                self.user_parameter,
            )
