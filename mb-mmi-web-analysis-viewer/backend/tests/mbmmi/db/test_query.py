from datetime import datetime, timezone
from typing import Generator

import pytest
from sqlalchemy import Column, Integer, MetaData, String, Table, create_engine
from sqlalchemy.engine import Engine

from mbmmi.db.query import (
    FilterItem,
    FilterModel,
    SearchModel,
    SortItem,
    replace_field_values,
    searchAndCount,
)


class TestReplaceFieldValues:
    """replace_field_values 関数のテスト"""

    def test_none_input(self):
        """None を渡すと None を返す"""
        assert replace_field_values(None, {}) is None

    def test_dict_simple(self):
        """dict の "field" キーを置換"""
        src = {"field": "width", "direction": "asc"}
        mapping = {"width": "sizeX"}
        result = replace_field_values(src, mapping)
        expected = {"field": "sizeX", "direction": "asc"}
        assert result == expected

    def test_dict_no_field(self):
        """ "field" キーがない dict は変更なし"""
        src = {"direction": "asc", "value": 10}
        mapping = {"width": "sizeX"}
        result = replace_field_values(src, mapping)
        assert result == src

    def test_dict_no_match(self):
        """マッピングにない "field" 値は変更なし"""
        src = {"field": "height", "direction": "desc"}
        mapping = {"width": "sizeX"}
        result = replace_field_values(src, mapping)
        assert result == src

    def test_list_of_dicts(self):
        """list 内の dict を置換"""
        src = [
            {"field": "width", "direction": "asc"},
            {"field": "height", "direction": "desc"},
        ]
        mapping = {"width": "sizeX", "height": "sizeY"}
        result = replace_field_values(src, mapping)
        expected = [
            {"field": "sizeX", "direction": "asc"},
            {"field": "sizeY", "direction": "desc"},
        ]
        assert result == expected

    def test_nested_dict(self):
        """ネストされた dict を置換"""
        src = {"sort": [{"field": "width", "direction": "asc"}]}
        mapping = {"width": "sizeX"}
        result = replace_field_values(src, mapping)
        expected = {"sort": [{"field": "sizeX", "direction": "asc"}]}
        assert result == expected

    def test_sort_item_model(self):
        """SortItem モデルを渡すと field を置換してモデルを返す"""
        src = SortItem(field="width", direction="desc")
        mapping = {"width": "sizeX"}
        result = replace_field_values(src, mapping)
        assert isinstance(result, SortItem)
        assert result.field == "sizeX"
        assert result.direction == "desc"

    def test_filter_model(self):
        """FilterModel を渡すと items の field を置換"""
        src = FilterModel(items=[FilterItem(field="width", operator="=", value=10)])
        mapping = {"width": "sizeX"}
        result = replace_field_values(src, mapping)
        assert isinstance(result, FilterModel)
        assert result.items[0].field == "sizeX"
        assert result.items[0].operator == "="
        assert result.items[0].value == 10

    def test_primitive_types(self):
        """プリミティブ型は変更なし"""
        assert replace_field_values("string", {}) == "string"
        assert replace_field_values(42, {}) == 42
        assert replace_field_values(True, {}) is True

    def test_empty_mapping(self):
        """空のマッピングは変更なし"""
        src = {"field": "width", "direction": "asc"}
        result = replace_field_values(src, {})
        assert result == src


@pytest.fixture
def sample_table_engine() -> Generator[tuple[Engine, Table], None, None]:
    """searchAndCount 用のテストテーブルとエンジンを用意する."""
    engine = create_engine("sqlite://")
    metadata = MetaData()
    table = Table(
        "Samples",
        metadata,
        Column("id", Integer, primary_key=True),
        Column("name", String),
        Column("status", String),
    )
    metadata.create_all(engine)

    with engine.begin() as conn:
        conn.execute(
            table.insert(),
            [
                {"id": 1, "name": "alpha", "status": "active"},
                {"id": 2, "name": "beta", "status": "active"},
                {"id": 3, "name": "gamma", "status": "inactive"},
            ],
        )

    yield engine, table

    engine.dispose()


@pytest.fixture
def date_table_engine() -> Generator[tuple[Engine, Table], None, None]:
    """日時フィルタ検証用のテストテーブルとエンジンを用意する."""
    engine = create_engine("sqlite://")
    metadata = MetaData()
    table = Table(
        "DateSamples",
        metadata,
        Column("id", Integer, primary_key=True),
        Column("event_date", Integer),
    )
    metadata.create_all(engine)

    in_minute = datetime(2020, 1, 1, 0, 0, 30, tzinfo=timezone.utc)
    next_minute = datetime(2020, 1, 1, 0, 1, 10, tzinfo=timezone.utc)

    with engine.begin() as conn:
        conn.execute(
            table.insert(),
            [
                {"id": 1, "event_date": int(in_minute.timestamp())},
                {"id": 2, "event_date": int(next_minute.timestamp())},
            ],
        )

    yield engine, table

    engine.dispose()


class TestSearchAndCount:
    """searchAndCount 関数のテスト"""

    def test_returns_total_without_pagination(
        self, sample_table_engine: tuple[Engine, Table]
    ) -> None:
        """検索結果はページングされ、総件数は全体を返す"""
        # 準備
        engine, table = sample_table_engine
        model = SearchModel(
            filter=FilterModel(
                items=[
                    FilterItem(
                        field="status",
                        operator="=",
                        value="active",
                    )
                ],
                logicOperator=None,
            ),
            sort=[SortItem(field="name", direction="asc")],
            start=1,
            limit=1,
        )

        # 実行
        search_stmt, count_stmt = searchAndCount(table, model)
        with engine.connect() as conn:
            rows = conn.execute(search_stmt).mappings().all()
            total = conn.execute(count_stmt).scalar_one()

        # 検証
        assert total == 2
        assert len(rows) == 1
        assert rows[0]["name"] == "beta"

    def test_filter_date_is_minute_range(
        self, date_table_engine: tuple[Engine, Table]
    ) -> None:
        """date項目のisが分単位の範囲で判定されることを確認"""
        engine, table = date_table_engine
        minute_start = datetime(2020, 1, 1, 0, 0, 0, tzinfo=timezone.utc)

        model = SearchModel(
            filter=FilterModel(
                items=[
                    FilterItem(
                        field="event_date",
                        operator="is",
                        value=int(minute_start.timestamp()),
                    )
                ],
                logicOperator=None,
            ),
            start=0,
            limit=10,
        )

        search_stmt, count_stmt = searchAndCount(table, model)
        with engine.connect() as conn:
            rows = conn.execute(search_stmt).mappings().all()
            total = conn.execute(count_stmt).scalar_one()

        assert total == 1
        assert len(rows) == 1
        assert rows[0]["id"] == 1

    def test_filter_date_not_minute_range(
        self, date_table_engine: tuple[Engine, Table]
    ) -> None:
        """date項目のnotが分単位の範囲で判定されることを確認"""
        engine, table = date_table_engine
        minute_start = datetime(2020, 1, 1, 0, 0, 0, tzinfo=timezone.utc)

        model = SearchModel(
            filter=FilterModel(
                items=[
                    FilterItem(
                        field="event_date",
                        operator="not",
                        value=int(minute_start.timestamp()),
                    )
                ],
                logicOperator=None,
            ),
            start=0,
            limit=10,
        )

        search_stmt, count_stmt = searchAndCount(table, model)
        with engine.connect() as conn:
            rows = conn.execute(search_stmt).mappings().all()
            total = conn.execute(count_stmt).scalar_one()

        assert total == 1
        assert len(rows) == 1
        assert rows[0]["id"] == 2

    def test_filter_date_after_minute_range(
        self, date_table_engine: tuple[Engine, Table]
    ) -> None:
        """date項目のafterが分単位の境界で判定されることを確認"""
        engine, table = date_table_engine
        minute_start = datetime(2020, 1, 1, 0, 0, 0, tzinfo=timezone.utc)

        model = SearchModel(
            filter=FilterModel(
                items=[
                    FilterItem(
                        field="event_date",
                        operator="after",
                        value=int(minute_start.timestamp()),
                    )
                ],
                logicOperator=None,
            ),
            start=0,
            limit=10,
        )

        search_stmt, count_stmt = searchAndCount(table, model)
        with engine.connect() as conn:
            rows = conn.execute(search_stmt).mappings().all()
            total = conn.execute(count_stmt).scalar_one()

        assert total == 1
        assert len(rows) == 1
        assert rows[0]["id"] == 2

    def test_filter_date_on_or_after_minute_range(
        self, date_table_engine: tuple[Engine, Table]
    ) -> None:
        """date項目のonOrAfterが値以上で判定されることを確認"""
        engine, table = date_table_engine
        minute_start = datetime(2020, 1, 1, 0, 0, 0, tzinfo=timezone.utc)

        model = SearchModel(
            filter=FilterModel(
                items=[
                    FilterItem(
                        field="event_date",
                        operator="onOrAfter",
                        value=int(minute_start.timestamp()),
                    )
                ],
                logicOperator=None,
            ),
            start=0,
            limit=10,
        )

        search_stmt, count_stmt = searchAndCount(table, model)
        with engine.connect() as conn:
            rows = conn.execute(search_stmt).mappings().all()
            total = conn.execute(count_stmt).scalar_one()

        assert total == 2
        assert len(rows) == 2
        assert [row["id"] for row in rows] == [1, 2]

    def test_filter_date_before_minute_range(
        self, date_table_engine: tuple[Engine, Table]
    ) -> None:
        """date項目のbeforeが値未満で判定されることを確認"""
        engine, table = date_table_engine
        minute_start = datetime(2020, 1, 1, 0, 0, 0, tzinfo=timezone.utc)

        model = SearchModel(
            filter=FilterModel(
                items=[
                    FilterItem(
                        field="event_date",
                        operator="before",
                        value=int(minute_start.timestamp()),
                    )
                ],
                logicOperator=None,
            ),
            start=0,
            limit=10,
        )

        search_stmt, count_stmt = searchAndCount(table, model)
        with engine.connect() as conn:
            rows = conn.execute(search_stmt).mappings().all()
            total = conn.execute(count_stmt).scalar_one()

        assert total == 0
        assert len(rows) == 0

    def test_filter_date_on_or_before_minute_range(
        self, date_table_engine: tuple[Engine, Table]
    ) -> None:
        """date項目のonOrBeforeが分単位の境界で判定されることを確認"""
        engine, table = date_table_engine
        minute_start = datetime(2020, 1, 1, 0, 0, 0, tzinfo=timezone.utc)

        model = SearchModel(
            filter=FilterModel(
                items=[
                    FilterItem(
                        field="event_date",
                        operator="onOrBefore",
                        value=int(minute_start.timestamp()),
                    )
                ],
                logicOperator=None,
            ),
            start=0,
            limit=10,
        )

        search_stmt, count_stmt = searchAndCount(table, model)
        with engine.connect() as conn:
            rows = conn.execute(search_stmt).mappings().all()
            total = conn.execute(count_stmt).scalar_one()

        assert total == 1
        assert len(rows) == 1
        assert rows[0]["id"] == 1
