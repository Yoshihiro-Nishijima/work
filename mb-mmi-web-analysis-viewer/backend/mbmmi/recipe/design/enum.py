from enum import StrEnum


class DesignType(StrEnum):
    IMPORTED = "Imported"
    CUSTOM = "Custom"


class LayerType(StrEnum):
    TARGET = "Target"
    LOWER = "Lower"
    LOWER2 = "Lower2"
    REFERENCE = "Reference"


class Tone(StrEnum):
    CLEAR = "Clear"
    Dark = "Dark"


class Process(StrEnum):
    NORMAL = "Normal"
    CUTTING = "Cutting"
