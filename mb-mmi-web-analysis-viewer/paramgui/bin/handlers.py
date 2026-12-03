from collections.abc import Callable
from dataclasses import dataclass
from typing import Self

from annotated_types import Ge, Gt, Le, Lt
from gi.repository.GLib import source_remove, timeout_add
from gi.repository.Gtk import Entry, Widget
from pydantic.fields import FieldInfo


def debounce(func: Callable[..., None], wait) -> Callable[..., None]:
    timer_id: int | None = None

    def debounced(*args):
        def callback():
            nonlocal timer_id

            timer_id = None
            func(*args)

            return False

        nonlocal timer_id

        if timer_id:
            source_remove(timer_id)

        timer_id = timeout_add(wait, callback)

    return debounced


def sensitive_setter(*widgets: Widget) -> Callable[[bool], None]:
    def set_sensitive(sensitive: bool) -> None:
        for widget in widgets:
            widget.set_sensitive(sensitive)

    return set_sensitive


@dataclass(eq=False, frozen=True)
class IntEntryRange:
    ge: int
    le: int

    @classmethod
    def from_pydantic_field_info(cls, field_info: FieldInfo) -> Self:
        ge = 0
        le = 0

        for m in field_info.metadata:
            match m:
                case Ge(ge=v):
                    ge = int(v)  # type: ignore[call-overload]
                case Gt(gt=v):
                    ge = int(v) + 1  # type: ignore[call-overload]
                case Le(le=v):
                    le = int(v)  # type: ignore[call-overload]
                case Lt(lt=v):
                    ge = int(v) - 1  # type: ignore[call-overload]

        return cls(ge, le)

    @property
    def max_length(self) -> int:
        return max(len(str(self.ge)), len(str(self.le)))

    @property
    def label(self) -> str:
        return f"({self.ge} – {self.le})"

    def clamp(self, text: str) -> str:
        try:
            value = int(text)
        except ValueError:
            return text

        if value < self.ge:
            return str(self.ge)
        elif value > self.le:
            return str(self.le)
        else:
            return text


@dataclass(eq=False, frozen=True)
class FloatEntryRange:
    ge: float
    le: float
    format_spec: str = ""

    @classmethod
    def from_pydantic_field_info(
        cls, field_info: FieldInfo, format_spec: str = ""
    ) -> Self:
        ge = 0.0
        le = 0.0

        for m in field_info.metadata:
            match m:
                case Ge(ge=v):
                    ge = float(v)  # type: ignore[arg-type]
                case Le(le=v):
                    le = float(v)  # type: ignore[arg-type]

        return cls(ge, le, format_spec)

    @property
    def max_length(self) -> int:
        return max(
            len(format(self.ge, self.format_spec)),
            len(format(self.le, self.format_spec)),
        )

    @property
    def label(self) -> str:
        return (
            f"({format(self.ge, self.format_spec)} – "
            f" {format(self.le, self.format_spec)})"
        )

    def clamp(self, text: str) -> str:
        try:
            value = float(text)
        except ValueError:
            return text

        if value < self.ge:
            return format(self.ge, self.format_spec)
        elif value > self.le:
            return format(self.le, self.format_spec)
        else:
            return format(value, self.format_spec)


def on_number_entry_focus_out(
    entry: Entry, _event, entry_range: IntEntryRange | FloatEntryRange
) -> bool:
    text = entry_range.clamp(current := entry.get_text())

    if text != current:
        entry.set_text(text)

    return False


def on_int_entry_insert_text(
    entry: Entry, new_text: str, _new_text_length: int, position: int
) -> int:
    index = entry.get_position()
    text = entry.get_text()
    text = f"{text[:index]}{new_text}{text[index:]}"

    try:
        value = int(text)
    except ValueError:
        if text != "-":
            entry.stop_emission_by_name("insert-text")
    else:
        if value < 0:
            if text[1] == "0":
                entry.stop_emission_by_name("insert-text")
        else:
            if len(text) > 1 and text.startswith("0"):
                entry.stop_emission_by_name("insert-text")

    return position


def on_positive_int_entry_insert_text(
    entry: Entry, new_text: str, _new_text_length: int, position: int
) -> int:
    index = entry.get_position()
    text = entry.get_text()
    text = f"{text[:index]}{new_text}{text[index:]}"

    try:
        if int(text) < 0:
            entry.stop_emission_by_name("insert-text")
        elif len(text) > 1 and text.startswith("0"):
            entry.stop_emission_by_name("insert-text")
    except ValueError:
        entry.stop_emission_by_name("insert-text")

    return position


def on_positive_float_entry_insert_text(
    entry: Entry, new_text: str, _new_text_length: int, position: int
) -> int:
    index = entry.get_position()
    text = entry.get_text()
    text = f"{text[:index]}{new_text}{text[index:]}"

    try:
        if float(text) < 0:
            entry.stop_emission_by_name("insert-text")
        elif len(text) > 1 and text[0] == "0" and text[1] != ".":
            entry.stop_emission_by_name("insert-text")
    except ValueError:
        entry.stop_emission_by_name("insert-text")

    return position
