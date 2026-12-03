from fastapi import APIRouter
from fastapi.responses import ORJSONResponse
from pydantic import BaseModel, Field

router = APIRouter()


class NodeRecord(BaseModel):
    """ノード"""

    name: str = Field(..., description="ノード名")
    state: str = Field(..., description="状態")
    cpus: int = Field(..., description="cpus")
    memory_gib: float = Field(..., alias="memoryGiB", description="メモリ(GiB)")


class NodePage(BaseModel):
    """ノード一覧用"""

    nodes: list[NodeRecord] = Field(..., description="nodes")


@router.get(
    "",
    response_model=NodePage,
    response_description="nodesリスト",
)
def get_nodes():
    """nodesリスト取得

    **データソース**
    ダミーデータ

    """

    return ORJSONResponse(
        NodePage(
            nodes=[
                NodeRecord(name="comp1", state="offline", cpus=40, memoryGiB=251.1),
                NodeRecord(name="comp9", state="free", cpus=20, memoryGiB=251.1),
                NodeRecord(name="comp3", state="free", cpus=30, memoryGiB=281.1),
            ]
        ).model_dump(by_alias=True)
    )
