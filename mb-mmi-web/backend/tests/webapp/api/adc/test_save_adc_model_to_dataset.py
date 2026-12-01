import os

import anyio
import orjson
from sqlalchemy import text

from webapp.routers.api.adc import (
    save_adc_model_to_dataset,
)

from .adc_helpers import create_models_table


def test_save_adc_model_to_dataset(tmp_path, monkeypatch, engine):
    """ADCモデルをDatasetに保存し、record.jsonとDBのlastModifiedDateが更新されることをテストする."""

    # 準備: ダミーの DatasetManager を作る
    class DummyManager:
        def __init__(self, files):
            self._files = files

        async def exists(self, _type, name):
            return name == "dataset1"

        def model_files_path(self, _type, name):
            # Path オブジェクトのリストを返す
            return self._files

    # 異なる mtime を持つ一時ソースファイルを作成
    src_dir = tmp_path / "src"
    src_dir.mkdir()
    f1 = src_dir / "a.arrow"
    f2 = src_dir / "b.arrow"
    f1.write_text("a")
    f2.write_text("b")

    # mtime を明示的に設定
    m1 = 1600000000
    m2 = 1600001000
    os.utime(f1, (m1, m1))
    os.utime(f2, (m2, m2))

    manager = DummyManager([f1, f2])

    # Model マッピングに一致する最小限のテーブルを作成 (テーブル 'Models' にマップされた列名)
    with engine.connect() as conn:
        create_models_table(conn)
        conn.commit()

    # 設定とリクエストオブジェクトを準備
    class DummySettings:
        def adc_model_path(self, name):
            p = tmp_path / "models" / name
            return p

    class DummyState:
        def __init__(self):
            class L:
                def search(self):
                    return self

                def to_list(self):
                    return []

            self.adc_model_list = L()

    class DummyRequest:
        def __init__(self):
            self.state = DummyState()

    req = type("R", (), {"model_name": "mymodel"})()

    # 作成日時を固定
    from webapp.routers.api import adc as adcmod

    monkeypatch.setattr(adcmod, "get_epoch_seconds", lambda: 1234567890)

    # 通常の接続で非同期エンドポイント関数を呼び出す
    with engine.connect() as conn:
        anyio.run(
            save_adc_model_to_dataset,
            "dataset1",
            DummyRequest(),
            req,
            manager,
            DummySettings(),
            conn,
        )

    # DB の last_modified_date が最大 mtime (m2) に更新されたことを検証
    with engine.connect() as conn:
        res = conn.execute(
            text('SELECT "lastModifiedDate" FROM "Models" WHERE "modelName" = :n'),
            {"n": "mymodel"},
        ).fetchone()
    assert res is not None
    assert int(res[0]) == m2

    # record.json の内容を検証
    record_path = DummySettings().adc_model_path("mymodel") / "record.json"
    record_path_tmp = record_path.with_suffix(".json.tmp")
    assert record_path.exists()
    assert not record_path_tmp.exists()
    with record_path.open("rb") as f:
        record = orjson.loads(f.read())
    assert record["modelName"] == "mymodel"
    assert record["type"] == "ADC"
    assert record["createdDate"] == 1234567890
    assert record["datasetName"] == "dataset1"
    assert record["lastModifiedDate"] == m2
    assert record["status"] == 2


def test_save_adc_model_dataset_not_found(tmp_path):
    class DummyManager:
        async def exists(self, _type, name):
            return False

    class DummySettings:
        def adc_model_path(self, name):
            return tmp_path / "models" / name

    class DummyState:
        def __init__(self):
            class L:
                def search(self):
                    return self

                def to_list(self):
                    return []

            self.adc_model_list = L()

    class DummyRequest:
        def __init__(self):
            self.state = DummyState()

    req = type("R", (), {"model_name": "mymodel"})()

    resp = anyio.run(
        save_adc_model_to_dataset,
        "dataset_not_exist",
        DummyRequest(),
        req,
        DummyManager(),
        DummySettings(),
        None,
    )

    assert getattr(resp, "status_code", None) == 404


def test_save_adc_model_duplicate_modelname(tmp_path):
    class DummyManager:
        async def exists(self, _type, name):
            return True

        def model_files_path(self, _type, name):
            return []

    class DummySettings:
        def adc_model_path(self, name):
            return tmp_path / "models" / name

    class DummyState:
        def __init__(self):
            class L:
                def search(self):
                    return self

                def to_list(self):
                    return ["mymodel"]

            self.adc_model_list = L()

    class DummyRequest:
        def __init__(self):
            self.state = DummyState()

    req = type("R", (), {"model_name": "mymodel"})()

    resp = anyio.run(
        save_adc_model_to_dataset,
        "dataset1",
        DummyRequest(),
        req,
        DummyManager(),
        DummySettings(),
        None,
    )

    assert getattr(resp, "status_code", None) == 409
