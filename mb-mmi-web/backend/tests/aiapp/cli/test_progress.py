import os
from datetime import datetime
from typing import ClassVar

import pytest
from aiapp.cli.progress import (
    CliProgressStatus,
    FlowNo,
    count_files,
    get_progress_info,
    get_training_progress_state,
    is_preprocessing,
    is_training,
    read_cli_progress_file,
    write_cli_progress_file,
)
from mbmmi.training.job_info import JobProcessState


@pytest.mark.parametrize(
    ("status", "expected"),
    [
        (CliProgressStatus.UNKNOWN, False),
        (CliProgressStatus.PREPROCESSING, True),
        (CliProgressStatus.PREPROCESSING_1ST, True),
        (CliProgressStatus.PREPROCESSING_2ND, True),
        (CliProgressStatus.TRAINING, False),
        (CliProgressStatus.TRAINING_1ST, False),
        (CliProgressStatus.TRAINING_2ND, False),
        (CliProgressStatus.TRAINING_SEGMENTATION, False),
        (CliProgressStatus.COMPLETED, False),
    ],
)
def test_is_preprocessing(status, expected):
    """is_preprocessing 確認"""
    assert is_preprocessing(status) is expected


@pytest.mark.parametrize(
    ("status", "expected"),
    [
        (CliProgressStatus.UNKNOWN, False),
        (CliProgressStatus.PREPROCESSING, False),
        (CliProgressStatus.PREPROCESSING_1ST, False),
        (CliProgressStatus.PREPROCESSING_2ND, False),
        (CliProgressStatus.TRAINING, True),
        (CliProgressStatus.TRAINING_1ST, True),
        (CliProgressStatus.TRAINING_2ND, True),
        (CliProgressStatus.TRAINING_SEGMENTATION, True),
        (CliProgressStatus.COMPLETED, False),
    ],
)
def test_is_training(status, expected):
    """is_training 確認"""
    assert is_training(status) is expected


@pytest.mark.anyio
async def test_read_cli_progress_file(tmp_path):
    """read_cli_progress_file 正常"""
    file_path = tmp_path / "progress.txt"
    file_path.write_text("D2DB_2_STEP TRAINING_2ND\n")

    flow_no, cli_progress_status = await read_cli_progress_file(file_path)

    assert flow_no == FlowNo.D2DB_2_STEP
    assert cli_progress_status == CliProgressStatus.TRAINING_2ND


@pytest.mark.anyio
async def test_read_cli_progress_file_error(tmp_path):
    """read_cli_progress_file エラー"""
    file_path = tmp_path / "progress.txt"

    with pytest.raises(FileNotFoundError):
        await read_cli_progress_file(file_path)


@pytest.mark.anyio
async def test_write_cli_progress_file(tmp_path):
    """write_cli_progress_file 正常"""
    expected_flow_no = FlowNo.D2D
    expected_status = CliProgressStatus.PREPROCESSING
    file_path = tmp_path / "progress.txt"

    await write_cli_progress_file(expected_flow_no, expected_status, file_path)

    # 書き込まれた内容を直接確認
    content = file_path.read_text()
    assert content == "D2D PREPROCESSING\n"

    # read_cli_progress_file() でも読み込めることを確認
    actual_flow_no, actual_status = await read_cli_progress_file(file_path)
    assert expected_flow_no == actual_flow_no
    assert expected_status == actual_status


@pytest.mark.anyio
async def test_write_cli_progress_file_error(tmp_path):
    """write_cli_progress_file エラー"""
    expected_flow_no = FlowNo.D2D
    expected_status = CliProgressStatus.PREPROCESSING
    file_path = tmp_path / "progress.txt"
    os.makedirs(file_path, exist_ok=True)

    with pytest.raises(IsADirectoryError):
        await write_cli_progress_file(expected_flow_no, expected_status, file_path)


class TestCountFiles:
    test_files: ClassVar[list[list[str]]] = [
        ["", "file1_0001.tif"],
        ["", "file1_0002.tif"],
        ["", "file1_0003.tif"],
        ["", "file1_0004.tif"],
        ["", "file1_0005.tif"],
        ["", "file2_0001.tif"],
        ["", "file3_0001.jpg"],
        ["dir1", "file4_0001.tif"],
        ["dir2", "file5_0001.tif"],
        ["dir2", "file5_0002.tif"],
        ["dir3", "file6_0001.jpg"],
    ]

    @pytest.fixture
    def generate_test_files(self, tmp_path):
        """テストケース用のファイルを作成するフィクスチャ"""
        for file_name in TestCountFiles.test_files:
            if file_name[0]:
                os.makedirs(tmp_path / file_name[0], exist_ok=True)
            file_path = os.path.join(tmp_path, file_name[0], file_name[1])
            with open(file_path, "w") as f:
                f.write("test")
        return

    @pytest.mark.anyio
    async def test_count_files(self, tmp_path, generate_test_files):
        """count_files 全TIFファイルをカウント"""
        file_count = await count_files(tmp_path)
        assert file_count == 9

    @pytest.mark.anyio
    async def test_count_files_d2db_2_step(self, tmp_path, generate_test_files):
        """count_files 分割画像の1番目のみカウント"""
        file_count = await count_files(tmp_path, ".*0001\\.tif")
        assert file_count == 4


@pytest.mark.anyio
async def test_get_training_progress_file(tmp_path):
    """get_training_progress_file ファイル読み込み確認"""
    expected_done = 24
    expected_total = 100
    iter_total = 1000
    iter_done = 200
    elapsed_sec = 15
    execute_date = datetime(2000, 1, 2, 3, 4, 5)
    # 実行から75(=15*1000/200)秒後
    expected_finish_prospect_date = datetime(2000, 1, 2, 3, 5, 20)
    config_file_path = tmp_path / "training_config_prm.ini"
    progress_file_path = tmp_path / "training_progress.txt"
    metrics_file_path = tmp_path / "training_loss.txt"
    config_file_path.write_text(
        "[Common]\n"
        f"Iteration={iter_total}\n"
        f"OProgressFilePath={progress_file_path}\n"
        f"OMetricsFilePath={metrics_file_path}\n"
    )
    progress_file_path.write_text(f"{expected_done} {expected_total}")
    metrics_file_path.write_text(f"1 0 10\n{iter_done} 1 {elapsed_sec}\n")

    (
        actual_done,
        actual_total,
        actual_finish_prospect_date,
    ) = await get_training_progress_state(config_file_path, execute_date)

    assert actual_done == expected_done
    assert actual_total == expected_total
    assert actual_finish_prospect_date == expected_finish_prospect_date


@pytest.mark.anyio
async def test_get_training_progress_file_no_param_file(tmp_path):
    """get_training_progress_file 学習パラメータファイルなし"""
    config_file_path = tmp_path / "training_config_prm.ini"

    (
        actual_done,
        actual_total,
        actual_finish_prospect_date,
    ) = await get_training_progress_state(
        config_file_path, datetime(2000, 1, 2, 3, 4, 5)
    )
    assert actual_done == 0
    assert actual_total == 1
    assert actual_finish_prospect_date is None


@pytest.mark.anyio
async def test_get_training_progress_file_no_progress_file(tmp_path):
    """get_training_progress_file 学習進捗ファイルなし"""
    config_file_path = tmp_path / "training_config_prm.ini"
    progress_file_path = tmp_path / "training_progress.txt"
    config_file_path.write_text(f"[Common]\nOProgressFilePath={progress_file_path}")

    (
        actual_done,
        actual_total,
        actual_finish_prospect_date,
    ) = await get_training_progress_state(
        config_file_path, datetime(2000, 1, 2, 3, 4, 5)
    )
    assert actual_done == 0
    assert actual_total == 1
    assert actual_finish_prospect_date is None


@pytest.mark.anyio
async def test_get_training_progress_file_no_metrics_file(tmp_path):
    """get_training_progress_file 学習ロス値ファイルなし"""
    expected_done = 24
    expected_total = 100
    iter_total = 1000
    config_file_path = tmp_path / "training_config_prm.ini"
    progress_file_path = tmp_path / "training_progress.txt"
    metrics_file_path = tmp_path / "training_loss.txt"
    config_file_path.write_text(
        "[Common]\n"
        f"Iteration={iter_total}\n"
        f"OProgressFilePath={progress_file_path}\n"
        f"OMetricsFilePath={metrics_file_path}\n"
    )
    progress_file_path.write_text(f"{expected_done} {expected_total}")

    (
        actual_done,
        actual_total,
        actual_finish_prospect_date,
    ) = await get_training_progress_state(
        config_file_path, datetime(2000, 1, 2, 3, 4, 5)
    )
    assert actual_done == expected_done
    assert actual_total == expected_total
    assert actual_finish_prospect_date is None


@pytest.mark.parametrize(
    ("flow_no", "cli_progress_status", "expected"),
    [
        (
            FlowNo.D2DB,
            CliProgressStatus.PREPROCESSING,
            (JobProcessState.CREATING_LEARNING_DATA, 0, 0.5),
        ),
        (
            FlowNo.D2DB,
            CliProgressStatus.TRAINING,
            (JobProcessState.LEARNING, 0.5, 1),
        ),
        (
            FlowNo.D2DB_2_STEP,
            CliProgressStatus.PREPROCESSING_1ST,
            (JobProcessState.CREATING_LEARNING_DATA, 0, 0.25),
        ),
        (
            FlowNo.D2DB_2_STEP,
            CliProgressStatus.TRAINING_1ST,
            (JobProcessState.CREATING_LEARNING_DATA, 0.25, 0.5),
        ),
        (
            FlowNo.D2DB_2_STEP,
            CliProgressStatus.PREPROCESSING_2ND,
            (JobProcessState.CREATING_LEARNING_DATA, 0.5, 0.75),
        ),
        (
            FlowNo.D2DB_2_STEP,
            CliProgressStatus.TRAINING_2ND,
            (JobProcessState.LEARNING, 0.75, 1),
        ),
        (
            FlowNo.D2D,
            CliProgressStatus.PREPROCESSING,
            (JobProcessState.CREATING_LEARNING_DATA, 0, 0.5),
        ),
        (
            FlowNo.D2D,
            CliProgressStatus.TRAINING,
            (JobProcessState.LEARNING, 0.5, 1),
        ),
        (
            FlowNo.D2D_SEGMENTATION,
            CliProgressStatus.PREPROCESSING,
            (JobProcessState.CREATING_LEARNING_DATA, 0, 0.5),
        ),
        (
            FlowNo.D2D_SEGMENTATION,
            CliProgressStatus.TRAINING,
            (JobProcessState.CREATING_LEARNING_DATA, 0.5, 0.75),
        ),
        (
            FlowNo.D2D_SEGMENTATION,
            CliProgressStatus.TRAINING_SEGMENTATION,
            (JobProcessState.LEARNING, 0.75, 1),
        ),
        (
            FlowNo.RE_TRAIN_SEGMENTATION,
            CliProgressStatus.TRAINING_SEGMENTATION,
            (JobProcessState.LEARNING, 0, 1),
        ),
    ],
)
def test_get_progress_info(flow_no, cli_progress_status, expected):
    """get_progress_info 確認"""
    actual = get_progress_info(flow_no, cli_progress_status)
    assert actual == expected


def test_get_progress_info_key_error():
    """get_progress_info 不正な引数を指定"""
    # 学習種類が不正
    with pytest.raises(KeyError):
        get_progress_info(FlowNo.NO_FLOW, CliProgressStatus.TRAINING)

    # 実行中処理が不正
    with pytest.raises(KeyError):
        get_progress_info(FlowNo.D2DB, CliProgressStatus.TRAINING_SEGMENTATION)
