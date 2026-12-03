from pathlib import Path

from sqlalchemy import Engine


def create_design_infos(engine: Engine):
    _executescript(engine, "designs.sql")


def create_images(engine: Engine):
    _executescript(engine, "images.sql")


def create_mfovs(engine: Engine):
    _executescript(engine, "mfovs.sql")


def create_fovs(engine: Engine):
    _executescript(engine, "fovs.sql")


def create_fovs_no_image_shift(engine: Engine):
    _executescript(engine, "fovs_no_image_shift.sql")


def create_tool_data(engine: Engine):
    _executescript(engine, "tool_data.sql")


def create_results(engine: Engine):
    _executescript(engine, "results.sql")


def create_users(engine: Engine):
    _executescript(engine, "users.sql")


def create_images_get_fovs(engine: Engine):
    _executescript(engine, "images_get_fovs.sql")


def _executescript(engine: Engine, sqlf: str):
    conn = engine.raw_connection()

    try:
        sql = Path(__file__).parent.joinpath(sqlf).read_text()
        conn.executescript(sql)  # type: ignore[attr-defined]
    finally:
        conn.close()
