import json
from pathlib import Path

import pytest
from sqlalchemy import text

from mbmmi.dataset.record import DatasetRecord
from mbmmi.dataset.table import init_dataset_db, upsert_dataset_from_record
from mbmmi.db import create_engine_readonly, create_engine_readwrite
from mbmmi.env import Settings


def test_init_dataset_db_empty(mock_settings: Settings):
    """Dataset ディレクトリが存在しない場合の初期化をテストする."""
    # Arrange

    # Act
    count = init_dataset_db(mock_settings)

    # Assert
    assert count == 0
    assert Path(mock_settings.dataset_db).exists()


def test_init_dataset_db_no_records(mock_settings: Settings):
    """record.json が存在しない場合の初期化をテストする."""
    # Arrange
    # Dataset ディレクトリだけ作成
    dataset_dir = Path(mock_settings.dataset_dir)
    dataset_dir.mkdir(parents=True)
    (dataset_dir / "ADC").mkdir()
    (dataset_dir / "ADC" / "test").mkdir()

    # Act
    count = init_dataset_db(mock_settings)

    # Assert
    assert count == 0
    assert Path(mock_settings.dataset_db).exists()


def test_init_dataset_db_single_record(mock_settings: Settings):
    """1件の record.json から初期化をテストする."""
    # Arrange
    # record.json を作成
    dataset_dir = Path(mock_settings.dataset_dir)
    record_dir = dataset_dir / "ADC" / "test_dataset"
    record_dir.mkdir(parents=True)

    record_path = record_dir / "record.json"
    with record_path.open("w", encoding="utf-8") as f:
        json.dump(
            {
                "datasetName": "test_dataset",
                "datasetType": "ADC",
                "createdDate": 1234567890,
                "lastModifiedDate": 1234567900,
            },
            f,
        )

    # Act
    count = init_dataset_db(mock_settings)

    # Assert
    assert count == 1

    # DB にレコードが登録されていることを確認
    engine = create_engine_readonly(mock_settings.dataset_db)
    with engine.connect() as conn:
        result = conn.execute(
            text("SELECT * FROM Datasets WHERE datasetName = 'test_dataset'")
        ).fetchone()

        assert result is not None
        assert result[0] == "test_dataset"  # datasetName
        assert result[1] == "ADC"  # datasetType
        assert result[2] == 1234567890  # createdDate
        assert result[3] == 1234567900  # lastModifiedDate


def test_init_dataset_db_multiple_records(mock_settings: Settings):
    """複数の record.json から初期化をテストする."""
    # Arrange
    dataset_dir = Path(mock_settings.dataset_dir)

    # 3つの record.json を作成
    records = [
        ("ADC", "dataset1", 1111111111, 1111111122),
        ("TrainableD2D", "dataset2", 2222222222, 2222222233),
        ("TrainableD2DB", "dataset3", 3333333333, 3333333344),
    ]

    for dtype, dname, created, modified in records:
        record_dir = dataset_dir / dtype / dname
        record_dir.mkdir(parents=True)

        with (record_dir / "record.json").open("w", encoding="utf-8") as f:
            json.dump(
                {
                    "datasetName": dname,
                    "datasetType": dtype,
                    "createdDate": created,
                    "lastModifiedDate": modified,
                },
                f,
            )

    # Act
    count = init_dataset_db(mock_settings)

    # Assert
    assert count == 3

    # DB に全レコードが登録されていることを確認
    engine = create_engine_readonly(mock_settings.dataset_db)
    with engine.connect() as conn:
        result = conn.execute(text("SELECT COUNT(*) FROM Datasets")).fetchone()
        assert result[0] == 3


def test_init_dataset_db_invalid_json(mock_settings: Settings):
    """不正な JSON がある場合にスキップされることをテストする."""
    # Arrange
    dataset_dir = Path(mock_settings.dataset_dir)

    # 有効な record.json
    valid_dir = dataset_dir / "ADC" / "valid_dataset"
    valid_dir.mkdir(parents=True)
    with (valid_dir / "record.json").open("w", encoding="utf-8") as f:
        json.dump(
            {
                "datasetName": "valid_dataset",
                "datasetType": "ADC",
                "createdDate": 1111111111,
                "lastModifiedDate": 1111111122,
            },
            f,
        )

    # 不正な record.json
    invalid_dir = dataset_dir / "ADC" / "invalid_dataset"
    invalid_dir.mkdir(parents=True)
    with (invalid_dir / "record.json").open("w", encoding="utf-8") as f:
        f.write("{ invalid json }")

    # Act
    count = init_dataset_db(mock_settings)

    # Assert
    # 有効な1件のみがカウントされる
    assert count == 1

    # DB には有効なレコードのみが登録される
    engine = create_engine_readonly(mock_settings.dataset_db)
    with engine.connect() as conn:
        result = conn.execute(text("SELECT COUNT(*) FROM Datasets")).fetchone()
        assert result[0] == 1


def test_init_dataset_db_preserves_existing_db(mock_settings: Settings):
    """既存の DB が保持されることをテストする."""
    # Arrange
    # 最初の初期化：レコードなし
    init_dataset_db(mock_settings)

    # 既存の DB に直接レコードを挿入（readwrite engine で挿入）

    engine = create_engine_readwrite(mock_settings.dataset_db)
    with engine.begin() as conn:
        conn.execute(
            text(
                "INSERT INTO Datasets (datasetName, datasetType, createdDate, lastModifiedDate) "
                "VALUES ('old_dataset', 'ADC', 1000000000, 1000000010)"
            )
        )

    # 2回目の初期化：新しいレコードで上書き
    dataset_dir = Path(mock_settings.dataset_dir)
    record_dir = dataset_dir / "ADC" / "new_dataset"
    record_dir.mkdir(parents=True)

    with (record_dir / "record.json").open("w", encoding="utf-8") as f:
        json.dump(
            {
                "datasetName": "new_dataset",
                "datasetType": "ADC",
                "createdDate": 2000000000,
                "lastModifiedDate": 2000000010,
            },
            f,
        )

    # Act
    count = init_dataset_db(mock_settings)

    # Assert
    assert count == 1  # 新規レコード1件のみ

    # 孤立レコード（old_dataset）が削除されることを確認
    with engine.connect() as conn:
        result = conn.execute(text("SELECT COUNT(*) FROM Datasets")).fetchone()
        assert result[0] == 1  # 見つからないレコードは削除される

        result = conn.execute(text("SELECT datasetName FROM Datasets")).fetchone()
        assert result[0] == "new_dataset"

    def test_init_dataset_db_recreates_missing_record_from_db(mock_settings: Settings):
        """record.json が missing のとき、DB にレコードがあればファイルが再作成されることをテストする."""
        # Arrange
        # 最初の初期化：レコードなし
        init_dataset_db(mock_settings)
        dataset_dir = Path(mock_settings.dataset_dir)
        dataset_dir.mkdir(parents=True)

        # 事前に DB にレコードを挿入しておく
        engine = create_engine_readwrite(mock_settings.dataset_db)
        with engine.begin() as conn:
            # Insert using upsert_dataset_from_record to ensure ORM-mapped result on select
            record = DatasetRecord(
                dataset_name="recreated_dataset",
                dataset_type="ADC",
                created_date=1111111111,
                last_modified_date=1111111122,
            )
            upsert_dataset_from_record(conn, record)

        # 対応するディレクトリを作成するが record.json は作らない
        record_dir = dataset_dir / "ADC" / "recreated_dataset"
        record_dir.mkdir(parents=True)

        # Act
        count = init_dataset_db(mock_settings)

        # Assert
        record_path = record_dir / "record.json"
        record_json = json.loads(record_path.read_text(encoding="utf-8"))
        assert record_json["datasetName"] == "recreated_dataset"
        assert record_json["datasetType"] == "ADC"
        assert record_json["createdDate"] == 1111111111
        assert record_json["lastModifiedDate"] == 1111111122
        assert count == 1


class TestUpsertDatasetFromRecord:
    """upsert_dataset_from_record 関数のテストクラス."""

    def test_upsert_dataset_from_record_single(self, dataset_engine) -> None:
        """upsert_dataset_from_record が適切にレコードを挿入することをテストする."""
        # Arrange
        record = DatasetRecord(
            dataset_name="test_dataset",
            dataset_type="ADC",
            created_date=1234567890,
            last_modified_date=1234567900,
        )

        # Act
        with dataset_engine.begin() as conn:
            upsert_dataset_from_record(conn, record)

        # Assert
        # DB からレコードを取得して確認
        with dataset_engine.connect() as conn:
            result = conn.execute(
                text("SELECT * FROM Datasets WHERE datasetName = 'test_dataset'")
            ).fetchone()

            assert result is not None
            assert result[0] == "test_dataset"  # datasetName
            assert result[1] == "ADC"  # datasetType
            assert result[2] == 1234567890  # createdDate
            assert result[3] == 1234567900  # lastModifiedDate

    @pytest.mark.parametrize(
        "dataset_type",
        ["ADC", "Trainable D2D", "Trainable D2DB"],
    )
    def test_upsert_dataset_from_record_different_types(
        self, dataset_engine, dataset_type: str
    ) -> None:
        """異なるデータセットタイプで upsert_dataset_from_record が動作することをテストする."""
        # Arrange
        record = DatasetRecord(
            dataset_name=f"test_{dataset_type}",
            dataset_type=dataset_type,
            created_date=1111111111,
            last_modified_date=1111111122,
        )

        # Act
        with dataset_engine.begin() as conn:
            upsert_dataset_from_record(conn, record)

        # Assert
        with dataset_engine.connect() as conn:
            result = conn.execute(
                text(f"SELECT * FROM Datasets WHERE datasetType = '{dataset_type}'")
            ).fetchone()

            assert result is not None
            assert result[1] == dataset_type  # datasetType

    def test_upsert_dataset_from_record_multiple(self, dataset_engine) -> None:
        """複数のレコードが upsert_dataset_from_record で挿入されることをテストする."""
        # Arrange
        records = [
            DatasetRecord("dataset1", "ADC", 1111111111, 1111111122),
            DatasetRecord("dataset2", "Trainable D2D", 2222222222, 2222222233),
            DatasetRecord("dataset3", "Trainable D2DB", 3333333333, 3333333344),
        ]

        # Act
        with dataset_engine.begin() as conn:
            for record in records:
                upsert_dataset_from_record(conn, record)

        # Assert
        with dataset_engine.connect() as conn:
            result = conn.execute(text("SELECT COUNT(*) FROM Datasets")).fetchone()
            assert result[0] == 3

    def test_upsert_dataset_from_record_preserves_timestamps(
        self, dataset_engine
    ) -> None:
        """upsert_dataset_from_record が作成日時と更新日時を保持することをテストする."""
        # Arrange
        created_date = 1234567890
        last_modified_date = 1234567900
        record = DatasetRecord(
            dataset_name="test_dataset",
            dataset_type="ADC",
            created_date=created_date,
            last_modified_date=last_modified_date,
        )

        # Act
        with dataset_engine.begin() as conn:
            upsert_dataset_from_record(conn, record)

        # Assert
        with dataset_engine.connect() as conn:
            result = conn.execute(
                text("SELECT createdDate, lastModifiedDate FROM Datasets")
            ).fetchone()

            assert result[0] == created_date
            assert result[1] == last_modified_date

    def test_upsert_dataset_should_update_on_change(self, dataset_engine) -> None:
        """UPSERT 時に変更があれば更新、なければスキップすることをテストする."""
        # Arrange
        record1 = DatasetRecord(
            dataset_name="test_dataset",
            dataset_type="ADC",
            created_date=1000000000,
            last_modified_date=1000000010,
        )

        # 初回挿入
        with dataset_engine.begin() as conn:
            upsert_dataset_from_record(conn, record1)

        # 同じキーで異なる createdDate/lastModifiedDate を挿入
        record2 = DatasetRecord(
            dataset_name="test_dataset",
            dataset_type="ADC",
            created_date=2000000000,  # 異なる値
            last_modified_date=2000000020,  # 異なる値
        )

        # Act
        with dataset_engine.begin() as conn:
            upsert_dataset_from_record(conn, record2)

        # Assert: 両方のフィールドが更新される
        with dataset_engine.connect() as conn:
            result = conn.execute(
                text("SELECT createdDate, lastModifiedDate FROM Datasets")
            ).fetchone()

            assert result[0] == 2000000000  # createdDate は更新される
            assert result[1] == 2000000020  # lastModifiedDate は更新される

    def test_upsert_dataset_should_not_update_if_no_change(
        self, dataset_engine
    ) -> None:
        """UPSERT 時に変更がなければ更新しないことをテストする."""
        # Arrange
        record = DatasetRecord(
            dataset_name="test_dataset",
            dataset_type="ADC",
            created_date=1000000000,
            last_modified_date=1000000010,
        )

        # 初回挿入
        with dataset_engine.begin() as conn:
            upsert_dataset_from_record(conn, record)

        # 同じデータで再度試行
        with dataset_engine.begin() as conn:
            upsert_dataset_from_record(conn, record)

        # Assert: 同じ値なので更新されない（WHERE条件により実質スキップ）
        with dataset_engine.connect() as conn:
            result = conn.execute(text("SELECT COUNT(*) FROM Datasets")).fetchone()

            assert result[0] == 1  # レコードは1件のまま

            result = conn.execute(
                text("SELECT createdDate, lastModifiedDate FROM Datasets")
            ).fetchone()

            assert result[0] == 1000000000
            assert result[1] == 1000000010
