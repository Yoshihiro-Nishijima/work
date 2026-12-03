import json
from pathlib import Path

import pytest
from sqlalchemy import text

from mbmmi.db import create_engine_readonly, create_engine_readwrite, data
from mbmmi.env import Settings
from mbmmi.model.record import ModelRecord
from mbmmi.model.table import init_model_db, upsert_model_from_record


def test_init_model_db_empty(mock_settings: Settings):
    """Model ディレクトリが存在しない場合の初期化をテストする."""
    # Arrange

    # Act
    count = init_model_db(mock_settings)

    # Assert
    assert count == 0
    assert Path(mock_settings.model_db).exists()


def test_init_model_db_no_records(mock_settings: Settings):
    """record.json が存在しない場合の初期化をテストする."""
    # Arrange
    # Model ディレクトリだけ作成
    model_dir = mock_settings.adc_model_path()
    model_dir.mkdir(parents=True)
    (model_dir / "test").mkdir()

    # Act
    count = init_model_db(mock_settings)

    # Assert
    assert count == 0
    assert Path(mock_settings.model_db).exists()


def test_init_model_db_single_record(mock_settings: Settings):
    """1件の record.json から初期化をテストする."""
    # Arrange
    # record.json を作成
    model_dir = mock_settings.adc_model_path()
    model_dir.mkdir(parents=True)

    record_dir = model_dir / "test_model"
    record_dir.mkdir()

    record_path = record_dir / "record.json"
    with record_path.open("w", encoding="utf-8") as f:
        json.dump(
            {
                "modelName": "test_model",
                "type": "ADC",
                "createdDate": 1234567890,
                "datasetName": "test_dataset",
                "lastModifiedDate": 1234567900,
                "status": 2,  # Status.SUCCESS
            },
            f,
        )

    # Act
    count = init_model_db(mock_settings)

    # Assert
    assert count == 1

    # DB にレコードが登録されていることを確認
    engine = create_engine_readonly(mock_settings.model_db)
    with engine.connect() as conn:
        result = conn.execute(
            text("SELECT * FROM Models WHERE modelName = 'test_model'")
        ).fetchone()

        assert result is not None
        assert result[0] == "test_model"  # modelName
        assert result[1] == "ADC"  # type
        assert result[2] == 1234567890  # createdDate
        assert result[3] == "test_dataset"  # datasetName
        assert result[4] == 1234567900  # lastModifiedDate
        assert result[5] == 2  # status


def test_init_model_db_multiple_records(mock_settings: Settings):
    """複数の record.json から初期化をテストする."""
    # Arrange
    model_dir = mock_settings.adc_model_path()
    model_dir.mkdir(parents=True)

    # 3つの record.json を作成
    records = [
        ("model1", 1111111111, 1111111122, "dataset1", 0),
        ("model2", 2222222222, 2222222233, "dataset2", 2),
        ("model3", 3333333333, 3333333344, "dataset3", 3),
    ]

    for mname, created, modified, dname, status in records:
        record_dir = model_dir / mname
        record_dir.mkdir()

        with (record_dir / "record.json").open("w", encoding="utf-8") as f:
            json.dump(
                {
                    "modelName": mname,
                    "type": "ADC",
                    "createdDate": created,
                    "datasetName": dname,
                    "lastModifiedDate": modified,
                    "status": status,
                },
                f,
            )

    # Act
    count = init_model_db(mock_settings)

    # Assert
    assert count == 3

    # DB に全レコードが登録されていることを確認
    engine = create_engine_readonly(mock_settings.model_db)
    with engine.connect() as conn:
        result = conn.execute(text("SELECT COUNT(*) FROM Models")).fetchone()
        assert result[0] == 3


def test_init_model_db_invalid_json(mock_settings: Settings):
    """不正な JSON がある場合にスキップされることをテストする."""
    # Arrange
    model_dir = mock_settings.adc_model_path()
    model_dir.mkdir(parents=True)

    # 有効な record.json
    valid_dir = model_dir / "valid_model"
    valid_dir.mkdir()
    with (valid_dir / "record.json").open("w", encoding="utf-8") as f:
        json.dump(
            {
                "modelName": "valid_model",
                "type": "ADC",
                "createdDate": 1111111111,
                "datasetName": "dataset",
                "lastModifiedDate": 1111111122,
                "status": 2,
            },
            f,
        )

    # 不正な record.json
    invalid_dir = model_dir / "invalid_model"
    invalid_dir.mkdir()
    with (invalid_dir / "record.json").open("w", encoding="utf-8") as f:
        f.write("{ invalid json }")

    # Act
    count = init_model_db(mock_settings)

    # Assert
    # 有効な1件のみがカウントされる
    assert count == 1

    # DB には有効なレコードのみが登録される
    engine = create_engine_readonly(mock_settings.model_db)
    with engine.connect() as conn:
        result = conn.execute(text("SELECT COUNT(*) FROM Models")).fetchone()
        assert result[0] == 1


def test_init_model_db_preserves_existing_db(mock_settings: Settings):
    """既存の DB が保持されることをテストする."""
    # Arrange
    # 最初の初期化：レコードなし
    init_model_db(mock_settings)

    # 既存の DB に直接レコードを挿入（readwrite engine で挿入）
    engine = create_engine_readwrite(mock_settings.model_db)
    with engine.begin() as conn:
        conn.execute(
            text(
                "INSERT INTO Models (modelName, type, createdDate, datasetName, lastModifiedDate, status) "
                "VALUES ('old_model', 'ADC', 1000000000, 'old_dataset', 1000000010, 0)"
            )
        )

    # 2回目の初期化：新しいレコードで上書き
    model_dir = Path(mock_settings.adc_model_path())
    record_dir = model_dir / "new_model"
    record_dir.mkdir(parents=True)

    with (record_dir / "record.json").open("w", encoding="utf-8") as f:
        json.dump(
            {
                "modelName": "new_model",
                "type": "ADC",
                "createdDate": 2000000000,
                "datasetName": "new_dataset",
                "lastModifiedDate": 2000000010,
                "status": 2,
            },
            f,
        )

    # Act
    count = init_model_db(mock_settings)

    # Assert
    assert count == 1  # 新規レコード1件のみ

    # 孤立レコード（old_model）が削除されることを確認
    with engine.connect() as conn:
        result = conn.execute(text("SELECT COUNT(*) FROM Models")).fetchone()
        assert result[0] == 1  # 見つからないレコードは削除される

        result = conn.execute(text("SELECT modelName FROM Models")).fetchone()
        assert result[0] == "new_model"


def test_init_model_db_recreates_missing_record_from_db(mock_settings: Settings):
    """record.json が missing のとき、DB にレコードがあればファイルが再作成されることをテストする."""
    # Arrange
    # 最初の初期化：レコードなし
    init_model_db(mock_settings)
    model_dir = mock_settings.adc_model_path()
    model_dir.mkdir(parents=True)

    # 事前に DB にレコードを挿入しておく
    engine = create_engine_readwrite(mock_settings.model_db)
    with engine.begin() as conn:
        # Insert using upsert_model_from_record to ensure ORM-mapped result on select
        record = ModelRecord(
            model_name="recreated_model",
            type="ADC",
            created_date=1111111111,
            dataset_name="dataset_from_db",
            last_modified_date=1111111122,
            status=2,
        )
        upsert_model_from_record(conn, record)

    # 対応するディレクトリを作成するが record.json は作らない
    record_dir = model_dir / "recreated_model"
    record_dir.mkdir()

    # Act
    count = init_model_db(mock_settings)

    # Assert
    record_path = record_dir / "record.json"
    record_json = json.loads(record_path.read_text(encoding="utf-8"))
    assert record_json["modelName"] == "recreated_model"
    assert record_json["type"] == "ADC"
    assert record_json["datasetName"] == "dataset_from_db"
    assert record_json["createdDate"] == 1111111111
    assert record_json["lastModifiedDate"] == 1111111122
    assert record_json["status"] == 2
    assert count == 1


class TestUpsertModelFromRecord:
    """upsert_model_from_record 関数のテストクラス."""

    @pytest.fixture
    def model_engine(self, tmp_path):
        """テスト用の Model テーブル付き engine を作成."""
        db_path = tmp_path / "test_model.db"
        engine = create_engine_readwrite(db_path)
        data.Base.metadata.create_all(bind=engine)
        return engine

    def test_upsert_model_from_record_single(self, model_engine) -> None:
        """upsert_model_from_record が適切にレコードを挿入することをテストする."""
        # Arrange
        record = ModelRecord(
            model_name="test_model",
            type="ADC",
            created_date=1234567890,
            dataset_name="test_dataset",
            last_modified_date=1234567900,
            status=2,
        )

        # Act
        with model_engine.begin() as conn:
            upsert_model_from_record(conn, record)

        # Assert
        # DB からレコードを取得して確認
        with model_engine.connect() as conn:
            result = conn.execute(
                text(
                    "SELECT modelName, type, createdDate, datasetName, lastModifiedDate, status "
                    "FROM Models WHERE modelName = 'test_model'"
                )
            ).fetchone()

            assert result is not None
            assert result[0] == "test_model"  # modelName
            assert result[1] == "ADC"  # type
            assert result[2] == 1234567890  # createdDate
            assert result[3] == "test_dataset"  # datasetName
            assert result[4] == 1234567900  # lastModifiedDate
            assert result[5] == 2  # status

    def test_upsert_model_from_record_multiple(self, model_engine) -> None:
        """複数のレコードが upsert_model_from_record で挿入されることをテストする."""
        # Arrange
        records = [
            ModelRecord("model1", "ADC", 1111111111, "dataset1", 1111111122, 0),
            ModelRecord("model2", "ADC", 2222222222, "dataset2", 2222222233, 2),
            ModelRecord("model3", "ADC", 3333333333, "dataset3", 3333333344, 3),
        ]

        # Act
        with model_engine.begin() as conn:
            for record in records:
                upsert_model_from_record(conn, record)

        # Assert
        with model_engine.connect() as conn:
            result = conn.execute(text("SELECT COUNT(*) FROM Models")).fetchone()
            assert result[0] == 3

    def test_upsert_model_should_update_on_change(self, model_engine) -> None:
        """UPSERT 時に変更があれば更新、なければスキップすることをテストする."""
        # Arrange
        record1 = ModelRecord(
            model_name="test_model",
            type="ADC",
            created_date=1000000000,
            dataset_name="dataset1",
            last_modified_date=1000000010,
            status=0,
        )

        # 初回挿入
        with model_engine.begin() as conn:
            upsert_model_from_record(conn, record1)

        # 同じキーで異なるすべてのフィールド値を挿入
        record2 = ModelRecord(
            model_name="test_model",
            type="ADC",
            created_date=2000000000,  # 異なる値
            dataset_name="dataset2",  # 異なる値
            last_modified_date=2000000020,  # 異なる値
            status=2,  # 異なる値
        )

        # Act
        with model_engine.begin() as conn:
            upsert_model_from_record(conn, record2)

        # Assert: すべてのフィールドが更新される
        with model_engine.connect() as conn:
            result = conn.execute(
                text(
                    "SELECT createdDate, datasetName, lastModifiedDate, status FROM Models"
                )
            ).fetchone()

            assert result[0] == 2000000000  # createdDate は更新される
            assert result[1] == "dataset2"  # datasetName は更新される
            assert result[2] == 2000000020  # lastModifiedDate は更新される
            assert result[3] == 2  # status は更新される

    def test_upsert_model_should_not_update_if_no_change(self, model_engine) -> None:
        """UPSERT 時に変更がなければ更新しないことをテストする."""
        # Arrange
        record = ModelRecord(
            model_name="test_model",
            type="ADC",
            created_date=1000000000,
            dataset_name="dataset1",
            last_modified_date=1000000010,
            status=0,
        )

        # 初回挿入
        with model_engine.begin() as conn:
            upsert_model_from_record(conn, record)

        # 同じデータで再度試行
        with model_engine.begin() as conn:
            upsert_model_from_record(conn, record)

        # Assert: 同じ値なので更新されない（WHERE条件により実質スキップ）
        with model_engine.connect() as conn:
            result = conn.execute(text("SELECT COUNT(*) FROM Models")).fetchone()

            assert result[0] == 1  # レコードは1件のまま

            result = conn.execute(
                text("SELECT createdDate, lastModifiedDate FROM Models")
            ).fetchone()

            assert result[0] == 1000000000
            assert result[1] == 1000000010
