"""デザイン情報API"""

from collections.abc import Sequence
from typing import TypedDict

from fastapi import APIRouter
from fastapi.responses import ORJSONResponse

from mbmmi.db.query import SearchModel, searchAndCount
from mbmmi.design import DesignInfo, list_imported_design_names
from webapp.dependencies import DesignDBDep

router = APIRouter()

DesignInfoRecord = TypedDict(  # type: ignore[misc]
    "DesignInfoRecord",
    {str(c.name): c.type.python_type for c in DesignInfo.__mapper__.c},  # type: ignore
)
DesignInfoPage = TypedDict(
    "DesignInfoPage", {"total": int, "designs": list[DesignInfoRecord]}
)


@router.get(
    "",
    response_model=Sequence[str],
    response_description="デザイン名リストをJSON形式で返す",
)
def list_design_names(q: str | None = None, *, conn: DesignDBDep):
    """デザイン名一覧の取得

    **データソース**
        - `design.db/DesignInfo`

    """
    return ORJSONResponse(list_imported_design_names(conn, q))


@router.post(
    "/search",
    response_model=DesignInfoPage,
    response_description="デザイン情報のリストと総件数を返す",
)
def search_designs(model: SearchModel, conn: DesignDBDep):
    """デザイン情報の検索

    **データソース**
        - `design.db/DesignInfo`

    """
    search_stmt, count_stmt = searchAndCount(DesignInfo.__table__, model)
    designs = [dict(row) for row in conn.execute(search_stmt).mappings()]
    total = conn.execute(count_stmt).scalar_one()
    return ORJSONResponse({"total": total, "designs": designs})
