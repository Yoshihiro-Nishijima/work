import pytest
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from .adc_helpers import create_models_table, insert_model_row


@pytest.mark.anyio
async def test_delete_adc_model_missing_dir(tmp_path):
    # Prepare settings with no model dir
    class DummySettings:
        def adc_model_path(self, name):
            return tmp_path / "nonexistent"

    # Dummy conn that does nothing
    class DummyConn:
        def begin(self):
            class Ctx:
                def __enter__(self):
                    return self

                def __exit__(self, exc_type, exc, tb):
                    return False

            return Ctx()

        def execute(self, *_):
            return None

        def commit(self):
            pass

    from webapp.routers.api.adc import delete_adc_model

    resp = await delete_adc_model("mymodel", DummySettings(), DummyConn())
    assert getattr(resp, "status_code", None) == 200


@pytest.mark.anyio
async def test_delete_adc_model_rmtree_io_error(tmp_path, monkeypatch):
    # Create a dummy dir that exists
    model_dir = tmp_path / "models" / "mymodel"
    model_dir.mkdir(parents=True)

    class DummySettings:
        def adc_model_path(self, name):
            return model_dir

    class DummyConn:
        def begin(self):
            class Ctx:
                def __enter__(self):
                    return self

                def __exit__(self, exc_type, exc, tb):
                    return False

            return Ctx()

        def execute(self, *_):
            return None

        def commit(self):
            pass

    # Monkeypatch rmtree to raise OSError
    from webapp.routers.api import adc as adcmod

    monkeypatch.setattr(
        adcmod, "rmtree", lambda p: (_ for _ in ()).throw(OSError("iofail"))
    )

    resp = await adcmod.delete_adc_model("mymodel", DummySettings(), DummyConn())
    assert getattr(resp, "status_code", None) == 500


@pytest.mark.anyio
async def test_delete_adc_model_db_error(tmp_path):
    class DummySettings:
        def adc_model_path(self, name):
            return tmp_path / "models" / name

    # Dummy conn whose begin context raises on execute
    class DummyConn:
        def begin(self):
            class Ctx:
                def __enter__(self):
                    return self

                def __exit__(self, exc_type, exc, tb):
                    return False

            return Ctx()

        def execute(self, *_):
            # simulate SQLAlchemyError

            raise SQLAlchemyError("dbfail")

        def commit(self):
            pass

    from webapp.routers.api import adc as adcmod

    resp = await adcmod.delete_adc_model("mymodel", DummySettings(), DummyConn())
    assert getattr(resp, "status_code", None) == 500


@pytest.mark.anyio
async def test_delete_adc_model_success(tmp_path, engine):
    # Setup: create engine, table, insert a model, and create model dir
    with engine.begin() as conn:
        create_models_table(conn)
        insert_model_row(conn, "mymodel", "ds1", lm=1)

    model_dir = tmp_path / "models" / "mymodel"
    model_dir.mkdir(parents=True)
    # create a file inside
    (model_dir / "f.txt").write_text("x")

    class Settings:
        def adc_model_path(self, name):
            return model_dir

    from webapp.routers.api import adc as adcmod

    # Call delete; provide real connection object
    with engine.begin() as conn:
        resp = await adcmod.delete_adc_model("mymodel", Settings(), conn)

    assert getattr(resp, "status_code", None) == 200

    # verify dir removed
    assert not model_dir.exists()

    # verify DB row removed
    with engine.connect() as conn:
        r = conn.execute(
            text('SELECT COUNT(*) FROM "Models" WHERE "modelName" = :n'),
            {"n": "mymodel"},
        ).fetchone()
    assert r is not None
    assert int(r[0]) == 0
