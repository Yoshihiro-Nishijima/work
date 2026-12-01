from sqlalchemy import event, text

from tests.dbutils import create_images
from tests.webapp.api.results.results_helper import (
    cleanup_results_test_client,
    setup_results_test_client,
)


def test_get_chip_defect_counts(mock_settings_env, engine):
    test_settings, _ = mock_settings_env
    target = "20230222_155652_20230220_184552_MB_inspection_MMI_4nm_demo"
    create_images(engine)

    chip_coordinates = {
        **{seq_no: (7, 0) for seq_no in range(1, 5)},
        **{seq_no: (6, 1) for seq_no in range(5, 9)},
        **{seq_no: (5, 2) for seq_no in range(9, 13)},
        13: (4, 3),
        14: (3, 4),
    }
    with engine.begin() as conn:
        conn.execute(
            text(
                "CREATE TABLE msrs ("
                "seqNo INTEGER PRIMARY KEY, areaNo INTEGER NOT NULL, "
                "chipX INTEGER NOT NULL, chipY INTEGER NOT NULL)"
            )
        )
        conn.execute(
            text(
                "CREATE TABLE results ("
                "imageid INTEGER PRIMARY KEY, mfovNo INTEGER NOT NULL, "
                "defectNum INTEGER)"
            )
        )
        conn.execute(
            text(
                "INSERT INTO msrs (seqNo, areaNo, chipX, chipY) "
                "VALUES (:seqNo, 1, :chipX, :chipY)"
            ),
            [
                {"seqNo": seq_no, "chipX": chip_x, "chipY": chip_y}
                for seq_no, (chip_x, chip_y) in chip_coordinates.items()
            ],
        )
        conn.execute(
            text(
                "INSERT INTO mfovs "
                "(mfovNo, seqNo, polyNo, mfovX, mfovY, stageX, stageY, chipX, chipY) "
                "VALUES (:mfovNo, :seqNo, 1, 0, 0, 0, 0, :chipX, :chipY)"
            ),
            [
                {"mfovNo": seq_no, "seqNo": seq_no, "chipX": chip_x, "chipY": chip_y}
                for seq_no, (chip_x, chip_y) in chip_coordinates.items()
                if seq_no > 12
            ],
        )
        conn.execute(
            text(
                "INSERT INTO results (imageid, mfovNo, defectNum) "
                "VALUES (:imageid, :mfovNo, 0)"
            ),
            [
                {"imageid": seq_no, "mfovNo": seq_no}
                for seq_no in range(1, 14)
            ],
        )

    select_count = 0

    def count_selects(_conn, _cursor, statement, _parameters, _context, _executemany):
        nonlocal select_count
        if statement.lstrip().upper().startswith("SELECT"):
            select_count += 1

    event.listen(engine, "before_cursor_execute", count_selects)
    client = setup_results_test_client(
        images_engine=engine,
        settings=test_settings,
    )

    try:
        response = client.get(f"/api/results/{target}/chip-defect-counts")
        assert response.status_code == 200
        assert response.json() == [
            {"chipX": 4, "chipY": 3, "count": 0},
            {"chipX": 5, "chipY": 2, "count": 12},
            {"chipX": 6, "chipY": 1, "count": 12},
            {"chipX": 7, "chipY": 0, "count": 12},
        ]
        assert select_count == 1
    finally:
        event.remove(engine, "before_cursor_execute", count_selects)
        cleanup_results_test_client()
