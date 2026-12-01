import json
from pathlib import Path

import pytest

from tests.webapp.api.results.results_helper import (
    cleanup_results_test_client,
    setup_results_test_client,
)


@pytest.mark.parametrize(
    ("has_wafer_id", "wafer_id"),
    [
        pytest.param(True, "WAFER-001", id="wafer-id-value"),
        pytest.param(True, "", id="empty-wafer-id"),
        pytest.param(True, None, id="null-wafer-id"),
        pytest.param(False, None, id="missing-wafer-id"),
    ],
)
def test_get_record_returns_optional_wafer_id(
    mock_settings_env, has_wafer_id, wafer_id
):
    settings, _ = mock_settings_env
    result_name = "result-with-wafer-id"
    record_path = Path(settings.result_path(result_name).record())
    record_path.parent.mkdir(parents=True, exist_ok=True)
    record = {
        "toolData": "tool-data",
        "class": "defect-class",
        "defectCount": 17,
        "defectDensity": 1.5,
    }
    if has_wafer_id:
        record["waferId"] = wafer_id
    record_path.write_text(json.dumps(record))

    client = setup_results_test_client(settings=settings)
    try:
        response = client.get(f"/api/results/{result_name}")
    finally:
        cleanup_results_test_client()

    assert response.status_code == 200
    expected = {
        "toolData": "tool-data",
        "class": "defect-class",
        "defectCount": 17,
        "defectDensity": 1.5,
    }
    if has_wafer_id:
        expected["waferId"] = wafer_id
    assert response.json() == expected