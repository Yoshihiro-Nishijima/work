from unittest.mock import ANY, AsyncMock, Mock

import pytest
from fastapi.testclient import TestClient

from mbmmi.dataset.dataset_model import (
    DatasetDefectInfo,
    DefectSearchResponse,
)
from webapp.dependencies import get_dataset_job_registry, get_dataset_manager
from webapp.main import app

client = TestClient(app)


@pytest.fixture
def dataset_engine():
    """テスト用のインメモリDataset DBエンジン"""
    from sqlalchemy import create_engine
    from sqlalchemy.pool import StaticPool

    from mbmmi.dataset.table import Dataset

    # StaticPoolで同じ接続を再利用、check_same_thread=Falseでスレッド間共有を許可
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Dataset.__table__.create(bind=engine, checkfirst=True)

    # dispose()をno-opにして、テスト中にエンジンが破棄されないようにする
    original_dispose = engine.dispose
    engine.dispose = lambda: None

    yield engine

    # テスト終了後に実際のdispose()を呼ぶ
    original_dispose()


def test_cancel_add_dataset_success(monkeypatch):
    """Dataset追加キャンセル成功テスト"""
    # Mock job registry
    registry = Mock()
    registry.cancel = AsyncMock(return_value=True)
    app.dependency_overrides[get_dataset_job_registry] = lambda: registry
    dataset_id = "cancel-dummy-id"
    response = client.post(f"/api/datasets/{dataset_id}/cancel")
    assert response.status_code == 200
    app.dependency_overrides.clear()


def test_cancel_add_dataset_not_found(monkeypatch):
    """Dataset追加キャンセル対象なしエラーテスト"""
    # Mock registry to return None
    registry = Mock()
    registry.cancel = AsyncMock(return_value=False)
    app.dependency_overrides[get_dataset_job_registry] = lambda: registry

    response = client.post("/api/datasets/nonexistent/cancel")
    assert response.status_code == 404
    data = response.json()
    assert "error" in data
    app.dependency_overrides.clear()


def test_get_add_dataset_progress_success(monkeypatch):
    """Dataset追加進捗取得成功テスト"""
    # Mock job registry
    registry = Mock()
    job = Mock()
    job.progress = 50
    job.status = "PROCESSING"
    job.error_code = None
    job.source_type = None
    job.metadata = None
    registry.get = AsyncMock(return_value=job)
    registry.update_last_progress_check = AsyncMock()
    app.dependency_overrides[get_dataset_job_registry] = lambda: registry

    # ダミーIDで直接 progress 取得
    dataset_id = "progress-dummy-id"

    # 進捗取得
    response = client.get(f"/api/datasets/{dataset_id}/progress")
    assert response.status_code == 200
    data = response.json()
    assert "progress" in data
    assert data["progress"] == 50
    assert "status" in data
    assert data["status"] == "PROCESSING"
    app.dependency_overrides.clear()


def test_get_add_dataset_progress_not_found(monkeypatch):
    """Dataset追加進捗取得対象なしエラーテスト"""
    # Mock registry to return None
    registry = Mock()
    registry.get = AsyncMock(return_value=None)
    app.dependency_overrides[get_dataset_job_registry] = lambda: registry

    response = client.get("/api/datasets/nonexistent/progress")
    assert response.status_code == 404
    data = response.json()
    assert "error" in data
    app.dependency_overrides.clear()


def test_get_add_dataset_progress_updates_last_check(monkeypatch):
    """Dataset追加進捗取得時に最終確認時刻が更新されることを確認"""
    # Mock job registry
    registry = Mock()
    job = Mock()
    job.progress = 75
    job.status = "PROCESSING"
    job.error_code = None
    job.source_type = None
    job.metadata = None
    registry.get = AsyncMock(return_value=job)
    registry.update_last_progress_check = AsyncMock()
    app.dependency_overrides[get_dataset_job_registry] = lambda: registry

    dataset_id = "update-check-dummy-id"

    # 進捗取得
    response = client.get(f"/api/datasets/{dataset_id}/progress")
    assert response.status_code == 200

    # update_last_progress_check が呼ばれたことを確認
    registry.update_last_progress_check.assert_called_once_with(dataset_id)
    app.dependency_overrides.clear()


def test_search_datasets_success(dataset_engine):
    """正常な検索リクエスト - 実際のDBを使用"""
    from sqlalchemy import insert

    from mbmmi.dataset.table import Dataset, DatasetType
    from webapp.dependencies import get_dataset_db

    # テストデータをDBに挿入
    with dataset_engine.begin() as conn:
        conn.execute(
            insert(Dataset).values(
                dataset_name="Dataset1",
                dataset_type=DatasetType.ADC,
                created_date=1670000000,
                last_modified_date=1670003600,
            )
        )
        conn.execute(
            insert(Dataset).values(
                dataset_name="Dataset2",
                dataset_type=DatasetType.TrainableD2D,
                created_date=1670007200,
                last_modified_date=1670010800,
            )
        )

    # DatasetsDBDepをオーバーライドしてインメモリDB接続を返す
    def get_test_dataset_db():
        with dataset_engine.connect() as conn:
            yield conn

    app.dependency_overrides[get_dataset_db] = get_test_dataset_db

    search_model = {"start": 0, "limit": 10}
    response = client.post("/api/datasets/search", json=search_model)

    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 2
    assert len(data["results"]) == 2
    assert data["results"][0]["datasetType"] == "ADC"
    assert data["results"][0]["datasetName"] == "Dataset1"
    assert data["results"][1]["datasetType"] == "Trainable D2D"
    assert data["results"][1]["datasetName"] == "Dataset2"
    app.dependency_overrides.clear()


def test_search_datasets_with_pagination(dataset_engine):
    """ページネーション付きの検索 - 実際のDBを使用"""
    from sqlalchemy import insert

    from mbmmi.dataset.table import Dataset, DatasetType
    from webapp.dependencies import get_dataset_db

    # テストデータをDBに挿入
    with dataset_engine.begin() as conn:
        conn.execute(
            insert(Dataset).values(
                dataset_name="Dataset1",
                dataset_type=DatasetType.ADC,
                created_date=1670000000,
                last_modified_date=1670003600,
            )
        )
        conn.execute(
            insert(Dataset).values(
                dataset_name="Dataset2",
                dataset_type=DatasetType.TrainableD2D,
                created_date=1670007200,
                last_modified_date=1670010800,
            )
        )

    # DatasetsDBDepをオーバーライドしてインメモリDB接続を返す
    def get_test_dataset_db():
        with dataset_engine.connect() as conn:
            yield conn

    app.dependency_overrides[get_dataset_db] = get_test_dataset_db

    search_model = {"start": 1, "limit": 1}
    response = client.post("/api/datasets/search", json=search_model)

    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 2
    assert len(data["results"]) == 1
    assert data["results"][0]["datasetName"] == "Dataset2"
    app.dependency_overrides.clear()


def test_search_datasets_empty(dataset_engine):
    """空の検索結果 - 実際のDBを使用"""
    from webapp.dependencies import get_dataset_db

    # データを挿入しない (空のDB)

    # DatasetsDBDepをオーバーライドしてインメモリDB接続を返す
    def get_test_dataset_db():
        with dataset_engine.connect() as conn:
            yield conn

    app.dependency_overrides[get_dataset_db] = get_test_dataset_db

    search_model = {"start": 0, "limit": 10}
    response = client.post("/api/datasets/search", json=search_model)

    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 0
    assert data["results"] == []
    app.dependency_overrides.clear()


def test_search_datasets_with_filter(dataset_engine):
    """フィルタ付きの検索 - 実際のDBを使用"""
    from sqlalchemy import insert

    from mbmmi.dataset.table import Dataset, DatasetType
    from webapp.dependencies import get_dataset_db

    # テストデータをDBに挿入
    with dataset_engine.begin() as conn:
        conn.execute(
            insert(Dataset).values(
                dataset_name="Dataset1",
                dataset_type=DatasetType.ADC,
                created_date=1670000000,
                last_modified_date=1670003600,
            )
        )
        conn.execute(
            insert(Dataset).values(
                dataset_name="Dataset2",
                dataset_type=DatasetType.TrainableD2D,
                created_date=1670007200,
                last_modified_date=1670010800,
            )
        )

    # DatasetsDBDepをオーバーライドしてインメモリDB接続を返す
    def get_test_dataset_db():
        with dataset_engine.connect() as conn:
            yield conn

    app.dependency_overrides[get_dataset_db] = get_test_dataset_db

    search_model = {
        "start": 0,
        "limit": 10,
        "filter": {
            "items": [{"field": "datasetType", "operator": "equals", "value": "ADC"}]
        },
    }
    response = client.post("/api/datasets/search", json=search_model)

    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 1
    assert len(data["results"]) == 1
    assert data["results"][0]["datasetType"] == "ADC"
    assert data["results"][0]["datasetName"] == "Dataset1"
    app.dependency_overrides.clear()


def test_search_datasets_total_with_limit_and_filter(dataset_engine):
    """フィルタとページングでtotalが全件数を返す"""
    # 準備
    from sqlalchemy import insert

    from mbmmi.dataset.table import Dataset, DatasetType
    from webapp.dependencies import get_dataset_db

    with dataset_engine.begin() as conn:
        conn.execute(
            insert(Dataset).values(
                dataset_name="DatasetA",
                dataset_type=DatasetType.ADC,
                created_date=1670000000,
                last_modified_date=1670003600,
            )
        )
        conn.execute(
            insert(Dataset).values(
                dataset_name="DatasetB",
                dataset_type=DatasetType.ADC,
                created_date=1670007200,
                last_modified_date=1670010800,
            )
        )

    def get_test_dataset_db():
        with dataset_engine.connect() as conn:
            yield conn

    app.dependency_overrides[get_dataset_db] = get_test_dataset_db

    search_model = {
        "start": 0,
        "limit": 1,
        "filter": {
            "items": [{"field": "datasetType", "operator": "equals", "value": "ADC"}]
        },
        "sort": [{"field": "datasetName", "direction": "asc"}],
    }

    # 実行
    response = client.post("/api/datasets/search", json=search_model)

    # 検証
    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 2
    assert len(data["results"]) == 1
    app.dependency_overrides.clear()


def test_add_dataset_success():
    """データセット追加成功テスト"""
    from unittest.mock import patch

    mock_manager = Mock()
    mock_manager.exists = AsyncMock(return_value=False)

    mock_registry = AsyncMock()
    mock_job = Mock()
    mock_job.job_id = "test-job-id"
    mock_registry.register = AsyncMock(return_value=mock_job)

    app.dependency_overrides[get_dataset_manager] = lambda: mock_manager
    app.dependency_overrides[get_dataset_job_registry] = lambda: mock_registry

    # BackgroundTasksをモック化
    with patch("webapp.routers.api.datasets.execute_add_job"):
        req = {"datasetType": "ADC", "datasetName": "TestDataset", "sources": []}
        response = client.post("/api/datasets", json=req)

        assert response.status_code == 200
        data = response.json()
        assert "datasetId" in data

        mock_manager.exists.assert_called_once_with(
            "ADC", "TestDataset", include_processing_jobs=True
        )
        mock_registry.register.assert_called_once()

    app.dependency_overrides.clear()


def test_add_dataset_conflict():
    """データセット追加競合エラーテスト"""
    mock_manager = Mock()
    mock_manager.exists = AsyncMock(return_value=True)

    app.dependency_overrides[get_dataset_manager] = lambda: mock_manager

    req = {"datasetType": "ADC", "datasetName": "ExistingDataset", "sources": []}
    response = client.post("/api/datasets", json=req)

    assert response.status_code == 409
    data = response.json()
    assert "error" in data

    mock_manager.exists.assert_called_once_with(
        "ADC", "ExistingDataset", include_processing_jobs=True
    )
    app.dependency_overrides.clear()


def test_delete_dataset_not_found():
    """データセット削除対象なしテスト"""
    mock_manager = Mock()
    mock_manager.exists = AsyncMock(return_value=False)

    app.dependency_overrides[get_dataset_manager] = lambda: mock_manager

    response = client.delete("/api/datasets/ADC/NonExistentDataset")

    assert response.status_code == 200
    mock_manager.exists.assert_called_once_with("ADC", "NonExistentDataset")
    mock_manager.delete.assert_not_called()
    app.dependency_overrides.clear()


def test_delete_dataset_success():
    """データセット削除成功テスト"""
    mock_manager = Mock()
    mock_manager.exists = AsyncMock(return_value=True)
    mock_manager.delete = AsyncMock()

    app.dependency_overrides[get_dataset_manager] = lambda: mock_manager

    response = client.delete("/api/datasets/ADC/ExistingDataset")

    assert response.status_code == 200
    mock_manager.exists.assert_called_once_with("ADC", "ExistingDataset")
    mock_manager.delete.assert_called_once_with("ADC", "ExistingDataset")
    app.dependency_overrides.clear()


def test_search_defects_success(monkeypatch):
    """正常なdefects検索リクエスト"""
    mock_manager = Mock()
    mock_manager.exists = AsyncMock(return_value=True)
    mock_manager.search_defects = AsyncMock(
        return_value=DefectSearchResponse(
            total=2,
            results=[
                DatasetDefectInfo(
                    datasetId=1,
                    tool=1,
                    abnormality=1.0,
                    defectClass=1,
                    coordX=10.0,
                    coordY=20.0,
                ),
                DatasetDefectInfo(
                    datasetId=2,
                    tool=2,
                    abnormality=2.0,
                    defectClass=2,
                    coordX=30.0,
                    coordY=40.0,
                ),
            ],
        )
    )
    app.dependency_overrides[get_dataset_manager] = lambda: mock_manager

    response = client.post(
        "/api/datasets/d2d/test_dataset/defects/search", json={"start": 0, "limit": 10}
    )

    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 2
    assert len(data["results"]) == 2
    mock_manager.search_defects.assert_called_once()
    app.dependency_overrides.clear()


def test_search_defects_not_found(monkeypatch):
    """defects検索でdatasetが見つからない場合"""
    mock_manager = Mock()
    mock_manager.exists = AsyncMock(return_value=False)
    app.dependency_overrides[get_dataset_manager] = lambda: mock_manager

    response = client.post(
        "/api/datasets/d2d/nonexistent/defects/search", json={"start": 0, "limit": 10}
    )

    assert response.status_code == 404
    data = response.json()
    assert "error" in data
    mock_manager.exists.assert_called_once()
    app.dependency_overrides.clear()


def test_copy_dataset_success():
    """Datasetコピー成功テスト"""
    from unittest.mock import patch

    mock_manager = Mock()

    async def exists_side(dataset_type, dataset_name, include_processing_jobs=True):
        # コピー元は存在、コピー先は存在しない
        if dataset_name == "source_dataset":
            return True
        if dataset_name == "new_dataset":
            return False

    mock_manager.exists = AsyncMock(side_effect=exists_side)

    mock_registry = AsyncMock()
    mock_job = Mock()
    mock_job.job_id = "copy-job-id"
    mock_registry.register = AsyncMock(return_value=mock_job)

    app.dependency_overrides[get_dataset_manager] = lambda: mock_manager
    app.dependency_overrides[get_dataset_job_registry] = lambda: mock_registry

    # BackgroundTasksをモック化
    with patch("webapp.routers.api.datasets.execute_copy_job"):
        req = {"datasetName": "new_dataset"}
        response = client.post("/api/datasets/d2d/source_dataset/copies", json=req)

        assert response.status_code == 200
        data = response.json()
        assert "datasetId" in data

        mock_manager.exists.assert_any_call(
            "d2d", "source_dataset", include_processing_jobs=True
        )
        mock_manager.exists.assert_any_call(
            "d2d", "new_dataset", include_processing_jobs=True
        )
        mock_registry.register.assert_called_once()

    app.dependency_overrides.clear()


def test_copy_dataset_source_not_found():
    """コピー元が存在しない場合は404を返す"""
    mock_manager = Mock()
    mock_manager.exists = AsyncMock(return_value=False)
    app.dependency_overrides[get_dataset_manager] = lambda: mock_manager

    req = {"datasetName": "any"}
    response = client.post("/api/datasets/d2d/nonexistent_source/copies", json=req)

    assert response.status_code == 404
    data = response.json()
    assert "error" in data
    app.dependency_overrides.clear()


def test_copy_dataset_conflict():
    """コピー先名称が既に存在する場合は409を返す"""
    mock_manager = Mock()

    async def exists_side_conflict(
        dataset_type, dataset_name, include_processing_jobs=True
    ):
        # コピー元 exists True, コピー先 also True -> conflict
        return True

    mock_manager.exists = AsyncMock(side_effect=exists_side_conflict)
    app.dependency_overrides[get_dataset_manager] = lambda: mock_manager

    req = {"datasetName": "existing_dest"}
    response = client.post("/api/datasets/d2d/source_dataset/copies", json=req)

    assert response.status_code == 409
    data = response.json()
    assert "error" in data
    app.dependency_overrides.clear()


def test_update_dataset_category_by_id_success(monkeypatch, dataset_engine):
    """DatasetCategory更新成功テスト"""
    from sqlalchemy import insert

    from mbmmi.dataset.table import Dataset, DatasetType

    # DBにテストデータを挿入
    with dataset_engine.begin() as conn:
        conn.execute(
            insert(Dataset).values(
                dataset_name="test_dataset",
                dataset_type=DatasetType.TrainableD2D,
                created_date=1000000000,
                last_modified_date=1000000000,
            )
        )

    # Mock dataset manager
    mock_manager = Mock()
    mock_manager.exists = AsyncMock(return_value=True)
    mock_manager.update_category = AsyncMock(return_value=2)  # 更新された行数
    app.dependency_overrides[get_dataset_manager] = lambda: mock_manager

    req = {"updates": [{"id": 1, "category": 0}, {"id": 3, "category": 0}]}
    response = client.put(
        "/api/datasets/TrainableD2D/test_dataset/categories/by-id", json=req
    )

    assert response.status_code == 200
    data = response.json()
    assert data["totalUpdated"] == 2
    mock_manager.update_category.assert_called_once_with(
        "TrainableD2D", "test_dataset", ANY
    )
    app.dependency_overrides.clear()


def test_update_dataset_category_by_id_not_found(monkeypatch):
    """DatasetCategory更新対象なしエラーテスト"""
    # Mock dataset manager
    mock_manager = Mock()
    mock_manager.exists = AsyncMock(return_value=False)
    app.dependency_overrides[get_dataset_manager] = lambda: mock_manager

    req = {"updates": [{"id": 1, "category": 0}]}
    response = client.put(
        "/api/datasets/TrainableD2D/nonexistent/categories/by-id", json=req
    )

    assert response.status_code == 404
    data = response.json()
    assert "error" in data
    app.dependency_overrides.clear()


def test_reassign_dataset_category_success(monkeypatch, dataset_engine):
    """DatasetCategory再割り当て成功テスト"""
    from sqlalchemy import insert

    from mbmmi.dataset.table import Dataset, DatasetType

    # DBにテストデータを挿入
    with dataset_engine.begin() as conn:
        conn.execute(
            insert(Dataset).values(
                dataset_name="test_dataset",
                dataset_type=DatasetType.TrainableD2D,
                created_date=1000000000,
                last_modified_date=1000000000,
            )
        )

    # Mock dataset manager
    mock_manager = Mock()
    mock_manager.exists = AsyncMock(return_value=True)
    mock_manager.update_category_mapping = AsyncMock(return_value=1)  # 更新された行数
    app.dependency_overrides[get_dataset_manager] = lambda: mock_manager

    req = {"updates": [{"fromCategory": 1, "toCategory": 0}]}
    response = client.put(
        "/api/datasets/TrainableD2D/test_dataset/categories/mapping", json=req
    )

    assert response.status_code == 200
    data = response.json()
    assert data["totalUpdated"] == 1
    mock_manager.update_category_mapping.assert_called_once_with(
        "TrainableD2D", "test_dataset", ANY
    )
    app.dependency_overrides.clear()


def test_reassign_dataset_category_not_found(monkeypatch):
    """DatasetCategory再割り当て対象なしエラーテスト"""
    # Mock dataset manager
    mock_manager = Mock()
    mock_manager.exists = AsyncMock(return_value=False)
    app.dependency_overrides[get_dataset_manager] = lambda: mock_manager

    req = {"updates": [{"fromCategory": 1, "toCategory": 0}]}
    response = client.put(
        "/api/datasets/TrainableD2D/nonexistent/categories/mapping", json=req
    )

    assert response.status_code == 404
    data = response.json()
    assert "error" in data
    app.dependency_overrides.clear()
