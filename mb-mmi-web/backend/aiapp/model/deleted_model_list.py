from pydantic import BaseModel


class GenerationItem(BaseModel):
    modelName: str  # noqa: N815 外部パラメータのため
    generationName: str | None  # noqa: N815 外部パラメータのため


class TargetList(BaseModel):
    items: list[GenerationItem]


class DeletedModelList(BaseModel):
    deleted: TargetList
    locked: TargetList
