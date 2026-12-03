import copy
import os
from datetime import datetime
from http import HTTPStatus
from pathlib import Path

import orjson
import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy import Connection

import aiapp.webapp.job as job
from aiapp.job.job import JobProcessState, TrainingJob
from aiapp.job.manager import JobManager
from aiapp.model.file_manager import ModelFileManager
from aiapp.model.path import TrainingDataPath
from aiapp.model.table import init_model_db
from aiapp.webapp.dependencies import (
    aget_settings,
)
from aiapp.webapp.main import app
from aiapp.webapp.model import set_model_file_manager
from aiapp.webapp.routers.api.trainings import get_image_id_list, write_param_files
from mbmmi.env import Settings, get_settings
from mbmmi.training.parameter.image_id_list import (
    ImageIdList,
    read_image_id_list_json,
)
from mbmmi.training.parameter.user import UserParameter, read_user_parameter_json

client = TestClient(app)

job_dict_info = {
    1: TrainingJob(
        id=1,
        submit_date=datetime(2020, 1, 2, 3, 4, 5),
        execution_date=None,
        finish_prospect_date=None,
        model_name="model1",
        training_type="D2D",
        generation_name="20200102030405",
        process_state=JobProcessState.QUEUED,
        progress=0.0,
        preprocess_total=100,
        work_dir="/tmp/work1",
        process=None,
        gpu_id=None,
    ),
    2: TrainingJob(
        id=2,
        submit_date=datetime(2021, 2, 3, 4, 5, 6),
        execution_date=datetime(2021, 2, 3, 4, 5, 7),
        finish_prospect_date=None,
        model_name="model2",
        training_type="D2D",
        generation_name="20200203040506",
        process_state=JobProcessState.CREATING_LEARNING_DATA,
        progress=20,
        preprocess_total=100,
        work_dir="/tmp/work2",
        process=None,
        gpu_id=0,
    ),
    3: TrainingJob(
        id=3,
        submit_date=datetime(2022, 3, 4, 5, 6, 7),
        execution_date=datetime(2022, 3, 4, 5, 6, 8),
        finish_prospect_date=datetime(2022, 3, 4, 5, 6, 9),
        model_name="model3",
        training_type="D2D",
        generation_name="20200304050607",
        process_state=JobProcessState.LEARNING,
        progress=87,
        preprocess_total=100,
        work_dir="/tmp/work3",
        process=None,
        gpu_id=0,
    ),
    4: TrainingJob(
        id=4,
        submit_date=datetime(2023, 4, 5, 6, 7, 8, 100),
        execution_date=datetime(2023, 4, 5, 6, 7, 9, 200),
        finish_prospect_date=datetime(2022, 4, 5, 6, 7, 10, 300),
        model_name="model4",
        training_type="D2D",
        generation_name="20200405060708",
        process_state=JobProcessState.UNKNOWN,
        progress=100,
        preprocess_total=100,
        work_dir="/tmp/work4",
        process=None,
        gpu_id=0,
    ),
}

# write_param_files / add 用テストデータ
training_post_info = {
    "trainingType": "D2D",
    "modelName": "model_name",
    "baseTrainingType": "D2D",
    "baseModelName": "test_model_name",
    "resultName": "test_result_name",
    "isSegmentationTraining": True,
    "trainingCountType": "Epoch",
    "segmentsTrainingCountType": "Iteration",
    "trainingCount": 4,
    "segmentsTrainingCount": 25,
    "clipLimit": 2,
    "blockSize": 256,
    "sigmaColor": 8,
    "sigmaSpace": 1,
    "ratio": 1.000,
    "numberOfSegments": 5,
    "dummyRatio": 1,
    "brightness": True,
    "blur": False,
    "zoom": False,
    "segmentation": True,
    "iteration": 500,
    "shadingCorrection": True,
    "shadingLevel": 3,
    "gaussFilter": True,
    "gaussFilterLevel": 3,
    "dyadic": True,
    "imageIdList": [],
}

training_post_info_error = {
    "trainingType": "",
    "modelName": "modelName",
    "baseTrainingType": "D2D",
    "baseModelName": "test_model_name",
    "resultName": "test_result_name",
    "isSegmentationTraining": True,
    "trainingCountType": "Epoch",
    "segmentsTrainingCountType": "Iteration",
    "trainingCount": 4,
    "segmentsTrainingCount": 25,
    "clipLimit": 2,
    "blockSize": 256,
    "sigmaColor": 8,
    "sigmaSpace": 1,
    "ratio": 1.000,
    "numberOfSegments": 5,
    "dummyRatio": 1,
    "brightness": True,
    "blur": False,
    "zoom": False,
    "segmentation": True,
    "iteration": 500,
    "shadingCorrection": True,
    "shadingLevel": 3,
    "gaussFilter": True,
    "gaussFilterLevel": 3,
    "dyadic": True,
    "imageIdList": [],
}


@pytest.fixture
def use_job_manager():
    job.set_job_manager(JobManager(4))


job_cancel_called = False

cancel_id = 3


def cancel_mock(self, id):
    assert id == cancel_id
    global job_cancel_called
    job_cancel_called = True


@pytest.fixture
def use_cancel_mock(monkeypatch):
    global job_cancel_called
    job_cancel_called = False
    monkeypatch.setattr("aiapp.job.manager.JobManager.cancel", cancel_mock)


def cancel_invalid_id_mock(self, id):
    global job_cancel_called
    job_cancel_called = True


@pytest.fixture
def use_cancel_invalid_id_mock(monkeypatch):
    global job_cancel_called
    job_cancel_called = False
    monkeypatch.setattr("aiapp.job.manager.JobManager.cancel", cancel_invalid_id_mock)


def cancel_error_mock(self, id):
    global job_cancel_called
    job_cancel_called = True
    raise OSError


@pytest.fixture
def use_cancel_error_mock(monkeypatch):
    global job_cancel_called
    job_cancel_called = False
    monkeypatch.setattr("aiapp.job.manager.JobManager.cancel", cancel_error_mock)


upsert_latest_link_called = False


async def upsert_latest_link_mock(self, latest_generation_path: str):
    assert latest_generation_path == job_dict_info[cancel_id].work_dir
    global upsert_latest_link_called
    upsert_latest_link_called = True


@pytest.fixture
def use_upsert_latest_link_mock(monkeypatch):
    global upsert_latest_link_called
    upsert_latest_link_called = False
    monkeypatch.setattr(
        "aiapp.model.file_manager.ModelFileManager.upsert_latest_link",
        upsert_latest_link_mock,
    )


async def upsert_latest_link_error_mock(self, latest_generation_path: str):
    raise OSError


@pytest.fixture
def use_upsert_latest_link_error_mock(monkeypatch):
    monkeypatch.setattr(
        "aiapp.model.file_manager.ModelFileManager.upsert_latest_link",
        upsert_latest_link_error_mock,
    )


def assert_job(actual_job):
    expected_job = job_dict_info[actual_job["id"]]
    assert actual_job["id"] == expected_job.id
    assert actual_job["processState"] == expected_job.process_state
    assert actual_job["jobType"] == "Create Model"
    assert actual_job["modelName"] == expected_job.model_name
    assert actual_job["submitDate"] == int(expected_job.submit_date.timestamp())
    assert actual_job["progress"] == expected_job.progress
    assert actual_job["executionDate"] == (
        int(expected_job.execution_date.timestamp())
        if expected_job.execution_date
        else None
    )
    assert actual_job["finishProspectDate"] == (
        int(expected_job.finish_prospect_date.timestamp())
        if expected_job.finish_prospect_date
        else None
    )


def test_search(use_job_manager):
    """search 成功"""
    job_manager = job.get_job_manager()
    job_manager.job_dict = copy.deepcopy(job_dict_info)

    response = client.get("/api/trainings")

    assert response.status_code == HTTPStatus.OK
    actual_response = response.json()
    assert actual_response["total"] == len(job_dict_info)
    assert len(actual_response["results"]) == len(job_dict_info)
    assert sorted([job["id"] for job in actual_response["results"]]) == sorted(
        job_dict_info.keys()
    )
    [assert_job(job) for job in actual_response["results"]]


def test_search_no_record(use_job_manager):
    """search レコードなし"""

    response = client.get("/api/trainings")

    assert response.status_code == HTTPStatus.OK
    actual_response = response.json()
    assert actual_response["total"] == 0
    assert len(actual_response["results"]) == 0


@pytest.mark.anyio
async def test_get_image_id_list_no_base_model(tmp_path):
    """imageIdリスト取得(ベースモデルなし)"""
    data_dir = tmp_path / "data"
    os.makedirs(data_dir, exist_ok=True)
    settings = Settings(
        data_dir=Path(data_dir),
    )
    post_info = {
        "baseTrainingType": "",
        "baseModelName": "",
        "resultName": "",
        "imageIdList": [1, 4, 7],
    }

    image_id_list = await get_image_id_list(post_info, settings)
    assert image_id_list == [1, 4, 7]


@pytest.mark.anyio
async def test_get_image_id_list_with_base_model(tmp_path):
    """imageIdリスト取得(ベースモデルあり)"""
    training_data_path = tmp_path / "data"
    base_model_path = (
        training_data_path
        / "Model"
        / "test_training_type"
        / "test_model_name"
        / "latest"
    )
    os.makedirs(base_model_path, exist_ok=True)
    base_image_id_list_path = base_model_path / "image_id_list.json"
    base_image_id_list_path.write_text(
        '{"result_name": "yyyymmdd_hhmmss_test_tool", "image_id_list": [2, 4, 5]}'
    )
    settings = Settings(training_data_dir=Path(training_data_path))
    post_info = {
        "baseTrainingType": "test_training_type",
        "baseModelName": "test_model_name",
        "resultName": "test_result_name",
        "imageIdList": [],
    }

    image_id_list = await get_image_id_list(post_info, settings)
    assert image_id_list == [2, 4, 5]


@pytest.mark.anyio
async def test_get_image_id_list_no_file(tmp_path):
    """imageIdリスト取得(ベースモデルあり,ファイルなし)"""
    training_data_path = tmp_path / "data"
    base_model_path = (
        training_data_path
        / "Model"
        / "test_training_type"
        / "test_model_name"
        / "latest"
    )
    os.makedirs(base_model_path, exist_ok=True)
    settings = Settings(training_data_dir=Path(training_data_path))
    post_info = {
        "baseTrainingType": "test_training_type",
        "baseModelName": "test_model_name",
        "resultName": "test_result_name",
        "imageIdList": [],
    }

    with pytest.raises(FileNotFoundError):
        await get_image_id_list(post_info, settings)


@pytest.mark.anyio
async def test_get_image_id_list_invalid_file(tmp_path):
    """imageIdリスト取得(ベースモデルあり, ファイル異常)"""
    training_data_path = tmp_path / "data"
    base_model_path = (
        training_data_path
        / "Model"
        / "test_training_type"
        / "test_model_name"
        / "latest"
    )
    os.makedirs(base_model_path, exist_ok=True)
    base_image_id_list_path = base_model_path / "image_id_list.json"
    base_image_id_list_path.write_text("invalid_format")
    settings = Settings(training_data_dir=Path(training_data_path))
    post_info = {
        "baseTrainingType": "test_training_type",
        "baseModelName": "test_model_name",
        "resultName": "test_result_name",
        "imageIdList": [],
    }

    with pytest.raises(orjson.JSONDecodeError):
        await get_image_id_list(post_info, settings)


@pytest.mark.anyio
async def test_write_param_files(tmp_path):
    """write_param_files"""
    data_dir = tmp_path / "data"
    training_dir = data_dir / "Training"

    training_model_dir = data_dir / "Model"
    generation_dir = data_dir / "Model" / "D2D" / "model_name" / "20000102030405"
    base_model_path = training_dir / "Model" / "D2D" / "test_model_name" / "latest"
    try:
        os.makedirs(training_dir, exist_ok=True)
        os.makedirs(training_model_dir, exist_ok=True)
        os.makedirs(generation_dir, exist_ok=True)
        os.makedirs(base_model_path, exist_ok=True)

        base_image_id_list_path = base_model_path / "image_id_list.json"
        base_image_id_list_path.write_text(
            '{"result_name": "yyyymmdd_hhmmss_test_tool", "image_id_list": [2, 4, 5]}'
        )

        settings = Settings(
            data_dir=Path(data_dir), training_data_dir=Path(training_dir)
        )

        [user_parameter_json_path, image_id_list_json_path] = await write_param_files(
            training_post_info, generation_dir, settings
        )

        assert user_parameter_json_path == generation_dir / "user_param.json"
        user_parameter = await read_user_parameter_json(user_parameter_json_path)
        assert user_parameter == UserParameter(
            training_type="D2D",
            model_name="model_name",
            result_name="test_result_name",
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
            ratio=1.000,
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

        assert image_id_list_json_path == generation_dir / "image_id_list.json"
        image_id_list = await read_image_id_list_json(image_id_list_json_path)
        assert image_id_list == ImageIdList(
            result_name="test_result_name", image_id_list=[2, 4, 5]
        )

    finally:
        app.dependency_overrides = {}


@pytest.mark.anyio
async def test_write_param_files_error(tmp_path):
    """write_param_files エラー"""
    data_dir = tmp_path / "data"
    generation_dir = (
        data_dir / "tmp" / "Model" / "D2D" / "model_name" / "20000102030405"
    )
    try:
        os.makedirs(data_dir, exist_ok=True)
        settings = Settings(
            data_dir=Path(data_dir),
        )
        # TrainingTypeがないため、エラーになる
        with pytest.raises(ValidationError):
            await write_param_files(training_post_info_error, generation_dir, settings)

    finally:
        app.dependency_overrides = {}


def test_add_training(tmp_path, use_job_manager, monkeypatch):
    """add_training 成功"""
    try:
        data_dir = tmp_path / "data"
        training_dir = data_dir / "Training"
        training_data_path = TrainingDataPath(training_dir)
        app.dependency_overrides[aget_settings] = lambda: Settings(
            data_dir=Path(data_dir),
            training_data_dir=Path(training_dir),
        )
        settings = get_settings()
        settings.training_data_dir = training_dir
        os.makedirs(settings.training_data_dir, exist_ok=True)
        expected_work_dir = str(
            training_dir / "Model" / "D2D" / "model_name" / "20000102030405"
        )

        async def get_deleting_model_all_from_file_mock(_):
            return []

        monkeypatch.setattr(
            "aiapp.model.file_manager.ModelFileManager.get_deleting_model_all_from_file",
            get_deleting_model_all_from_file_mock,
        )

        async def make_generation_dir_mock(self, training_type, model_name, base_date):
            assert training_type == "D2D"
            assert model_name == "model_name"
            assert before_date <= base_date <= datetime.now()
            return "20000102030405", str(
                training_dir / "Model" / "D2D" / "model_name" / "20000102030405"
            )

        monkeypatch.setattr(
            "aiapp.model.file_manager.ModelFileManager.make_generation_dir",
            make_generation_dir_mock,
        )

        async def write_param_files_mock(post_param, generation_dir, settings):
            assert post_param == training_post_info
            assert generation_dir == expected_work_dir
            assert isinstance(settings, Settings) is True

        monkeypatch.setattr(
            "aiapp.webapp.routers.api.trainings.write_param_files",
            write_param_files_mock,
        )

        async def add_model_mock(conn, generation_dir):
            assert isinstance(conn, Connection) is True
            assert generation_dir == expected_work_dir

        monkeypatch.setattr("aiapp.model.table.add_model", add_model_mock)

        async def add_mock(
            self, training_type, model_name, generation_name, work_dir, submit_date
        ):
            assert training_type == "D2D"
            assert model_name == "model_name"
            assert generation_name == "20000102030405"
            assert work_dir == expected_work_dir
            assert before_date <= submit_date <= datetime.now()

        monkeypatch.setattr("aiapp.job.manager.JobManager.add", add_mock)

        # settings.result_path = lambda result_name: tmp_path / "Result" / result_name
        init_model_db(settings)
        set_model_file_manager(ModelFileManager(training_data_path))

        before_date = datetime.now()
        response = client.post("/api/trainings", json=training_post_info)

        # 正常応答
        assert response.status_code == HTTPStatus.OK
        assert len(response.text) > 0
        response_json = response.json()
        assert response_json["status"] == "OK"
        assert response_json["details"] == "Add Training Queue. [model_name]"

    finally:
        app.dependency_overrides = {}


def test_add_training_deleting(tmp_path, use_job_manager, monkeypatch):
    """add_training 削除中モデルは学習開始できないこと"""
    try:
        data_dir = tmp_path / "data"
        training_dir = data_dir / "Training"
        training_data_path = TrainingDataPath(training_dir)
        app.dependency_overrides[aget_settings] = lambda: Settings(
            data_dir=Path(data_dir),
            training_data_dir=Path(training_dir),
        )
        settings = get_settings()
        settings.training_data_dir = training_dir
        os.makedirs(settings.training_data_dir, exist_ok=True)
        init_model_db(settings)
        set_model_file_manager(ModelFileManager(training_data_path))

        async def get_deleting_model_all_from_file_mock(_):
            return ["model_name"]

        monkeypatch.setattr(
            "aiapp.model.file_manager.ModelFileManager.get_deleting_model_all_from_file",
            get_deleting_model_all_from_file_mock,
        )

        os.makedirs(training_dir, exist_ok=True)

        response = client.post("/api/trainings", json=training_post_info)

        # 削除不可応答
        assert response.status_code == HTTPStatus.FORBIDDEN

    finally:
        app.dependency_overrides = {}


def test_add_training_no_file(tmp_path, use_job_manager):
    """add_training 失敗"""
    try:
        data_dir = tmp_path / "data"
        training_dir = data_dir / "Training"
        app.dependency_overrides[aget_settings] = lambda: Settings(
            data_dir=Path(data_dir),
            training_data_dir=Path(training_dir),
        )
        os.makedirs(training_dir, exist_ok=True)

        response = client.post("/api/trainings", json=training_post_info)

        # エラー応答
        assert response.status_code == HTTPStatus.INTERNAL_SERVER_ERROR

    finally:
        app.dependency_overrides = {}


def test_cancel_training(
    tmp_path, monkeypatch, use_job_manager, use_cancel_mock, use_upsert_latest_link_mock
):
    """cancel training 成功"""
    training_dir = tmp_path / "Training"
    training_data_path = TrainingDataPath(training_dir)
    os.makedirs(training_dir, exist_ok=True)
    set_model_file_manager(ModelFileManager(training_data_path))

    job_manager = job.get_job_manager()
    job_manager.job_dict = copy.deepcopy(job_dict_info)

    model_cancel_called = False

    async def set_to_cancel_mock(self, model_name, generation_name, work_dir):
        assert model_name == job_dict_info[cancel_id].model_name
        assert generation_name == job_dict_info[cancel_id].generation_name
        assert work_dir == job_dict_info[cancel_id].work_dir
        nonlocal model_cancel_called
        model_cancel_called = True

    monkeypatch.setattr(
        "aiapp.model.file_manager.ModelFileManager.set_to_cancel", set_to_cancel_mock
    )

    response = client.post(f"/api/trainings/{cancel_id}/cancel")

    assert response.status_code == HTTPStatus.OK
    actual_response = response.json()
    assert actual_response["status"] == "OK"
    assert (
        actual_response["details"]
        == f"Cancel Training Queue. [{job_dict_info[cancel_id].model_name}]"
    )

    # JobManager, ModelFileManagerのcancelがコールされたことを確認
    assert job_cancel_called is True
    assert model_cancel_called is True

    assert upsert_latest_link_called is True


def test_cancel_training_latest_link_error(
    monkeypatch, use_job_manager, use_cancel_mock, use_upsert_latest_link_error_mock
):
    """cancel training latestリンク作成エラー"""
    job_manager = job.get_job_manager()
    job_manager.job_dict = copy.deepcopy(job_dict_info)

    model_cancel_called = False

    async def set_to_cancel_mock(self, model_name, generation_name, work_dir):
        nonlocal model_cancel_called
        model_cancel_called = True

    monkeypatch.setattr(
        "aiapp.model.file_manager.ModelFileManager.set_to_cancel", set_to_cancel_mock
    )

    response = client.post(f"/api/trainings/{cancel_id}/cancel")

    assert job_cancel_called is True
    assert model_cancel_called is True

    assert upsert_latest_link_called is True

    assert response.status_code == HTTPStatus.INTERNAL_SERVER_ERROR


def test_cancel_training_no_id(
    monkeypatch,
    use_job_manager,
    use_cancel_invalid_id_mock,
    use_upsert_latest_link_mock,
):
    """cancel training 存在しないジョブid"""
    job_manager = job.get_job_manager()
    job_manager.job_dict = copy.deepcopy(job_dict_info)

    model_cancel_called = False

    async def set_to_cancel_mock(self, model_name, generation_name, work_dir):
        nonlocal model_cancel_called
        model_cancel_called = True

    monkeypatch.setattr(
        "aiapp.model.file_manager.ModelFileManager.set_to_cancel", set_to_cancel_mock
    )

    # 存在しないidを指定
    response = client.post("/api/trainings/33/cancel")

    assert job_cancel_called is True
    assert model_cancel_called is False
    assert upsert_latest_link_called is False
    assert response.status_code == HTTPStatus.OK
    actual_response = response.json()
    assert actual_response["status"] == "OK"
    assert actual_response["details"] == "Cancel Training Queue. []"


def test_cancel_training_error(
    monkeypatch, use_job_manager, use_cancel_error_mock, use_upsert_latest_link_mock
):
    """cancel training エラー"""
    job_manager = job.get_job_manager()
    job_manager.job_dict = copy.deepcopy(job_dict_info)

    response = client.post("/api/trainings/3/cancel")

    assert job_cancel_called is True
    assert response.status_code == HTTPStatus.INTERNAL_SERVER_ERROR
