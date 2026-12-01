from http import HTTPStatus

from fastapi.testclient import TestClient
from webapp.main import app

client = TestClient(app)


def test_get_nodes():
    """get_nodes成功"""

    response = client.get("/api/nodes")

    # 正常応答
    assert response.status_code == HTTPStatus.OK
    # ダミーデータが取得できること
    assert len(response.text) > 0
