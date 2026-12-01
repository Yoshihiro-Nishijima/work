# ruff: noqa: B009
from contextlib import suppress
from enum import StrEnum
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, RootModel

from .enum import Tone


class Category(StrEnum):
    V_LINE = "V-Line"
    H_LINE = "H-Line"
    HOLE = "Hole"


class _BaseManualLayout(BaseModel):
    model_config = ConfigDict(frozen=True)

    tone: Tone = Field(Tone.CLEAR)


class VLine(_BaseManualLayout):
    model_config = ConfigDict(extra="allow")

    category: Literal[Category.V_LINE] = Category.V_LINE
    size_x: float = Field(10.0, alias="sizeX", ge=0.01, le=1000)
    pitch_x: float = Field(25.0, alias="pitchX", ge=0.01, le=1000)
    shift_x: float = Field(12.5, alias="shiftX", ge=0, le=1000)

    def __init__(self, **data: Any):
        with suppress(KeyError):
            data["sizeX"] = data.pop("size_x")

        with suppress(KeyError):
            data["pitchX"] = data.pop("pitch_x")

        with suppress(KeyError):
            data["shiftX"] = data.pop("shift_x")

        match data.get("sizeY"):
            case float():
                pass
            case int(v):
                data["sizeY"] = float(v)
            case _:
                data["sizeY"] = self.model_fields["size_x"].get_default()

        match data.get("pitchY"):
            case float():
                pass
            case int(v):
                data["pitchY"] = float(v)
            case _:
                data["pitchY"] = self.model_fields["pitch_x"].get_default()

        match data.get("shiftY"):
            case float():
                pass
            case int(v):
                data["shiftY"] = float(v)
            case _:
                data["shiftY"] = self.model_fields["shift_x"].get_default()

        super().__init__(**data)

    @property
    def size_y(self) -> float:
        return getattr(self, "sizeY")

    @property
    def pitch_y(self) -> float:
        return getattr(self, "pitchY")

    @property
    def shift_y(self) -> float:
        return getattr(self, "shiftY")


class HLine(_BaseManualLayout):
    model_config = ConfigDict(extra="allow")

    category: Literal[Category.H_LINE] = Category.H_LINE
    size_y: float = Field(10.0, alias="sizeY", ge=0.01, le=1000)
    pitch_y: float = Field(25.0, alias="pitchY", ge=0.01, le=1000)
    shift_y: float = Field(12.5, alias="shiftY", ge=0, le=1000)

    def __init__(self, **data: Any):
        with suppress(KeyError):
            data["sizeY"] = data.pop("size_y")

        with suppress(KeyError):
            data["pitchY"] = data.pop("pitch_y")

        with suppress(KeyError):
            data["shiftY"] = data.pop("shift_y")

        match data.get("sizeX"):
            case float():
                pass
            case int(v):
                data["sizeX"] = float(v)
            case _:
                data["sizeX"] = self.model_fields["size_y"].get_default()

        match data.get("pitchX"):
            case float():
                pass
            case int(v):
                data["pitchX"] = float(v)
            case _:
                data["pitchX"] = self.model_fields["pitch_y"].get_default()

        match data.get("shiftX"):
            case float():
                pass
            case int(v):
                data["shiftX"] = float(v)
            case _:
                data["shiftX"] = self.model_fields["shift_y"].get_default()

        super().__init__(**data)

    @property
    def size_x(self) -> float:
        return getattr(self, "sizeX")

    @property
    def pitch_x(self) -> float:
        return getattr(self, "pitchX")

    @property
    def shift_x(self) -> float:
        return getattr(self, "shiftX")


class Hole(_BaseManualLayout):
    category: Literal[Category.HOLE] = Category.HOLE
    size_x: float = Field(10.0, alias="sizeX", ge=0.01, le=100)
    size_y: float = Field(10.0, alias="sizeY", ge=0.01, le=1000)
    pitch_x: float = Field(25.0, alias="pitchX", ge=0.01, le=1000)
    pitch_y: float = Field(25.0, alias="pitchY", ge=0.01, le=1000)
    shift_x: float = Field(12.5, alias="shiftX", ge=0, le=1000)
    shift_y: float = Field(12.5, alias="shiftY", ge=0, le=1000)

    def __init__(self, **data: Any):
        with suppress(KeyError):
            data["sizeX"] = data.pop("size_x")

        with suppress(KeyError):
            data["sizeY"] = data.pop("size_y")

        with suppress(KeyError):
            data["pitchX"] = data.pop("pitch_x")

        with suppress(KeyError):
            data["pitchY"] = data.pop("pitch_y")

        with suppress(KeyError):
            data["shiftX"] = data.pop("shift_x")

        with suppress(KeyError):
            data["shiftY"] = data.pop("shift_y")

        super().__init__(**data)


class ManualLayout(RootModel):
    model_config = ConfigDict(frozen=True)

    root: VLine | HLine | Hole = Field(default_factory=Hole, discriminator="category")

    @property
    def category(self) -> Category:
        return self.root.category

    @property
    def tone(self):
        return self.root.tone

    @property
    def size_x(self):
        return self.root.size_x

    @property
    def size_y(self):
        return self.root.size_y

    @property
    def pitch_x(self):
        return self.root.pitch_x

    @property
    def pitch_y(self):
        return self.root.pitch_y

    @property
    def shift_x(self):
        return self.root.shift_x

    @property
    def shift_y(self):
        return self.root.shift_y
