"""dependencies のテスト"""

import pytest
from fastapi import HTTPException

from webapp import dependencies


@pytest.mark.anyio
async def test_get_delete_queue_service_available(monkeypatch):
    """Redis が利用可能なら DeleteQueueService を返す"""

    # Arrange: 準備
    class DummyQM:
        async def isAvailable(self) -> bool:
            return True

    class DummyDeleteQueueService:
        def __init__(self):
            self._qm = DummyQM()

    monkeypatch.setattr(
        dependencies,
        "DeleteQueueService",
        DummyDeleteQueueService,
    )

    # Act: 実行
    service = await dependencies.get_delete_queue_service()

    # Assert: 検証
    assert isinstance(service, DummyDeleteQueueService)


@pytest.mark.anyio
async def test_get_delete_queue_service_unavailable(monkeypatch):
    """Redis が利用不可なら HTTPException を送出する"""

    # Arrange: 準備
    class DummyQM:
        async def isAvailable(self) -> bool:
            return False

    class DummyDeleteQueueService:
        def __init__(self):
            self._qm = DummyQM()

    monkeypatch.setattr(
        dependencies,
        "DeleteQueueService",
        DummyDeleteQueueService,
    )

    # Act: 実行
    with pytest.raises(HTTPException) as exc_info:
        await dependencies.get_delete_queue_service()

    # Assert: 検証
    assert exc_info.value.status_code == 500
    assert exc_info.value.detail == {
        "error": "Failed to access the deletion information DB.",
    }
