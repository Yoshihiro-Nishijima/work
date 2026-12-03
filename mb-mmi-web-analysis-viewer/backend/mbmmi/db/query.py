from collections.abc import Iterable
from datetime import datetime, timedelta
from typing import Any, Callable, Literal, TypeVarTuple

from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import (
    JSON,
    Column,
    FromClause,
    Select,
    and_,
    case,
    exists,
    func,
    or_,
    select,
)
from sqlalchemy.sql.elements import (
    BinaryExpression,
    BooleanClauseList,
    ColumnElement,
)

_Ts = TypeVarTuple("_Ts")  # type: ignore[misc]

FilterOperator = Literal[
    "=",
    "!=",
    "<",
    "<=",
    ">",
    ">=",
    "is",
    "not",
    "isEmpty",
    "isNotEmpty",
    "isAnyOf",
    "isNotAnyOf",
    "contains",
    "equals",
    "startsWith",
    "endsWith",
    "after",
    "onOrAfter",
    "before",
    "onOrBefore",
]


# https://mui.com/x/api/data-grid/grid-filter-item/
class FilterItem(BaseModel):
    model_config = ConfigDict(frozen=True)

    field: str = Field(..., description="項目名")
    operator: FilterOperator = Field(..., description="判定条件")
    value: Any | None = Field(default=None, description="値")


# https://mui.com/x/api/data-grid/grid-filter-model/
class FilterModel(BaseModel):
    model_config = ConfigDict(frozen=True, populate_by_name=True)

    items: list[FilterItem] = Field(..., description="検索条件")
    logic_operator: Literal["and", "or"] | None = Field(
        None, alias="logicOperator", description="論理演算子"
    )


def _compare(
    column: ColumnElement[Any] | None, operator: FilterOperator, value: Any, field: str
) -> BinaryExpression[bool] | BooleanClauseList | ColumnElement[bool] | None:
    if column is None:
        return None
    match operator:
        case "=" | "equals":
            return column == value
        case "!=":
            return column != value
        case "<":
            return column < value
        case "<=":
            return column <= value
        case ">":
            return column > value
        case ">=":
            return column >= value
        case "is":
            # "date"を含む項目は日時扱いとし、valueの分の範囲で比較する(秒を切り捨てて比較)
            if "date" in field.lower():
                date_time = datetime.fromtimestamp(value)
                next_time = date_time + timedelta(minutes=1)
                return and_(
                    date_time.timestamp() <= column, column < next_time.timestamp()
                )
            else:
                return column.is_(value)
        case "not":
            # "date"を含む項目は日時扱いとし、valueの分の範囲で比較する(秒を切り捨てて比較)
            if "date" in field.lower():
                date_time = datetime.fromtimestamp(value)
                next_time = date_time + timedelta(minutes=1)
                return or_(
                    column < date_time.timestamp(), next_time.timestamp() <= column
                )
            else:
                return column.is_not(value)
        case "isEmpty":
            return column.is_(None) | (column == "")
        case "isNotEmpty":
            return column.is_not(None) | (column != "")
        case "isAnyOf":
            return column.in_(value)
        case "isNotAnyOf":
            return column.not_in(value)
        case "contains":
            return column.contains(value, autoescape=True)
        case "startsWith":
            return column.startswith(value, autoescape=True)
        case "endsWith":
            return column.endswith(value, autoescape=True)
        case "after":
            # column >= 次の分の00秒
            date_time = datetime.fromtimestamp(value)
            next_time = date_time + timedelta(minutes=1)
            return column >= next_time.timestamp()
        case "onOrAfter":
            return column >= value
        case "before":
            return column < value
        case "onOrBefore":
            # colomn < 次の分の00秒
            date_time = datetime.fromtimestamp(value)
            next_time = date_time + timedelta(minutes=1)
            return column < next_time.timestamp()
        case _:
            return None


def _compare_layers(table: FromClause, value_list: Iterable[Any]):
    json_each_query = func.json_each(table.c.layers).table_valued("value")
    # 指定 Layerが重複している場合もあるのでここで除外
    condition = json_each_query.c.value.in_(set(value_list))
    subquery = select(1).where(condition)

    return exists(subquery)


def generate_filter_comps(
    table: FromClause, items: list[FilterItem]
) -> list[BinaryExpression[bool] | BooleanClauseList | ColumnElement[bool]]:
    """フィルタ条件リストのWHERE句用条件リスト変換

    Args:
        table (FromClause)      : テーブル
        items (list[FilterItem]): フィルタ条件リスト

    Returns:
        list[BinaryExpression[bool] | BooleanClauseList | ColumnElement[bool]]:
            WHERE句用条件リスト
    """
    comps = []
    if not items:
        return comps
    for item in items:
        column = table.c.get(item.field)
        # if isinstance(column.type, JSON):
        if column is not None and isinstance(column.type, JSON):
            # JSONタイプのカラムはlayersのみ。種類が増えた場合は要対応
            result = _compare_layers(table, item.value)
        else:
            result = _compare(column, item.operator, item.value, item.field)

        if result is not None:
            comps.append(result)

    return comps


def filter_(  # type: ignore[return]
    stmt: Select[tuple[*_Ts]],  # type: ignore[valid-type]
    table: FromClause,
    model: FilterModel,
) -> Select[tuple[*_Ts]]:  # type: ignore[valid-type]
    comps = generate_filter_comps(table, model.items)

    match comps:
        case []:
            return stmt
        case _ if model.logic_operator == "and":
            return stmt.where(*comps)
        case _:
            return stmt.where(or_(*comps))


class SortItem(BaseModel):
    field: str = Field(..., description="項目名")
    direction: Literal["asc", "desc"] | None = Field(..., description="ソート順")


# 特別なソート処理を定義 (テーブル名, カラム名) をキーにする
custom_sort_rules: dict[tuple[str, str], Callable[[Column], Column]] = {
    # Results.reExecuted の場合は 1 以上を同列扱い
    ("Results", "reExecuted"): lambda col: case((col >= 1, 1), else_=0)
}


def sort_(
    stmt: Select[tuple[*_Ts]],  # type: ignore[valid-type]
    table: FromClause,
    items: Iterable[SortItem],
) -> Select[tuple[*_Ts]]:  # type: ignore[valid-type]
    columns = ((table.c.get(item.field), item.direction) for item in items)

    orders = []
    for column, direction in columns:
        if column is None:
            continue

        handler = custom_sort_rules.get((table.name, column.name), lambda col: col)
        sort_column = handler(column)

        # 昇順・降順の指定
        if direction == "desc":
            order = sort_column.desc().nulls_last()
        else:
            order = sort_column.asc().nulls_first()
        orders.append(order)
    return stmt.order_by(*orders)


class PaginationModel(BaseModel):
    model_config = ConfigDict(frozen=True)

    start: int = Field(0, ge=0, description="レコード取得開始位置")
    limit: int = Field(..., ge=1, description="レコード取得数上限値")

    @property
    def offset(self):
        return self.start


def paginate(
    stmt: Select[tuple[*_Ts]],  # type: ignore[valid-type]
    model: PaginationModel,
    *,
    total_label: str = "total",
):
    cte = stmt.cte()
    total = select(func.count()).select_from(cte).scalar_subquery().label(total_label)
    return select(total, cte).limit(model.limit).offset(model.offset)


class SearchModel(PaginationModel):
    model_config = ConfigDict(frozen=True)

    filter: FilterModel | None = Field(default=None, description="検索条件")
    sort: list[SortItem] | None = Field(default=None, description="ソート条件")


def searchAndCount(
    table: FromClause,
    model: SearchModel,
    *,
    total_label: str = "total",
):
    """検索用と総件数取得用のステートメントを作成する。

    Args:
        table (FromClause): 対象テーブル
        model (SearchModel): 検索条件
        total_label (str): 総件数ラベル

    Returns:
        tuple[Select[Any], Select[Any]]: 検索用、総件数取得用の順で返す
    """
    stmt: Select[Any] = select(table)
    count_stmt: Select[Any] = select(func.count().label(total_label)).select_from(table)
    if model.filter:
        stmt = filter_(stmt, table, model.filter)
        count_stmt = filter_(count_stmt, table, model.filter)

    if model.sort:
        stmt = sort_(stmt, table, model.sort)

    stmt = stmt.limit(model.limit).offset(model.offset)

    return stmt, count_stmt


def search(
    table: FromClause,
    model: SearchModel,
    *,
    total_label: str = "total",
):
    stmt: Select[Any] = select(table)

    if model.filter:
        stmt = filter_(stmt, table, model.filter)

    if model.sort:
        stmt = sort_(stmt, table, model.sort)

    stmt = paginate(stmt, model, total_label=total_label)

    return stmt


def replace_field_values(src, value_mapping: dict):
    """
    JSON/モデル中の "field" 値を再帰的に置換。

    Args:
        src: None / dict / list / Pydantic BaseModel / プリミティブ
        value_mapping: 置換マップ (例: 表示名→DB列名)

    Returns:
        置換後の同構造オブジェクト。Pydantic モデルは可能なら復元。

    Note:
        完全一致のキー置換のみ。Pydantic モデルは dump/validate で処理。
    """
    if src is None:
        return None

    try:
        # pydantic を遅延インポート
        import pydantic
    except Exception:
        pydantic = None  # type: ignore

    def _replace_value(value: str) -> str:
        # マッピングに一致すれば置換
        return value_mapping.get(value, value)

    def _recurse(obj):
        if pydantic is not None and isinstance(obj, pydantic.BaseModel):
            data = obj.model_dump()
            replaced = _recurse(data)
            try:
                return obj.__class__.model_validate(replaced)
            except Exception:
                return replaced

        if isinstance(obj, list):
            return [_recurse(item) for item in obj]

        if isinstance(obj, dict):
            out = {}
            for k, v in obj.items():
                if k == "field" and isinstance(v, str):
                    out[k] = _replace_value(v)
                else:
                    out[k] = _recurse(v)
            return out

        return obj

    return _recurse(src)
