import os
from datetime import datetime
from pathlib import Path

import pytest

from aiapp.job.job import JobProcessState, TrainingJob
from aiapp.webapp.job import _prepare_output_images
from mbmmi.env import get_settings, init_settings


@pytest.mark.anyio
async def test_prepare_output_images(tmp_path, monkeypatch):
    init_settings()
    settings = get_settings()
    settings.training_data_dir = tmp_path / "data"
    model_path = tmp_path / "data" / "Model" / "D2D" / "model_1"
    src_path = model_path / "20000102030405"
    src_output_image_path = src_path / "output_image"
    src_file1_path = src_output_image_path / "file1"
    src_file2_path = src_output_image_path / "file2"
    os.makedirs(src_output_image_path, exist_ok=True)
    Path(src_path / "training_data_list.csv").write_text(
        f"{src_file1_path}\n{src_file2_path}\n"
    )
    os.symlink(src_path, model_path / "latest")
    Path.touch(src_file1_path)
    Path.touch(src_file2_path)
    dest_path = tmp_path / "data" / "tmp" / "Model" / "D2D" / "model_1" / "tmpdirectory"
    dest_output_image_path = dest_path / "output_image"

    job = TrainingJob(
        id=1,
        submit_date=datetime(2000, 1, 2, 3, 4, 5),
        execution_date=None,
        finish_prospect_date=None,
        training_type="D2D",
        model_name="model_1",
        generation_name="20000102030405",
        process_state=JobProcessState.LEARNING,
        progress=0,
        preprocess_total=10,
        work_dir=dest_path,
        process=None,
        gpu_id=0,
    )

    await _prepare_output_images(job)

    dest_file1_path = dest_output_image_path / "file1"
    dest_file2_path = dest_output_image_path / "file2"
    assert os.stat(dest_file1_path).st_nlink == 2
    assert os.stat(dest_file2_path).st_nlink == 2
    with open(dest_path / "training_data_list.csv") as f:
        line1 = f.readline().replace("\n", "")
        assert line1 == str(dest_file1_path)
        line2 = f.readline().replace("\n", "")
        assert line2 == str(dest_file2_path)
