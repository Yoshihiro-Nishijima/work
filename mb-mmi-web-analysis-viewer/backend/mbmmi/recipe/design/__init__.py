# ruff: noqa: B009
from collections import Counter
from contextlib import contextmanager, suppress
from contextvars import ContextVar
from typing import Any, Callable, Final, Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    RootModel,
    ValidationError,
    field_validator,
)
from pydantic_core import InitErrorDetails

from .custom import ManualLayout
from .enum import DesignType, LayerType, Process, Tone
from .imported import DesignLayer

__all__ = [
    "Custom",
    "Design",
    "DesignLayer",
    "DesignType",
    "Imported",
    "LayerType",
    "Process",
    "Tone",
]

MAX_TYPE_LAYER_COUNT = 9

# ContextVar for is_design_imported, defaulting to a permissive lambda
_DESIGN_IMPORTED_VAR: Final[ContextVar[Callable[[str], bool]]] = ContextVar(
    "is_design_imported", default=lambda _: True
)


@contextmanager
def design_imported_context(is_design_imported: Callable[[str], bool]):
    """Context manager to set the is_design_imported callable for validation."""
    token = _DESIGN_IMPORTED_VAR.set(is_design_imported)
    try:
        yield
    finally:
        _DESIGN_IMPORTED_VAR.reset(token)


class Imported(BaseModel):
    model_config = ConfigDict(frozen=True, extra="allow")

    enabled: bool = False
    design_type: Literal[DesignType.IMPORTED] = Field(
        DesignType.IMPORTED, alias="designType"
    )
    design_data: str = Field(
        "",
        alias="designData",
        min_length=1,
        max_length=100,
        pattern=r"^[-_a-zA-Z0-9]*$",
    )
    cell_name: str = Field(
        "", alias="cellName", max_length=40, pattern=r"^[-_a-zA-Z0-9]*$"
    )
    offset_x: float = Field(0.0, alias="offsetX", ge=-30000000, le=30000000)
    offset_y: float = Field(0.0, alias="offsetY", ge=-30000000, le=30000000)
    design_layer: list[DesignLayer] = Field(
        default_factory=list, alias="designLayer", min_length=1
    )

    def __init__(self, **data: Any):
        with suppress(KeyError):
            data["designType"] = data.pop("design_type")

        with suppress(KeyError):
            data["designData"] = data.pop("design_data")

        with suppress(KeyError):
            data["cellName"] = data.pop("cell_name")

        with suppress(KeyError):
            data["offsetX"] = data.pop("offset_x")

        with suppress(KeyError):
            data["offsetY"] = data.pop("offset_y")

        with suppress(KeyError):
            data["designLayer"] = data.pop("design_layer")

        match data.get("manualLayout"):
            case dict() as v:  # type: ignore
                try:
                    data["manualLayout"] = ManualLayout.model_validate(v)
                except ValidationError:
                    data["manualLayout"] = Custom.model_fields[
                        "manual_layout"
                    ].get_default()
            case ManualLayout() as v:
                data["manualLayout"] = v.copy()
            case _:
                data["manualLayout"] = Custom.model_fields["manual_layout"].get_default(
                    call_default_factory=True
                )

        super().__init__(**data)

    @property
    def manual_layout(self) -> ManualLayout:
        return getattr(self, "manualLayout")

    @field_validator("design_data", mode="after")
    @classmethod
    def validate_design_data(cls, v: str, info) -> str:
        """
        `design_data`フィールドに対するバリデーション処理。
        DesignDataServerに問い合わせし、statusがImportedであること

        Args:
            v (str): バリデーション対象の design_data。

        Returns:
            str: バリデーションを通過した design_data。

        """
        if _DESIGN_IMPORTED_VAR.get()(v):
            return v

        raise ValidationError.from_exception_data(
            "design_data",
            [
                InitErrorDetails(
                    type="value_error",
                    loc=(),
                    input=v,
                    ctx={"error": f"'{v}' is not imported."},
                )
            ],
        )

    @field_validator("design_layer")
    @classmethod
    def validate_design_layer(cls, v: list[DesignLayer]) -> list[DesignLayer]:
        """
        `design_layer` フィールドに対するバリデーション処理。

        - 各LayerTypeのDesignLayer件数が上限件数を超過しているか
        - LayerNo と DataType の組み合わせが重複していないか
        - Typeごとの先頭DesignLayerのProcessがNormalか

        Args:
            v (list[DesignLayer]): バリデーション対象の DesignLayer のリスト。

        Returns:
            list[DesignLayer]: バリデーションを通過した DesignLayer のリスト。
        """

        errors = []

        # LayerType 件数チェック
        type_counts = Counter(layer.type for layer in v)
        for layer_type, count in type_counts.items():
            if count > MAX_TYPE_LAYER_COUNT:
                error_message = (
                    f"Too many layers of type '{layer_type}'."
                    f"Maximum allowed is {MAX_TYPE_LAYER_COUNT}."
                )
                errors.append(
                    InitErrorDetails(
                        type="value_error",
                        loc=(),
                        input=v,
                        ctx={"error": error_message},
                    )
                )

        # LayerNo, DataType の重複チェック
        keys = set()
        for i, design_layer in enumerate(v):
            for j, layer in enumerate(design_layer.layers):
                key = (layer.layer_no, layer.datatype)
                if key in keys:
                    error_message = (
                        f"Duplicate LayerNo/DataType combination found: "
                        f"LayerNo={layer.layer_no}, DataType={layer.datatype}. "
                    )
                    errors.append(
                        InitErrorDetails(
                            type="value_error",
                            loc=(i, "layers", j),
                            input=v,
                            ctx={"error": error_message},
                        )
                    )
                else:
                    keys.add(key)

        # Typeごとの先頭DesignLayerのProcessがNormalかチェック
        types = set()
        for i, design_layer in enumerate(v):
            if design_layer.type not in types:
                types.add(design_layer.type)
                if design_layer.process != Process.NORMAL:
                    error_message = (
                        f"The first DesignLayer of type '{design_layer.type}'"
                        f" must have Process=Normal."
                    )
                    errors.append(
                        InitErrorDetails(
                            type="value_error",
                            loc=(i,),
                            input=v,
                            ctx={"error": error_message},
                        )
                    )

        if errors:
            raise ValidationError.from_exception_data("design_layer", errors)

        return v


class Custom(BaseModel):
    model_config = ConfigDict(frozen=True, extra="allow")

    enabled: bool = False
    design_type: Literal[DesignType.CUSTOM] = Field(
        DesignType.CUSTOM, alias="designType"
    )
    manual_layout: ManualLayout = Field(
        default_factory=ManualLayout, alias="manualLayout"
    )

    def __init__(self, **data: Any):
        with suppress(KeyError):
            data["designType"] = data.pop("design_type")

        with suppress(KeyError):
            data["manualLayout"] = data.pop("manual_layout")

        if not isinstance(data.get("designData"), str):
            data["designData"] = Imported.model_fields["design_data"].get_default()

        if not isinstance(data.get("cellName"), str):
            data["cellName"] = Imported.model_fields["cell_name"].get_default()

        match data.get("offsetX"):
            case float():
                pass
            case int(v):
                data["offsetX"] = float(v)
            case _:
                data["offsetX"] = Imported.model_fields["offset_x"].get_default()

        match data.get("offsetY"):
            case float():
                pass
            case int(v):
                data["offsetY"] = float(v)
            case _:
                data["offsetY"] = Imported.model_fields["offset_y"].get_default()

        try:
            data["designLayer"] = DesignLayer.model_validate(data.get("designLayer"))
        except ValidationError:
            data["designLayer"] = Imported.model_fields["design_layer"].get_default(
                call_default_factory=True
            )

        super().__init__(**data)

    @property
    def design_data(self) -> str:
        return getattr(self, "designData")

    @property
    def cell_name(self) -> str:
        return getattr(self, "cellName")

    @property
    def offset_x(self) -> float:
        return getattr(self, "offsetX")

    @property
    def offset_y(self) -> float:
        return getattr(self, "offsetY")

    @property
    def design_layer(self) -> list[DesignLayer]:
        return getattr(self, "designLayer")


class Design(RootModel):
    model_config = ConfigDict(frozen=True)

    root: Imported | Custom = Field(
        default_factory=Imported, discriminator="design_type"
    )

    @property
    def enabled(self) -> bool:
        try:
            return self.root.enabled
        except AttributeError:
            return False

    @property
    def design_type(self) -> DesignType:
        return self.root.design_type

    @property
    def design_data(self):
        return self.root.design_data

    @property
    def cell_name(self):
        return self.root.cell_name

    @property
    def offset_x(self):
        return self.root.offset_x

    @property
    def offset_y(self):
        return self.root.offset_y

    @property
    def design_layer(self):
        return self.root.design_layer

    @property
    def manual_layout(self):
        return self.root.manual_layout
