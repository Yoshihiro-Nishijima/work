import os
from pathlib import Path

import pytest
from anyio import CapacityLimiter

from aiapp.parameter.engineer import EngineerParameter
from aiapp.parameter.training.d2d import (
    write_training_parameter_files,
)
from aiapp.path import AiAppPath, AiAppTmpPath
from aiapp.preprocessing.mock.d2d import PreprocessingResult
from mbmmi.training.parameter.user import UserParameter
from mbmmi.util.async_shutils import read


@pytest.fixture
def result_list() -> list[PreprocessingResult]:
    return [
        PreprocessingResult(0, 0, "output2/image1"),
        PreprocessingResult(0, 0, "output1/image1"),
        PreprocessingResult(0, 0, "output1/image2"),
    ]


class TestWriteTrainingParameterFiles:
    gpu_id = 8
    ai_app_tmp_path = AiAppTmpPath("/tmp/aiapp")
    user_parameter = UserParameter(
        training_type="D2D",
        model_name="modelName",
        result_name="resultName",
        is_segmentation_training=False,
        is_re_training=False,
        training_count_type="Epoch",
        segments_training_count_type="Iteration",
        training_count=500,
        segments_training_count=25,
        clip_limit=2,
        block_size=256,
        sigma_color=8,
        sigma_space=1,
        ratio=1.0,
        number_of_segments=5,
        dummy_ratio=1,
        brightness=True,
        blur=False,
        zoom=False,
        segmentation=True,
        iteration=500,
        shading_correction=True,
        shading_level=3,
        gauss_filter=True,
        gauss_filter_level=4,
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
    async def test_success(self, tmp_path, result_list):
        """write_training_parameter_files 成功"""
        await self.create_mock(tmp_path)

        await write_training_parameter_files(
            self.gpu_id,
            self.ai_app_path,
            self.ai_app_tmp_path,
            self.engineer_parameter,
            self.user_parameter,
            result_list,
        )

        # 学習画像一覧ファイル確認
        with open(self.ai_app_path.input_file_list_path()) as f:
            actual_list = f.readlines()

        assert actual_list[0] == "output1/image1\n"
        assert actual_list[1] == "output1/image2\n"
        assert actual_list[2] == "output2/image1\n"

        # 学習パラメータファイル確認
        file_data = await read(Path(str(self.ai_app_path.training_parameter_path())))
        assert (
            file_data
            == """[Common]
Iteration=500
TrainUnit=Epoch
GPU=8
IInputFileListPath={tmp_path}/training_data_list.csv
ILogFilePath={tmp_path}/log/training.log
OModelFilePath={tmp_path}/model_file/gen
OProgressFilePath=/tmp/aiapp/training_progress.txt
ProgressInterval=3
OMetricsFilePath=/tmp/aiapp/training_loss.txt
MetricsOutputInterval=4
WorkPath=/tmp/aiapp/work

""".replace("{tmp_path}", str(tmp_path))
        )

    @pytest.mark.anyio
    async def test_write_input_file_list_error(self, tmp_path, result_list):
        """_write_input_file_list エラー"""
        await self.create_mock(tmp_path)
        os.makedirs(self.ai_app_path.input_file_list_path())

        with pytest.raises(IsADirectoryError):
            await write_training_parameter_files(
                self.gpu_id,
                self.ai_app_path,
                self.ai_app_tmp_path,
                self.engineer_parameter,
                self.user_parameter,
                result_list,
            )

    @pytest.mark.anyio
    async def test_write_training_parameter_error(self, tmp_path, result_list):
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
                result_list,
            )
