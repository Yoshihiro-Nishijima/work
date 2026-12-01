import pytest
from sqlalchemy import insert

from mbmmi.result.image import MP, ResultImage
from tests.webapp.api.results.results_helper import (
    cleanup_results_test_client,
    setup_results_test_client,
)

pytestmark = pytest.mark.anyio


def create_area_tables(engine, *, include_images=True):
    MP.__table__.create(engine)
    if include_images:
        ResultImage.__table__.create(engine)

    with engine.begin() as conn:
        conn.execute(
            insert(MP),
            [
                {
                    "areaNo": 1,
                    "fovWidth": 12.3,
                    "fovHeight": 10.704,
                    "nm_per_pixel": 1.0,
                },
                {
                    "areaNo": 2,
                    "fovWidth": 12.3,
                    "fovHeight": 10.704,
                    "nm_per_pixel": 1.0,
                },
            ],
        )


def create_image_rows(count=1740, *, area_no=2, image_id_start=1):
    return [
        {
            "imageid": image_id,
            "mfovno": (image_id - 1) // 2 + 1,
            "sfovno": (image_id - 1) % 2 + 1,
            "areano": area_no,
            "seqno": 1,
            "indexX": 0,
            "indexY": 0,
            "coordX": 0.0,
            "coordY": 0.0,
            "defectNum": 0,
        }
        for image_id in range(image_id_start, image_id_start + count * 2)
    ]


def test_read_areas_includes_distinct_image_mfov_counts(engine):
    create_area_tables(engine)
    with engine.begin() as conn:
        conn.execute(insert(ResultImage), create_image_rows())

    client = setup_results_test_client(images_engine=engine)
    try:
        response = client.get("/api/results/result-1/areas")

        assert response.status_code == 200
        assert response.json() == [
            {
                "areaNo": 1,
                "fovWidth": 12.3,
                "fovHeight": 10.704,
                "imageMfovCount": 0,
            },
            {
                "areaNo": 2,
                "fovWidth": 12.3,
                "fovHeight": 10.704,
                "imageMfovCount": 1740,
            },
        ]
    finally:
        cleanup_results_test_client()


def test_read_areas_returns_null_counts_for_unknown_image_area(engine):
    create_area_tables(engine)
    with engine.begin() as conn:
        conn.execute(
            insert(ResultImage),
            create_image_rows(count=1)
            + create_image_rows(count=1, area_no=3, image_id_start=3),
        )

    client = setup_results_test_client(images_engine=engine)
    try:
        response = client.get("/api/results/result-1/areas")

        assert response.status_code == 200
        assert [area["imageMfovCount"] for area in response.json()] == [None, None]
    finally:
        cleanup_results_test_client()


def test_read_areas_returns_null_counts_when_image_aggregation_fails(engine):
    create_area_tables(engine, include_images=False)
    client = setup_results_test_client(images_engine=engine)
    try:
        response = client.get("/api/results/result-1/areas")

        assert response.status_code == 200
        assert [area["imageMfovCount"] for area in response.json()] == [None, None]
        assert response.json()[0]["fovWidth"] == 12.3
        assert response.json()[0]["fovHeight"] == 10.704
    finally:
        cleanup_results_test_client()
