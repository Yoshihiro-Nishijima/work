from collections.abc import Iterable, Sequence
from typing import TYPE_CHECKING, Any, Final

from cairo import LineCap
from gi.repository.Gdk import RGBA
from gi.repository.Gtk import Box, DrawingArea, Entry, Grid, Label, Orientation, Widget
from handlers import (
    FloatEntryRange,
    on_number_entry_focus_out,
    on_positive_float_entry_insert_text,
)
from mbmmi.env import Settings
from orjson import JSONDecodeError, loads

if TYPE_CHECKING:
    import cairo


class _SegmentationColor:
    def __init__(self):
        self._rgba = RGBA()
        self._da = DrawingArea()
        self._da.connect("draw", self._draw)

    @property
    def widget(self) -> Widget:
        return self._da

    @property
    def color(self) -> str:
        return self._rgba.to_string()

    @color.setter
    def color(self, spec: str) -> None:
        self._rgba.parse(spec)
        self._da.queue_draw()

    def _draw(self, da: DrawingArea, cr: "cairo.Context") -> bool:
        height = da.get_allocated_height()
        y = height / 2
        cr.set_source_rgb(self._rgba.red, self._rgba.green, self._rgba.blue)
        cr.set_line_cap(LineCap.ROUND)
        cr.set_line_width(height * 2 / 3)
        cr.move_to(12, y)
        cr.line_to(da.get_allocated_width() - 12, y)
        cr.stroke()
        return False


class _Segmentation:
    def __init__(self, entry_range: FloatEntryRange, color: str):
        self._sensitivity = "100.0"
        self._color = _SegmentationColor()
        self._color.color = color
        self._entry = Entry(max_length=5, width_chars=5, xalign=1)
        self._entry.set_text(self._sensitivity)
        self._entry.connect("insert-text", on_positive_float_entry_insert_text)
        self._entry.connect("focus-out-event", on_number_entry_focus_out, entry_range)

    @property
    def drawing_area(self) -> Widget:
        return self._color.widget

    @property
    def entry(self) -> Widget:
        return self._entry

    @property
    def value(self) -> float | str:
        try:
            return float(self._entry.get_text())
        except ValueError:
            return self._sensitivity

    @value.setter
    def value(self, sensitivity: Any) -> None:
        try:
            self._sensitivity = "100.0" if sensitivity is None else str(sensitivity)
        except (TypeError, ValueError):
            self._sensitivity = "100.0"

        self._entry.set_text(self._sensitivity)


class SegmentationSetting:
    _COLORS: Final[Sequence[str]] = [
        "#000000",
        "#1F77B4",
        "#FF7F0E",
        "#2CA02C",
        "#D62728",
        "#9467BD",
        "#8C564B",
        "#E377C2",
        "#7F7F7F",
        "#BCBD22",
        "#17BECF",
        "#AEC7E8",
        "#FFBB78",
        "#98DF8A",
        "#FF9896",
        "#C5B0D5",
        "#C49C94",
        "#F7B6D2",
        "#C7C7C7",
        "#DBDB8D",
        "#9EDAE5",
    ]
    _MAX_ROWS: Final[int] = 5

    @staticmethod
    def _create_grid() -> Grid:
        grid = Grid(column_spacing=2)
        grid.attach(Label(label="Segment "), 0, 0, 1, 1)
        grid.attach(Label(label="Sensitivity [%]"), 1, 0, 1, 1)
        return grid

    def __init__(self, *, margin_start: int = 0, settings: Settings | None = None):
        self._settings = settings if settings else Settings()

        entry_range = FloatEntryRange(0.0, 100.0, ".1f")
        self._segmentations = [
            _Segmentation(entry_range, color) for color in self._COLORS[1:11]
        ]
        self._box = Box(
            orientation=Orientation.HORIZONTAL, spacing=20, margin_start=margin_start
        )
        self._grids = [self._create_grid() for _ in range(10 // self._MAX_ROWS)]
        self._size = 0

        self.set_size(10)

    @property
    def widget(self) -> Widget:
        return self._box

    @property
    def value(self) -> Sequence[float | str]:
        return [
            segmentation.value for segmentation in self._segmentations[: self._size]
        ]

    @value.setter
    def value(self, sensitivities: Iterable[Any]) -> None:
        for sensitivity, segmentation in zip(
            sensitivities, self._segmentations, strict=False
        ):
            segmentation.value = sensitivity

    def set_size(self, n: int) -> None:
        self._size = n = min(n, len(self._segmentations))

        for grid in reversed(self._grids):
            self._box.remove(grid)

            for i in range(self._MAX_ROWS, 0, -1):
                grid.remove_row(i)

        for grid in self._grids[: (n - 1) // self._MAX_ROWS + 1]:
            self._box.add(grid)

        for i, segmentation in enumerate(self._segmentations[:n]):
            top = i % self._MAX_ROWS + 1
            grid = self._grids[i // self._MAX_ROWS]
            grid.attach(segmentation.drawing_area, 0, top, 1, 1)
            grid.attach(segmentation.entry, 1, top, 1, 1)

    def set_model_name(self, name: str):
        if not name:
            self.set_size(0)
            return

        if "/" in name:
            self.set_size(0)
            return

        try:
            with open(self._settings.d2d_model_path(name).learning_prm()) as f:
                match loads(f.read()):
                    case {
                        "Segmentation": {"Exec": True, "NumberOfSegments": n}
                    } if n > 0:
                        self.set_size(n)
                    case _:
                        self.set_size(0)
        except (JSONDecodeError, OSError, TypeError):
            self.set_size(0)
