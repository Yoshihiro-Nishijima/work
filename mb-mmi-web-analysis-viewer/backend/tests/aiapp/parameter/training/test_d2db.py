import os
from pathlib import Path

import pytest
from anyio import CapacityLimiter

from aiapp.parameter.engineer import EngineerParameter
from aiapp.parameter.training.d2db import (
    write_training_parameter_files_1_step,
    write_training_parameter_files_2_step,
)
from aiapp.path import AiAppPath, AiAppTmpPath
from mbmmi.training.parameter.user import UserParameter
from mbmmi.util.async_shutils import read


class DummyPreprocessingResult:
    """PreprocessingResultのテスト用ダミー."""

    def __init__(
        self,
        mode: int,
        code: int,
        design_path: str,
        matching_result_path: str,
        division_image_prefix: str,
        division_images_dir: str,
        num_divisions: int,
        output_image_path: str,
        fill_image_path: str,
    ) -> None:
        self.mode = mode
        self.code = code
        self.design_path = design_path
        self.matching_result_path = matching_result_path
        self.division_image_prefix = division_image_prefix
        self.division_images_dir = division_images_dir
        self.num_divisions = num_divisions
        self.output_image_path = output_image_path
        self.fill_image_path = fill_image_path

    def division_images(self):
        prefix = f"{self.division_images_dir}/{self.division_image_prefix}"
        return (
            (
                f"{prefix}_{index:04d}.tif",
                f"{prefix}_{index:04d}_d.tif",
            )
            for index in range(1, self.num_divisions + 1)
        )


@pytest.fixture
def result_list() -> list[DummyPreprocessingResult]:
    return [
        DummyPreprocessingResult(
            0,
            0,
            "design3",
            "maching3",
            "image_prefix",
            "division_dir1",
            4,
            "output2/image1",
            "fill2/image1",
        ),
        DummyPreprocessingResult(
            0,
            0,
            "design1",
            "maching1",
            "image_prefix",
            "division_dir2",
            4,
            "output1/image1",
            "fill1/image1",
        ),
        DummyPreprocessingResult(
            0,
            0,
            "design2",
            "maching2",
            "image_prefix",
            "division_dir3",
            4,
            "output1/image2",
            "fill1/image2",
        ),
    ]


class TestWriteTrainingParameterFiles:
    gpu_id = 8
    ai_app_tmp_path = AiAppTmpPath("/tmp/aiapp")
    user_parameter = UserParameter(
        training_type="D2DB",
        model_name="modelName",
        result_name="resultName",
        is_segmentation_training=False,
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
        dummy_ratio=1,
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

    async def create_mock_1_step(self, tmp_path):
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
    async def test_1_step_success(self, tmp_path, result_list):
        """write_training_parameter_files_1_step 成功"""
        await self.create_mock_1_step(tmp_path)

        await write_training_parameter_files_1_step(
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

        assert actual_list[0] == "output1/image1,fill1/image1\n"
        assert actual_list[1] == "output1/image2,fill1/image2\n"
        assert actual_list[2] == "output2/image1,fill2/image1\n"

        # 学習パラメータファイル確認
        from mbmmi.util.async_shutils import read

        file_data = await read(Path(str(self.ai_app_path.training_parameter_path())))
        assert (
            file_data
            == """[Common]
Iteration=500
GPU=8
IInputFileListPath={tmp_path}/training_data_list.csv
ILogPath={tmp_path}/log/training.log
OModelFilePath={tmp_path}/model_file/gen
OProgressFilePath=/tmp/aiapp/training_progress.txt
ProgressInterval=3
OMetricsFilePath=/tmp/aiapp/training_loss.txt
MetricsOutputInterval=4

""".replace("{tmp_path}", str(tmp_path))
        )

    @pytest.mark.anyio
    async def test_1_step_write_input_file_list_error(self, tmp_path, result_list):
        """write_training_parameter_files_1_step _write_input_file_list_1_step エラー"""
        await self.create_mock_1_step(tmp_path)
        os.makedirs(self.ai_app_path.input_file_list_path())
        with pytest.raises(IsADirectoryError):
            await write_training_parameter_files_1_step(
                self.gpu_id,
                self.ai_app_path,
                self.ai_app_tmp_path,
                self.engineer_parameter,
                self.user_parameter,
                result_list,
            )

    @pytest.mark.anyio
    async def test_1_step_write_training_parameter_error(self, tmp_path, result_list):
        """write_training_parameter_files_1_step _write_training_parameter エラー"""
        await self.create_mock_1_step(tmp_path)
        os.makedirs(self.ai_app_path.training_parameter_path())
        with pytest.raises(IsADirectoryError):
            await write_training_parameter_files_1_step(
                self.gpu_id,
                self.ai_app_path,
                self.ai_app_tmp_path,
                self.engineer_parameter,
                self.user_parameter,
                result_list,
            )

    async def create_mock_2_step(self, tmp_path):
        ai_app_dir = tmp_path / "aiapp"
        os.makedirs(ai_app_dir, exist_ok=True)
        self.ai_app_path = AiAppPath(tmp_path)

        self.engineer_parameter = EngineerParameter(
            should_use_2_step=True,
            crtbrt_area=1,
            crtbrt_th=2,
            capacity_limiter=CapacityLimiter(10),
            progress_interval=3,
            metrics_output_interval=4,
        )

    @pytest.mark.anyio
    async def test_2_step_success(self, tmp_path, result_list):
        """write_training_parameter_files_2_step 成功"""
        await self.create_mock_2_step(tmp_path)

        await write_training_parameter_files_2_step(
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

        # 3画像x4分割 = 12行
        assert len(actual_list) == 12
        assert (
            actual_list[0] == "division_dir1/image_prefix_0001.tif,"
            "division_dir1/image_prefix_0001_d.tif\n"
        )
        assert (
            actual_list[1] == "division_dir1/image_prefix_0002.tif,"
            "division_dir1/image_prefix_0002_d.tif\n"
        )
        assert (
            actual_list[2] == "division_dir1/image_prefix_0003.tif,"
            "division_dir1/image_prefix_0003_d.tif\n"
        )
        assert (
            actual_list[3] == "division_dir1/image_prefix_0004.tif,"
            "division_dir1/image_prefix_0004_d.tif\n"
        )
        # 2つ目以降の画像は先頭と末尾を確認
        assert (
            actual_list[4] == "division_dir2/image_prefix_0001.tif,"
            "division_dir2/image_prefix_0001_d.tif\n"
        )
        assert (
            actual_list[7] == "division_dir2/image_prefix_0004.tif,"
            "division_dir2/image_prefix_0004_d.tif\n"
        )
        assert (
            actual_list[8] == "division_dir3/image_prefix_0001.tif,"
            "division_dir3/image_prefix_0001_d.tif\n"
        )
        assert (
            actual_list[11] == "division_dir3/image_prefix_0004.tif,"
            "division_dir3/image_prefix_0004_d.tif\n"
        )

        # 学習パラメータファイル確認
        file_data = await read(Path(str(self.ai_app_path.training_parameter_path())))
        assert (
            file_data
            == """[Common]
Iteration=500
GPU=8
IInputFileListPath={tmp_path}/training_data_list.csv
ILogPath={tmp_path}/log/training.log
OModelFilePath={tmp_path}/model_file/gen
OProgressFilePath=/tmp/aiapp/training_progress.txt
ProgressInterval=3
OMetricsFilePath=/tmp/aiapp/training_loss.txt
MetricsOutputInterval=4

""".replace("{tmp_path}", str(tmp_path))
        )

    @pytest.mark.anyio
    async def test_2_step_write_input_file_list_error(self, tmp_path, result_list):
        """write_training_parameter_files_2_step _write_input_file_list_2_step エラー"""
        await self.create_mock_2_step(tmp_path)
        os.makedirs(self.ai_app_path.input_file_list_path())
        with pytest.raises(IsADirectoryError):
            await write_training_parameter_files_2_step(
                self.gpu_id,
                self.ai_app_path,
                self.ai_app_tmp_path,
                self.engineer_parameter,
                self.user_parameter,
                result_list,
            )

    @pytest.mark.anyio
    async def test_2_step_write_training_parameter_error(self, tmp_path, result_list):
        """write_training_parameter_files_2_step _write_training_parameter エラー"""
        await self.create_mock_2_step(tmp_path)
        os.makedirs(self.ai_app_path.training_parameter_path())
        with pytest.raises(IsADirectoryError):
            await write_training_parameter_files_2_step(
                self.gpu_id,
                self.ai_app_path,
                self.ai_app_tmp_path,
                self.engineer_parameter,
                self.user_parameter,
                result_list,
            )
