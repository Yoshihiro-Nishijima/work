"""get_defects APIのテスト

defects情報取得APIのテストケース。
"""

import json
from unittest.mock import Mock

import pytest
from sqlalchemy import text

from tests.dbutils import create_images
from tests.webapp.api.results.results_helper import (
    cleanup_results_test_client,
    setup_results_test_client,
)

pytestmark = pytest.mark.anyio


def test_get_defects_info(mock_settings_env, engine):
    """defects総数取得"""
    test_settings, base = mock_settings_env
    target = "20230222_155652_20230220_184552_MB_inspection_MMI_4nm_demo"

    create_images(engine)

    client = setup_results_test_client(
        images_engine=engine,
        settings=test_settings,
    )

    try:
        response = client.get(f"/api/results/{target}/defects")
        assert response.status_code == 200
        assert response.json()["total"] == 36
    finally:
        cleanup_results_test_client()


def test_get_defects_info_filter(mock_settings_env, monkeypatch, engine):
    """defectsフィルタ適用"""
    # Mock replace_field_values
    mock_replace = Mock(side_effect=lambda x, y: x)
    monkeypatch.setattr("mbmmi.db.query.replace_field_values", mock_replace)

    test_settings, base = mock_settings_env
    target = "20230222_155652_20230220_184552_MB_inspection_MMI_4nm_demo"

    create_images(engine)

    client = setup_results_test_client(
        images_engine=engine,
        settings=test_settings,
    )

    try:
        filter_model = json.dumps(
            {
                "items": [
                    {"field": "mFOVno", "operator": "=", "value": 2},
                    {"field": "sFOVno", "operator": "=", "value": 2},
                ],
                "logicOperator": "and",
            }
        )
        response = client.get(
            f"/api/results/{target}/defects?limit=10000&filter={filter_model}"
        )
        assert response.status_code == 200
        # mFOVno=2 AND sFOVno=2 -> chip(7,0){4,5,6}のみ (他chipはmfov 5-12)
        assert response.json()["total"] == 3
    finally:
        cleanup_results_test_client()


def test_get_defects_info_filter_json(mock_settings_env, monkeypatch, engine):
    """defects JSONフィルタ"""
    # Mock replace_field_values
    mock_replace = Mock(side_effect=lambda x, y: x)
    monkeypatch.setattr("mbmmi.db.query.replace_field_values", mock_replace)

    test_settings, base = mock_settings_env
    target = "20230222_155652_20230220_184552_MB_inspection_MMI_4nm_demo"

    create_images(engine)

    client = setup_results_test_client(
        images_engine=engine,
        settings=test_settings,
    )

    try:
        filter_model = json.dumps(
            {
                "items": [
                    {"field": "layers", "operator": "isAnyOf", "value": [1, 2]},
                ],
                "logicOperator": "and",
            }
        )
        response = client.get(
            f"/api/results/{target}/defects?limit=10000&filter={filter_model}"
        )

        assert response.status_code == 200
        assert response.json()["total"] == 21
    finally:
        cleanup_results_test_client()


def test_get_defects_info_filter_compound(mock_settings_env, monkeypatch, engine):
    """defects複合フィルタ"""
    # Mock replace_field_values
    mock_replace = Mock(side_effect=lambda x, y: x)
    monkeypatch.setattr("mbmmi.db.query.replace_field_values", mock_replace)

    test_settings, base = mock_settings_env
    target = "20230222_155652_20230220_184552_MB_inspection_MMI_4nm_demo"

    create_images(engine)

    client = setup_results_test_client(
        images_engine=engine,
        settings=test_settings,
    )

    try:
        filter_model = json.dumps(
            {
                "items": [
                    {"field": "mFOVno", "operator": "=", "value": 2},
                    {"field": "sFOVno", "operator": "=", "value": 2},
                    {"field": "layers", "operator": "isAnyOf", "value": [4]},
                ],
                "logicOperator": "and",
            }
        )
        response = client.get(
            f"/api/results/{target}/defects?limit=10000&filter={filter_model}"
        )
        assert response.status_code == 200
        # mFOVno=2 & sFOVno=2 & layers contains 4 -> defectId 4 の1件のみ
        assert response.json()["total"] == 1
    finally:
        cleanup_results_test_client()


def test_get_defects_info_total_with_limit(mock_settings_env, engine):
    """ページング時にtotalが全件数を返す"""
    # 準備
    test_settings, base = mock_settings_env
    target = "20230222_155652_20230220_184552_MB_inspection_MMI_4nm_demo"

    create_images(engine)

    client = setup_results_test_client(
        images_engine=engine,
        settings=test_settings,
    )

    try:
        # 実行
        response = client.get(f"/api/results/{target}/defects?limit=5")

        # 検証
        assert response.status_code == 200
        res = response.json()
        assert res["total"] == 36
        assert len(res["defects"]) == 5
    finally:
        cleanup_results_test_client()


def test_get_defect_class_counts_filters_and_groups_by_region(
    mock_settings_env, engine
):
    test_settings, _base = mock_settings_env
    target = "20230222_155652_20230220_184552_MB_inspection_MMI_4nm_demo"
    create_images(engine)
    with engine.begin() as conn:
        conn.execute(
            text(
                """
                UPDATE defects
                SET defectClass = CASE defectId
                    WHEN 1 THEN 3
                    WHEN 2 THEN 1
                    WHEN 3 THEN 3
                    WHEN 4 THEN 2
                    ELSE 0
                END
                """
            )
        )

    client = setup_results_test_client(
        images_engine=engine,
        settings=test_settings,
    )

    try:
        base_path = f"/api/results/{target}/defect-class-counts"
        chip_response = client.get(base_path, params={"chipX": 7, "chipY": 0})
        assert chip_response.status_code == 200
        assert chip_response.json() == [
            {"defectClass": 0, "count": 8},
            {"defectClass": 1, "count": 1},
            {"defectClass": 2, "count": 1},
            {"defectClass": 3, "count": 2},
        ]
        assert all(
            set(item) == {"defectClass", "count"} for item in chip_response.json()
        )

        mfov_response = client.get(
            base_path,
            params={"chipX": 7, "chipY": 0, "mFOVno": 2},
        )
        assert mfov_response.json() == [
            {"defectClass": 0, "count": 2},
            {"defectClass": 2, "count": 1},
        ]

        sfov_response = client.get(
            base_path,
            params={"chipX": 7, "chipY": 0, "mFOVno": 2, "sFOVno": 2},
        )
        assert sfov_response.json() == [
            {"defectClass": 0, "count": 2},
            {"defectClass": 2, "count": 1},
        ]

        or_filter = json.dumps(
            {
                "items": [
                    {"field": "defectId", "operator": "=", "value": 1},
                    {"field": "defectId", "operator": "=", "value": 4},
                ],
                "logicOperator": "or",
            }
        )
        filtered_response = client.get(
            base_path,
            params={
                "chipX": 7,
                "chipY": 0,
                "mFOVno": 1,
                "filter": or_filter,
            },
        )
        assert filtered_response.json() == [{"defectClass": 3, "count": 1}]

        and_filter = json.dumps(
            {
                "items": [
                    {"field": "defectId", "operator": "=", "value": 1},
                    {"field": "abnormality", "operator": ">", "value": 4},
                ],
                "logicOperator": "and",
            }
        )
        and_response = client.get(
            base_path,
            params={
                "chipX": 7,
                "chipY": 0,
                "mFOVno": 1,
                "filter": and_filter,
            },
        )
        assert and_response.json() == [{"defectClass": 3, "count": 1}]

        empty_response = client.get(
            base_path,
            params={"chipX": 999, "chipY": 999},
        )
        assert empty_response.json() == []
    finally:
        cleanup_results_test_client()


def test_get_defect_class_counts_rejects_sfov_without_mfov(mock_settings_env, engine):
    test_settings, _base = mock_settings_env
    create_images(engine)
    client = setup_results_test_client(
        images_engine=engine,
        settings=test_settings,
    )

    try:
        response = client.get(
            "/api/results/20230222_155652_20230220_184552_MB_inspection_MMI_4nm_demo/defect-class-counts",
            params={"chipX": 7, "chipY": 0, "sFOVno": 2},
        )
        assert response.status_code == 422
    finally:
        cleanup_results_test_client()
