from ddsapp.main import app
from fastapi.testclient import TestClient

client = TestClient(app)


def test_designs():
    with client:
        response = client.get("/api/designs")
        assert response.status_code == 200
        assert response.headers["content-type"] == "application/json"
        assert response.headers["etag"] == "30565a8911a6bb487e3745c0ea3c8224"
        assert response.text == "[]"

        response = client.get(
            "/api/designs", headers={"if-none-match": response.headers["etag"]}
        )
        assert response.status_code == 304
        assert response.headers["etag"] == "30565a8911a6bb487e3745c0ea3c8224"
        assert response.text == ""


def test_get_design_status():
    with client:
        # Test non-existent design
        response = client.get("/api/designs/nonexistent/status")
        assert response.status_code == 404
