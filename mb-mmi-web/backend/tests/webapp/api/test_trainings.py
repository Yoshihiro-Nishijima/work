import copy
from http import HTTPStatus
from typing import TypedDict

import httpx
import orjson
from fastapi.testclient import TestClient
from mbmmi.env import get_settings
from webapp.main import app
from webapp.routers.api.trainings import (
    TrainingProcessMonitorInfo,
    TrainingType,
)

client = TestClient(app)


# テストデータ作成のため、aiapp/webapp/routers/api/trainings.py よりコピー
class TrainingJobInfo(TypedDict):
    """TrainingJob情報"""

    id: int
    processState: int
    jobType: str
    modelName: str
    submitDate: int
    progress: float
    executionDate: int | None
    finishProspectDate: int | None


# TODO 現状はダミーデータを返すだけなので成功パターンのみ

models = {
    "total": 2,
    "trainings": [
        {
            "modelName": "model_00001",
            "generationName": "20200102030406",
            "type": "D2D",
            "executionDate": 1577901846,
            "dirPath": "/tmp/data/Model/D2D/model_00001/20200102030406",
            "lock": 0,
            "status": 0,
            "jobType": "Trainable D2D",
            "processTime": 0,
            "error": None,
            "imageNum": 10,
            "recipe": "ev-5-T-D2D",
            "resultName": "yyyymmdd_hhmmss_test_tool",
        },
        {
            "modelName": "model_00002",
            "generationName": "20200102030407",
            "type": "D2D",
            "executionDate": 1577901847,
            "dirPath": "/tmp/data/Model/D2D/model_00002/20200102030407",
            "lock": 0,
            "status": 0,
            "jobType": "Trainable D2D",
            "processTime": 0,
            "error": None,
            "imageNum": 10,
            "recipe": "ev-5-T-D2D",
            "resultName": "yyyymmdd_hhmmss_test_tool",
        },
    ],
}

user_param_json = """{
        "training_type": "D2D",
        "model_name": "model_name",
        "result_name": "yyyymmdd_hhmmss_test_tool",
        "is_segmentation_training": true,
        "is_re_training": false,
        "training_count_type": "Epoch",
        "segments_training_count_type": "Iteration",
        "training_count": 1,
        "segments_training_count": 2,
        "clip_limit": 3,
        "block_size": 4,
        "sigma_color": 5,
        "sigma_space": 6,
        "ratio": 7.1,
        "number_of_segments": 8,
        "dummy_ratio": 9,
        "brightness": true,
        "blur": false,
        "zoom": true,
        "segmentation": true,
        "iteration": 10,
        "shading_correction": false,
        "shading_level": 11,
        "gauss_filter": true,
        "gauss_filter_level": 12,
        "dyadic": false
    }"""


# search_trainings 成功
def test_search_trainings(monkeypatch):
    search_param = {
        "start": 0,
        "limit": 10000,
        "filter": {
            "items": [
                {"field": "imageNum", "operator": "=", "value": 10},
            ],
            "logicOperator": "and",
        },
        "sort": [],
    }

    def post_mock(url, json):
        settings = get_settings()
        assert url == f"{settings.training_api_origin}/api/models/D2D/search"
        assert json == search_param
        return httpx.Response(status_code=HTTPStatus.OK, json=models)

    monkeypatch.setattr("httpx.post", post_mock)

    response = client.post("/api/trainings/models/D2D/search", json=search_param)

    # 正常応答
    assert response.status_code == HTTPStatus.OK
    # ダミーデータが取得できること(2件) ※ latestだけ取得するので3件でなく2件
    text_json = orjson.loads(response.text)
    assert text_json["total"] == 2
    assert text_json["trainings"][0]["executionDate"] == 1577901846
    assert text_json["trainings"][1]["executionDate"] == 1577901847


# search_trainings 結果無
def test_search_trainings_none(monkeypatch):
    search_param = {
        "start": 0,
        "limit": 100,
    }

    def post_mock(url, json):
        settings = get_settings()
        assert url == f"{settings.training_api_origin}/api/models/D2D/search"
        return httpx.Response(
            status_code=HTTPStatus.OK, json={"total": 0, "trainings": []}
        )

    monkeypatch.setattr("httpx.post", post_mock)

    response = client.post("/api/trainings/models/D2D/search", json=search_param)

    # 正常応答
    assert response.status_code == HTTPStatus.OK
    text_json = orjson.loads(response.text)
    assert text_json["total"] == 0
    assert text_json["trainings"] == []


def test_search_trainings_error(monkeypatch):
    """学習APIでエラー発生"""
    search_param = {
        "start": 0,
        "limit": 100,
    }

    def post_mock(url, json):
        settings = get_settings()
        assert url == f"{settings.training_api_origin}/api/models/D2D/search"
        return httpx.Response(status_code=HTTPStatus.INTERNAL_SERVER_ERROR)

    monkeypatch.setattr("httpx.post", post_mock)

    response = client.post("/api/trainings/models/D2D/search", json=search_param)

    assert response.status_code == HTTPStatus.INTERNAL_SERVER_ERROR
    assert response.text == "Searching models failed."


# get_params 成功
def test_get_params(monkeypatch):
    training_type = TrainingType.D2D
    model_name = "test_model"

    def get_mock(url):
        settings = get_settings()
        assert (
            url == f"{settings.training_api_origin}/api"
            f"/models/params/{training_type}/{model_name}"
        )
        return httpx.Response(status_code=HTTPStatus.OK, json=user_param_json)

    monkeypatch.setattr("httpx.get", get_mock)

    response = client.get(f"/api/trainings/{training_type}/{model_name}")

    # 正常応答
    assert response.status_code == HTTPStatus.OK
    assert response.json() == user_param_json


# get_params 該当なし
def test_get_params_notfound(monkeypatch):
    training_type = TrainingType.D2D
    model_name = "test_model"

    def get_mock(url):
        settings = get_settings()
        assert (
            url == f"{settings.training_api_origin}/api"
            f"/models/params/{training_type}/{model_name}"
        )
        return httpx.Response(status_code=HTTPStatus.NOT_FOUND)

    monkeypatch.setattr("httpx.get", get_mock)

    response = client.get(f"/api/trainings/{training_type}/{model_name}")

    # 404応答
    assert response.status_code == HTTPStatus.NOT_FOUND


# get_selected_sfovs 成功
def test_get_selected_sfovs(monkeypatch):
    training_type = TrainingType.D2D
    model_name = "test_model"
    expect_image_id_list = [1, 5, 10, 22]

    def get_mock(url):
        settings = get_settings()
        assert (
            url == f"{settings.training_api_origin}/api"
            f"/models/{training_type}/{model_name}/selected-sfovs"
        )
        return httpx.Response(status_code=HTTPStatus.OK, json=expect_image_id_list)

    monkeypatch.setattr("httpx.get", get_mock)

    response = client.get(f"/api/trainings/{training_type}/{model_name}/selected-sfovs")

    # 正常応答
    assert response.status_code == HTTPStatus.OK
    # ダミーデータが取得できること
    assert response.json() == expect_image_id_list


# get_selected_sfovs 成功(学習APIサーバエラー)
def test_get_selected_sfovs_aiapi_error(monkeypatch):
    training_type = TrainingType.D2D
    model_name = "test_model"

    def get_mock(url):
        settings = get_settings()
        assert (
            url == f"{settings.training_api_origin}/api"
            f"/models/{training_type}/{model_name}/selected-sfovs"
        )
        return httpx.Response(status_code=HTTPStatus.INTERNAL_SERVER_ERROR)

    monkeypatch.setattr("httpx.get", get_mock)

    response = client.get(f"/api/trainings/{training_type}/{model_name}/selected-sfovs")

    # 正常応答
    assert response.status_code == HTTPStatus.INTERNAL_SERVER_ERROR


# get_selected_sfovs  失敗(TrainingType不正)
def test_get_selected_sfovs_invalid_training_type():
    training_type = "Camera"
    model_name = "test_model"

    response = client.get(f"/api/trainings/{training_type}/{model_name}/selected-sfovs")

    # 不正リクエスト応答
    assert response.status_code == HTTPStatus.UNPROCESSABLE_ENTITY


# delete_trainable_model 成功
def test_delete_trainable_model():
    training_type = TrainingType.D2D
    model_name = "test_model"

    response = client.delete(f"/api/trainings/{training_type}/{model_name}")

    # 正常応答
    assert response.status_code == HTTPStatus.OK


# model_delete  失敗(TrainingType不正)
def test_delete_trainable_model_invalid_training_type():
    training_type = "Camera"
    model_name = "test_model"

    response = client.delete(f"/api/trainings/{training_type}/{model_name}")

    # 不正リクエスト応答
    assert response.status_code == HTTPStatus.UNPROCESSABLE_ENTITY


training_job_list = [
    TrainingJobInfo(
        id=1,
        processState=2,
        jobType="JobType",
        modelName="model1",
        submitDate=1000,
        progress=20,
        executionDate=2000,
        finishProspectDate=None,
    ),
    TrainingJobInfo(
        id=2,
        processState=3,
        jobType="JobType",
        modelName="model2",
        submitDate=1000,
        progress=30,
        executionDate=1000,
        finishProspectDate=2000,
    ),
    TrainingJobInfo(
        id=3,
        processState=1,
        jobType="JobType",
        modelName="model3",
        submitDate=1000,
        progress=40,
        executionDate=None,
        finishProspectDate=None,
    ),
    TrainingJobInfo(
        id=4,
        processState=1,
        jobType="JobType",
        modelName="model4",
        submitDate=1000,
        progress=50,
        executionDate=2000,
        finishProspectDate=None,
    ),
    TrainingJobInfo(
        id=5,
        processState=4,
        jobType="JobType",
        modelName="model5",
        submitDate=1000,
        progress=50,
        executionDate=2000,
        finishProspectDate=None,
    ),
]

process_monitor_list = [
    TrainingProcessMonitorInfo(
        id=1,
        status="Running",
        processState="Create Learning Data",
        jobType="JobType",
        modelName="model1",
        submitDate=1000,
        progress=20,
        executionDate=2000,
        finishProspectDate=None,
    ),
    TrainingProcessMonitorInfo(
        id=2,
        status="Running",
        processState="Learning",
        jobType="JobType",
        modelName="model2",
        submitDate=1000,
        progress=30,
        executionDate=1000,
        finishProspectDate=2000,
    ),
    TrainingProcessMonitorInfo(
        id=3,
        status="Queued",
        processState="",
        jobType="JobType",
        modelName="model3",
        submitDate=1000,
        progress=40,
        executionDate=None,
        finishProspectDate=None,
    ),
    TrainingProcessMonitorInfo(
        id=4,
        status="Queued",
        processState="",
        jobType="JobType",
        modelName="model4",
        submitDate=1000,
        progress=50,
        executionDate=2000,
        finishProspectDate=None,
    ),
]


def assert_process_monitor(actual_job, expected_job):
    assert actual_job["id"] == expected_job["id"]
    assert actual_job["status"] == expected_job["status"]
    assert actual_job["processState"] == expected_job["processState"]
    assert actual_job["jobType"] == expected_job["jobType"]
    assert actual_job["modelName"] == expected_job["modelName"]
    assert actual_job["submitDate"] == expected_job["submitDate"]
    assert actual_job["progress"] == expected_job["progress"]
    assert actual_job["executionDate"] == expected_job["executionDate"]
    assert actual_job["finishProspectDate"] == expected_job["finishProspectDate"]


def test_search_jobs(monkeypatch):
    """search_jobs ソートなし 成功"""

    def get_mock(url):
        settings = get_settings()
        assert url == f"{settings.training_api_origin}/api/trainings"
        return httpx.Response(
            status_code=HTTPStatus.OK,
            json={
                "total": f"{len(training_job_list)}",
                "results": training_job_list,
            },
        )

    monkeypatch.setattr("httpx.get", get_mock)

    search_json = {
        "start": 0,
        "limit": 100,
    }
    response = client.post("/api/trainings/job/search", json=search_json)

    assert response.status_code == HTTPStatus.OK
    actual_json = response.json()
    assert actual_json["total"] == 4
    [
        assert_process_monitor(actual_json["results"][idx], process_monitor_list[idx])
        for idx in range(len(process_monitor_list))
    ]


def test_search_jobs_sort(monkeypatch):
    """search_jobs ソートあり 成功"""

    def get_mock(url):
        settings = get_settings()
        assert url == f"{settings.training_api_origin}/api/trainings"
        return httpx.Response(
            status_code=HTTPStatus.OK,
            json={
                "total": f"{len(training_job_list)}",
                "results": training_job_list,
            },
        )

    monkeypatch.setattr("httpx.get", get_mock)

    search_json = {
        "start": 0,
        "limit": 100,
        "sort": [
            {"field": "executionDate", "direction": "asc"},
            {"field": "id", "direction": "desc"},
        ],
    }
    response = client.post("/api/trainings/job/search", json=search_json)

    assert response.status_code == HTTPStatus.OK
    actual_json = response.json()
    assert actual_json["total"] == 4
    assert actual_json["results"][0]["id"] == 3
    assert actual_json["results"][1]["id"] == 2
    assert actual_json["results"][2]["id"] == 4
    assert actual_json["results"][3]["id"] == 1


def test_search_jobs_error(monkeypatch):
    """search_jobs 失敗"""

    def get_mock(url):
        settings = get_settings()
        assert url == f"{settings.training_api_origin}/api/trainings"
        return httpx.Response(
            status_code=HTTPStatus.INTERNAL_SERVER_ERROR,
            text="Canceling training jobs failed.",
        )

    monkeypatch.setattr("httpx.get", get_mock)

    search_json = {
        "start": 0,
        "limit": 100,
    }
    response = client.post("/api/trainings/job/search", json=search_json)

    assert response.status_code == HTTPStatus.INTERNAL_SERVER_ERROR
    assert response.text == "Searching training jobs failed."


def test_cancel_training_job(monkeypatch):
    """cancel_training_job 成功"""

    def post_mock(url):
        settings = get_settings()
        assert url == f"{settings.training_api_origin}/api/trainings/1/cancel"
        return httpx.Response(
            status_code=HTTPStatus.OK,
            json={"status": "OK", "details": "Canceling Training successful."},
        )

    monkeypatch.setattr("httpx.post", post_mock)

    response = client.post("/api/trainings/1/cancel")

    assert response.status_code == HTTPStatus.OK
    assert response.json() == {
        "status": "OK",
        "details": "Canceling Training successful.",
    }


def test_cancel_training_job_error(monkeypatch):
    """cancel_training_job 失敗"""

    def post_mock(url):
        settings = get_settings()
        assert url == f"{settings.training_api_origin}/api/trainings/1/cancel"
        return httpx.Response(
            status_code=HTTPStatus.INTERNAL_SERVER_ERROR,
            text="Canceling training jobs failed.",
        )

    monkeypatch.setattr("httpx.post", post_mock)

    response = client.post("/api/trainings/1/cancel")

    assert response.status_code == HTTPStatus.INTERNAL_SERVER_ERROR
    assert response.text == "Canceling training jobs failed."


# add_training / add_segmentation_training 用テストデータ
training_post_info = {
    "trainingType": "D2D",
    "modelName": "modelName",
    "baseTrainingType": "D2D",
    "baseModelName": "test_model_name",
    "resultName": "test_result_name",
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


def test_add_training(monkeypatch):
    """add_training 成功"""

    def post_mock(url, json):
        settings = get_settings()
        assert url == f"{settings.training_api_origin}/api/trainings"
        expected_param = copy.deepcopy(training_post_info)
        expected_param["isSegmentationTraining"] = False
        assert json == expected_param
        return httpx.Response(
            status_code=HTTPStatus.OK,
            json={"status": "OK", "details": "Training successful."},
        )

    monkeypatch.setattr("httpx.post", post_mock)

    response = client.post("/api/trainings/D2D/modelName", json=training_post_info)

    assert response.status_code == HTTPStatus.OK
    assert response.json() == {
        "status": "OK",
        "details": "Adding training job successful.",
    }


def test_add_training_deleting(monkeypatch):
    """add_training 削除中モデルで学習開始"""

    def post_mock(url, json):
        settings = get_settings()
        assert url == f"{settings.training_api_origin}/api/trainings"
        return httpx.Response(
            status_code=HTTPStatus.FORBIDDEN,
            text="Adding training job failed because the model is deleting.",
        )

    monkeypatch.setattr("httpx.post", post_mock)

    response = client.post("/api/trainings/D2D/modelName", json=training_post_info)

    assert response.status_code == HTTPStatus.FORBIDDEN
    assert response.text == "Adding training job failed because the model is deleting."


def test_add_training_error(monkeypatch):
    """add_training 失敗"""

    def post_mock(url, json):
        settings = get_settings()
        assert url == f"{settings.training_api_origin}/api/trainings"
        return httpx.Response(
            status_code=HTTPStatus.INTERNAL_SERVER_ERROR,
            text="Adding training job failed.",
        )

    monkeypatch.setattr("httpx.post", post_mock)

    response = client.post("/api/trainings/D2D/modelName", json=training_post_info)

    assert response.status_code == HTTPStatus.INTERNAL_SERVER_ERROR
    assert response.text == "Adding training job failed."


def test_add_segmentation_training(monkeypatch):
    """add_segmentation_training 成功"""

    def post_mock(url, json):
        settings = get_settings()
        assert url == f"{settings.training_api_origin}/api/trainings"
        expected_param = copy.deepcopy(training_post_info)
        expected_param["isSegmentationTraining"] = True
        assert json == expected_param
        return httpx.Response(
            status_code=HTTPStatus.OK,
            json={"status": "OK", "details": "Segmentation Training successful."},
        )

    monkeypatch.setattr("httpx.post", post_mock)

    response = client.post(
        "/api/trainings/D2D/modelName/segmentation", json=training_post_info
    )

    assert response.status_code == HTTPStatus.OK
    assert response.json() == {
        "status": "OK",
        "details": "Adding segmentation training job successful.",
    }


def test_add_segmentation_training_deleting(monkeypatch):
    """add_segmentation_training 削除中モデルで学習開始"""

    def post_mock(url, json):
        settings = get_settings()
        assert url == f"{settings.training_api_origin}/api/trainings"
        return httpx.Response(
            status_code=HTTPStatus.FORBIDDEN,
            text="Adding segmentation training job failed "
            "because the model is deleting.",
        )

    monkeypatch.setattr("httpx.post", post_mock)

    response = client.post(
        "/api/trainings/D2D/modelName/segmentation", json=training_post_info
    )

    assert response.status_code == HTTPStatus.FORBIDDEN
    assert response.text == (
        "Adding segmentation training job failed because the model is deleting."
    )


def test_add_segmentation_training_error(monkeypatch):
    """add_segmentation_training 失敗"""

    def post_mock(url, json):
        settings = get_settings()
        assert url == f"{settings.training_api_origin}/api/trainings"
        return httpx.Response(
            status_code=HTTPStatus.INTERNAL_SERVER_ERROR,
            text="Adding segmentation training job failed.",
        )

    monkeypatch.setattr("httpx.post", post_mock)

    response = client.post(
        "/api/trainings/D2D/modelName/segmentation", json=training_post_info
    )

    assert response.status_code == HTTPStatus.INTERNAL_SERVER_ERROR
    assert response.text == "Adding segmentation training job failed."
