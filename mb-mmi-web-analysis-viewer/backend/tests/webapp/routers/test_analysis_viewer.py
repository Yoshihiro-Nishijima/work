import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient
from mbmmi.user.session_manage import _clear_sessions, create_session

from webapp.routers import analysis_viewer, integrated_viewer
from webapp.session_auth import get_current_session


def test_analysis_viewer_returns_frontend_index(tmp_path, monkeypatch):
    index_html = tmp_path / "index.html"
    index_html.write_text("<html>analysis viewer</html>", encoding="utf-8")
    monkeypatch.setattr(analysis_viewer, "index_html", index_html)

    app = FastAPI()
    app.include_router(analysis_viewer.router, prefix="/analysis-viewer")

    with TestClient(app) as client:
        response = client.get("/analysis-viewer/sample-result")

    assert response.status_code == 200
    assert response.text == "<html>analysis viewer</html>"


def test_integrated_viewer_returns_frontend_index(tmp_path, monkeypatch):
    index_html = tmp_path / "index.html"
    index_html.write_text("<html>integrated viewer</html>", encoding="utf-8")
    monkeypatch.setattr(integrated_viewer, "index_html", index_html)

    app = FastAPI()
    app.include_router(integrated_viewer.router, prefix="/integrated-viewer")

    with TestClient(app) as client:
        response = client.get("/integrated-viewer/sample-result")

    assert response.status_code == 200
    assert response.text == "<html>integrated viewer</html>"


def test_authenticated_analysis_viewer_returns_frontend_index(
    tmp_path, monkeypatch
):
    index_html = tmp_path / "index.html"
    index_html.write_text("<html>authenticated analysis viewer</html>", encoding="utf-8")
    monkeypatch.setattr(analysis_viewer, "index_html", index_html)

    app = FastAPI(dependencies=[Depends(get_current_session)])
    app.include_router(analysis_viewer.router, prefix="/analysis-viewer")
    session_id = create_session("01234567890123456789012345")

    try:
        with TestClient(app, client=("1.2.3.4", 12345)) as client:
            response = client.get(
                "/analysis-viewer/sample-result",
                cookies={"session_id": session_id},
            )
    finally:
        _clear_sessions()

    assert response.status_code == 200
    assert response.text == "<html>authenticated analysis viewer</html>"


@pytest.mark.parametrize(
    ("router", "prefix", "path"),
    [
        (
            analysis_viewer.router,
            "/analysis-viewer",
            "/analysis-viewer/sample-result?tab=defects",
        ),
        (
            integrated_viewer.router,
            "/integrated-viewer",
            "/integrated-viewer/sample-result",
        ),
    ],
)
def test_unauthenticated_private_viewer_redirects_to_login(router, prefix, path):
    app = FastAPI(dependencies=[Depends(get_current_session)])
    app.include_router(router, prefix=prefix)

    with TestClient(app, client=("1.2.3.4", 12345)) as client:
        response = client.get(path, follow_redirects=False)

    assert response.status_code == 303
    expected_return_url = (
        "%2Fanalysis-viewer%2Fsample-result%3Ftab%3Ddefects"
        if prefix == "/analysis-viewer"
        else "%2Fintegrated-viewer%2Fsample-result"
    )
    assert response.headers["location"] == f"/login?returnUrl={expected_return_url}"
    assert "text/html" not in response.headers.get("content-type", "")


def test_unauthenticated_api_request_remains_401():
    app = FastAPI(dependencies=[Depends(get_current_session)])

    @app.get("/api/auth-probe")
    async def auth_probe():
        return {"authenticated": True}

    with TestClient(app, client=("1.2.3.4", 12345)) as client:
        response = client.get("/api/auth-probe")

    assert response.status_code == 401
    assert "location" not in response.headers
    assert response.json()["detail"].startswith("The authentication could not verified")
