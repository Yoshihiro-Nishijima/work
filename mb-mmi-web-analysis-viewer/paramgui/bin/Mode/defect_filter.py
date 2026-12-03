from collections.abc import Callable, Collection, Iterable, Mapping, Sequence
from contextlib import suppress
from typing import TYPE_CHECKING, Any, TypedDict

from orjson import dumps, loads

if TYPE_CHECKING:
    import cairo

from gi.repository.Gdk import RGBA
from gi.repository.Gtk import (
    Align,
    Box,
    CellRendererText,
    CellRendererToggle,
    CheckButton,
    DrawingArea,
    Entry,
    Frame,
    Grid,
    Label,
    ListBox,
    ListBoxRow,
    ListStore,
    Orientation,
    ScrolledWindow,
    SelectionMode,
    TreePath,
    TreeView,
    TreeViewColumn,
    Widget,
)
from handlers import (
    FloatEntryRange,
    IntEntryRange,
    on_int_entry_insert_text,
    on_number_entry_focus_out,
    on_positive_float_entry_insert_text,
    on_positive_int_entry_insert_text,
)
from mbmmi.env import Settings
from mbmmi.recipe.design import Imported
from mbmmi.recipe.inspection import (
    DefectFilter,
    RangeGrayScale,
    RangeGrayScaleDiff,
    RangeSize,
)


class _DefectColor:
    def __init__(self):
        self._rgba = RGBA()
        self._da = DrawingArea(width_request=18)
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
        size = da.get_allocated_height()
        cr.rectangle(0, 0, size, size)
        cr.set_source_rgb(self._rgba.red, self._rgba.green, self._rgba.blue)
        cr.fill()
        return False


class _DefectRow:
    def __init__(self):
        self._name = Label(width_chars=10, xalign=0)
        self._color = _DefectColor()
        self._box = Box(orientation=Orientation.HORIZONTAL, spacing=5)
        self._box.add(self._color.widget)
        self._box.add(self._name)

    @property
    def widget(self) -> Widget:
        return self._box

    @property
    def name(self) -> str:
        return self._name.get_text()

    @name.setter
    def name(self, name: str) -> None:
        self._name.set_text(name)

    @property
    def color(self) -> str:
        return self._color.color

    @color.setter
    def color(self, color: str) -> None:
        self._color.color = color


class DefectDef(TypedDict):
    name: str
    color: str


class _DefectFilterList:
    def __init__(
        self,
        defs: Iterable[DefectDef],
        on_selection_changed: Callable[[int, int], None],
    ):
        self._listbox = ListBox(valign=Align.START)
        self._rows: dict[ListBoxRow, int] = {}
        self._selected = 0

        for i, d in enumerate(defs):
            defect = _DefectRow()
            defect.name = d["name"]
            defect.color = d["color"]

            row = ListBoxRow()
            row.add(defect.widget)

            self._listbox.add(row)
            self._rows[row] = i

        if self._rows:
            self._listbox.select_row(next(iter(self._rows)))

        self._on_selection_changed = on_selection_changed
        self._listbox.connect("row_selected", self._on_row_selected)

    @property
    def widget(self) -> Widget:
        return self._listbox

    @property
    def selected(self) -> int:
        return self._selected

    def __len__(self) -> int:
        return len(self._rows)

    def _on_row_selected(self, _listbox: ListBox, row: ListBoxRow) -> None:
        old, self._selected = self._selected, self._rows[row]
        if old != self._selected:
            self._on_selection_changed(old, self._selected)


class _LayerList:
    def __init__(self):
        self._store = ListStore(bool, int)

        self._list = TreeView(model=self._store, activate_on_single_click=True)
        self._list.get_selection().set_mode(SelectionMode.NONE)
        self._list.append_column(TreeViewColumn(None, CellRendererToggle(), active=0))
        self._list.append_column(TreeViewColumn("ID", CellRendererText(), text=1))
        self._list.connect("row-activated", self._on_row_activated)

        self._scrolled = ScrolledWindow(
            max_content_height=150, propagate_natural_height=True, width_request=130
        )
        self._scrolled.add(self._list)

        self._all_button = CheckButton(
            label="All", halign=Align.START, valign=Align.CENTER
        )
        self._all_button.connect("toggled", self._on_all_checked)

    @property
    def view(self) -> Widget:
        return self._scrolled

    @property
    def button(self) -> Widget:
        return self._all_button

    @property
    def value(self) -> Collection[int]:
        return {id_ for checked, id_ in self._store if checked}

    @value.setter
    def value(self, ids: Iterable[int]) -> None:
        ids_ = frozenset(ids)
        checked = 0

        for row in self._store:
            if row[1] in ids_:
                row[0] = True
                checked += 1
            else:
                row[0] = False

        self._update_all_button_state(checked)

    def set_imported_design_layer(self, design_layer: Any) -> None:
        self.set_imported_design_layer_ids(
            layer.layer_id for layer in Imported(design_layer=design_layer).design_layer
        )

    def set_imported_design_layer_ids(self, ids: Iterable[int]) -> None:
        self._store.clear()

        for layer_id in sorted(ids):
            self._store.append((False, layer_id))

    def set_all_checked(self, checked: bool) -> None:
        for row in self._store:
            row[0] = checked

        self._all_button.handler_block_by_func(self._on_all_checked)
        self._all_button.set_active(checked)
        self._all_button.handler_unblock_by_func(self._on_all_checked)

    def _on_row_activated(
        self, _view: TreeView, path: TreePath, _column: TreeViewColumn
    ) -> None:
        row = self._store[path]
        row[0] = not row[0]
        self._update_all_button_state(sum(1 for row in self._store if row[0]))

    def _on_all_checked(self, button: CheckButton) -> None:
        if button.get_inconsistent():
            button.set_inconsistent(False)
            self.set_all_checked(True)
            return

        self.set_all_checked(button.get_active())

    def _update_all_button_state(self, checked: int) -> None:
        match checked:
            case 0:
                self._all_button.set_inconsistent(False)
                self._all_button.handler_block_by_func(self._on_all_checked)
                self._all_button.set_active(False)
                self._all_button.handler_unblock_by_func(self._on_all_checked)
            case n if n == len(self._store):
                self._all_button.set_inconsistent(False)
                self._all_button.handler_block_by_func(self._on_all_checked)
                self._all_button.set_active(True)
                self._all_button.handler_unblock_by_func(self._on_all_checked)
            case _:
                self._all_button.set_inconsistent(True)


class _LayerFilter:
    _coverage_range = IntEntryRange.from_pydantic_field_info(
        DefectFilter.model_fields["layer_coverage"]
    )
    _overlap_range = IntEntryRange.from_pydantic_field_info(
        DefectFilter.model_fields["layer_overlap"]
    )

    def __init__(self, layer_list: _LayerList):
        self._check_button = CheckButton(label="Layer")

        self._frame = Frame(
            label_widget=self._check_button, label_xalign=0.035, margin=5
        )

        max_length = self._coverage_range.max_length
        self._coverage = Entry(max_length=max_length, width_chars=max_length, xalign=1)
        self._coverage.connect("insert-text", on_positive_int_entry_insert_text)
        self._coverage.connect(
            "focus-out-event", on_number_entry_focus_out, self._coverage_range
        )

        max_length = self._overlap_range.max_length
        self._overlap = Entry(max_length=max_length, width_chars=max_length, xalign=1)
        self._overlap.connect("insert-text", on_positive_int_entry_insert_text)
        self._overlap.connect(
            "focus-out-event", on_number_entry_focus_out, self._overlap_range
        )

        grid = Grid(margin=8, column_spacing=5, row_spacing=10)
        grid.attach(layer_list.view, 0, 0, 3, 1)
        grid.attach(layer_list.button, 3, 0, 1, 1)

        grid.attach(Label(label="Coverage [%]:", xalign=1), 0, 1, 1, 1)
        grid.attach(self._coverage, 1, 1, 1, 1)
        grid.attach(
            Label(
                label=f"({self._coverage_range.ge} – {self._coverage_range.le})",  # noqa: RUF001
                xalign=0,
            ),
            2,
            1,
            1,
            1,
        )

        grid.attach(Label(label="Overlap [pixels]:", xalign=1), 0, 2, 1, 1)
        grid.attach(self._overlap, 1, 2, 1, 1)
        grid.attach(
            Label(
                label=f"({self._overlap_range.ge} – {self._overlap_range.le})",  # noqa: RUF001
                xalign=0,
            ),
            2,
            2,
            1,
            1,
        )

        grid.set_sensitive(False)
        self._check_button.connect(
            "toggled", lambda checked: grid.set_sensitive(checked.get_active())
        )

        self._frame.add(grid)

    @property
    def widget(self) -> Widget:
        return self._frame

    @property
    def enabled(self) -> bool:
        return self._check_button.get_active()

    @enabled.setter
    def enabled(self, value: Any) -> None:
        self._check_button.set_active(bool(value))

    @property
    def coverage(self) -> str:
        return self._coverage_range.clamp(self._coverage.get_text())

    @coverage.setter
    def coverage(self, value: Any) -> None:
        (entry := self._coverage).handler_block_by_func(
            on_positive_int_entry_insert_text
        )

        try:
            entry.set_text(
                str(
                    int(
                        DefectFilter.model_fields["layer_coverage"].default
                        if value is None
                        else value
                    )
                )
            )
        except (TypeError, ValueError):
            entry.set_text(str(value))
        finally:
            entry.handler_unblock_by_func(on_positive_int_entry_insert_text)

    @property
    def overlap(self) -> str:
        return self._overlap_range.clamp(self._overlap.get_text())

    @overlap.setter
    def overlap(self, value: Any) -> None:
        (entry := self._overlap).handler_block_by_func(
            on_positive_int_entry_insert_text
        )

        try:
            entry.set_text(
                str(
                    int(
                        DefectFilter.model_fields["layer_overlap"].default
                        if value is None
                        else value
                    )
                )
            )
        except (TypeError, ValueError):
            entry.set_text(str(value))
        finally:
            entry.handler_unblock_by_func(on_positive_int_entry_insert_text)


class _DefectFilterParams:
    @staticmethod
    def _add_min_float_entry(
        grid: Grid,
        row: int,
        label: str,
        entry_range: FloatEntryRange,
    ) -> Entry:
        max_length = entry_range.max_length
        entry = Entry(max_length=max_length, width_chars=max_length, xalign=1)
        entry.connect("insert-text", on_positive_float_entry_insert_text)
        entry.connect("focus-out-event", on_number_entry_focus_out, entry_range)

        box = Box(orientation=Orientation.VERTICAL)
        box.add(Label(label="min", xalign=0))
        box.add(entry)

        grid.attach(box, 1, row, 2, 2)
        row += 1
        grid.attach(Label(label=f"{label}:", xalign=1), 0, row, 1, 1)
        grid.attach(
            Label(
                label=(
                    f"({entry_range.ge:{entry_range.format_spec}}"
                    " – "  # noqa: RUF001
                    f"{entry_range.le:{entry_range.format_spec}})"
                ),
                xalign=0,
            ),
            3,
            row,
            1,
            1,
        )

        return entry

    @classmethod
    def _add_minmax_entries(
        cls,
        grid: Grid,
        row: int,
        label: str,
        entry_range: IntEntryRange,
    ) -> tuple[Entry, Entry]:
        max_length = entry_range.max_length
        on_insert_text = (
            on_int_entry_insert_text
            if entry_range.ge < 0
            else on_positive_int_entry_insert_text
        )

        min_ = Entry(max_length=max_length, width_chars=max_length, xalign=1)
        min_.connect("insert-text", on_insert_text)
        min_.connect("focus-out-event", on_number_entry_focus_out, entry_range)

        max_ = Entry(max_length=max_length, width_chars=max_length, xalign=1)
        max_.connect("insert-text", on_insert_text)
        max_.connect("focus-out-event", on_number_entry_focus_out, entry_range)

        min_.connect("focus-out-event", cls._on_minmax_entry_focus_out, min_, max_)
        max_.connect("focus-out-event", cls._on_minmax_entry_focus_out, min_, max_)

        left = Box(orientation=Orientation.VERTICAL)
        left.add(Label(label="min", xalign=0))
        left.add(min_)

        right = Box(orientation=Orientation.VERTICAL)
        right.add(Label(label="max", xalign=0))
        right.add(max_)

        grid.attach(left, 1, row, 1, 2)
        grid.attach(right, 2, row, 1, 2)
        row += 1
        grid.attach(Label(label=f"{label}:", xalign=1), 0, row, 1, 1)
        grid.attach(
            Label(
                label=f"({entry_range.ge} – {entry_range.le})",  # noqa: RUF001
                xalign=0,
            ),
            3,
            row,
            1,
            1,
        )

        return min_, max_

    @staticmethod
    def _on_minmax_entry_focus_out(_entry, _event, min_: Entry, max_: Entry) -> bool:
        left = min_.get_text()
        right = max_.get_text()

        with suppress(ValueError):
            if int(left) > int(right):
                min_.set_text(right)
                max_.set_text(left)

        return False

    _abnormality_range = FloatEntryRange.from_pydantic_field_info(
        DefectFilter.model_fields["abnormality"], ".3f"
    )
    _width_range = _height_range = IntEntryRange.from_pydantic_field_info(
        RangeSize.model_fields["min"]
    )
    _grayscale_range = IntEntryRange.from_pydantic_field_info(
        RangeGrayScale.model_fields["min"]
    )
    _grayscale_diff_range = IntEntryRange.from_pydantic_field_info(
        RangeGrayScaleDiff.model_fields["min"]
    )

    def __init__(self):
        self._grid = Grid(column_spacing=5, row_spacing=10)

        self._abnormality = self._add_min_float_entry(
            self._grid, 0, "Abnormality", self._abnormality_range
        )
        self._width = self._add_minmax_entries(
            self._grid, 2, "Width", self._width_range
        )
        self._height = self._add_minmax_entries(
            self._grid, 4, "Height", self._height_range
        )
        self._grayscale = self._add_minmax_entries(
            self._grid, 6, "Grayscale", self._grayscale_range
        )
        self._grayscale_diff = self._add_minmax_entries(
            self._grid, 8, "Grayscale Diff", self._grayscale_diff_range
        )
        self._layer = _LayerList()
        self._layer_filter = _LayerFilter(self._layer)

        self._grid.attach(self._layer_filter.widget, 0, 10, 4, 1)

    @property
    def widget(self) -> Widget:
        return self._grid

    def hide_layer(self) -> None:
        self._grid.remove_row(10)

    def set_imported_design_layer(self, design_layer: Any) -> None:
        self._layer.set_imported_design_layer(design_layer)

    def set_imported_design_layer_ids(self, ids: Iterable[int]) -> None:
        self._layer.set_imported_design_layer_ids(ids)

    @property
    def value(self) -> Mapping[str, Any]:
        # 編集直後にリストを選択するとフォーカスアウトイベントが発生しないので
        # ここでフォーカスアウトの処理を実行する
        self._on_minmax_entry_focus_out(None, None, *self._width)
        self._on_minmax_entry_focus_out(None, None, *self._height)
        self._on_minmax_entry_focus_out(None, None, *self._grayscale)
        self._on_minmax_entry_focus_out(None, None, *self._grayscale_diff)

        return {
            "abnormality": self.abnormality,
            "width": {"min": self.min_width, "max": self.max_width},
            "height": {"min": self.min_height, "max": self.max_height},
            "grayscale": {"min": self.min_grayscale, "max": self.max_grayscale},
            "grayscaleDiff": {
                "min": self.min_grayscale_diff,
                "max": self.max_grayscale_diff,
            },
            "layer": self._layer.value,
            "layerEnabled": self._layer_filter.enabled,
            "layerCoverage": self._layer_filter.coverage,
            "layerOverlap": self._layer_filter.overlap,
        }

    @value.setter
    def value(self, value: Mapping[str, Any]) -> None:
        self.abnormality = value.get("abnormality")  # type: ignore[assignment]

        if (width := value.get("width")) is None:
            self.min_width = None  # type: ignore[assignment]
            self.max_width = None  # type: ignore[assignment]
        else:
            self.min_width = width.get("min")
            self.max_width = width.get("max")
            self._on_minmax_entry_focus_out(None, None, *self._width)

        if (width := value.get("height")) is None:
            self.min_height = None  # type: ignore[assignment]
            self.max_height = None  # type: ignore[assignment]
        else:
            self.min_height = width.get("min")
            self.max_height = width.get("max")
            self._on_minmax_entry_focus_out(None, None, *self._height)

        if (grayscale := value.get("grayscale")) is None:
            self.min_grayscale = None  # type: ignore[assignment]
            self.max_grayscale = None  # type: ignore[assignment]
        else:
            self.min_grayscale = grayscale.get("min")
            self.max_grayscale = grayscale.get("max")
            self._on_minmax_entry_focus_out(None, None, *self._grayscale)

        if (grayscale_diff := value.get("grayscaleDiff")) is None:
            self.min_grayscale_diff = None  # type: ignore[assignment]
            self.max_grayscale_diff = None  # type: ignore[assignment]
        else:
            self.min_grayscale_diff = grayscale_diff.get("min")
            self.max_grayscale_diff = grayscale_diff.get("max")
            self._on_minmax_entry_focus_out(None, None, *self._grayscale_diff)

        try:
            self.layer = value.get("layer")  # type: ignore[assignment]
        except TypeError:
            self._layer.set_all_checked(False)

        self._layer_filter.enabled = value.get("layerEnabled")  # type: ignore[assignment]
        self._layer_filter.coverage = value.get("layerCoverage")  # type: ignore[assignment]
        self._layer_filter.overlap = value.get("layerOverlap")  # type: ignore[assignment]

    @property
    def abnormality(self) -> str:
        return self._abnormality_range.clamp(self._abnormality.get_text())

    @abnormality.setter
    def abnormality(self, abnormality: Any) -> None:
        self._abnormality.handler_block_by_func(on_positive_float_entry_insert_text)

        try:
            self._abnormality.set_text(
                format(
                    DefectFilter.model_fields["abnormality"].default
                    if abnormality is None
                    else abnormality,
                    self._abnormality_range.format_spec,
                )
            )
        except (TypeError, ValueError):
            self._abnormality.set_text(str(abnormality))
        finally:
            self._abnormality.handler_unblock_by_func(
                on_positive_float_entry_insert_text
            )

    @property
    def min_width(self) -> str:
        return self._width_range.clamp(self._width[0].get_text())

    @min_width.setter
    def min_width(self, width: Any) -> None:
        (entry := self._width[0]).handler_block_by_func(
            on_positive_int_entry_insert_text
        )

        try:
            entry.set_text(
                str(
                    int(
                        RangeSize.model_fields["min"].default
                        if width is None
                        else width
                    )
                )
            )
        except (TypeError, ValueError):
            entry.set_text(str(width))
        finally:
            entry.handler_unblock_by_func(on_positive_int_entry_insert_text)

    @property
    def max_width(self) -> str:
        return self._width_range.clamp(self._width[1].get_text())

    @max_width.setter
    def max_width(self, width: Any) -> None:
        (entry := self._width[1]).handler_block_by_func(
            on_positive_int_entry_insert_text
        )

        try:
            entry.set_text(
                str(
                    int(
                        RangeSize.model_fields["max"].default
                        if width is None
                        else width
                    )
                )
            )
        except (TypeError, ValueError):
            entry.set_text(str(width))
        finally:
            entry.handler_unblock_by_func(on_positive_int_entry_insert_text)

    @property
    def min_height(self) -> str:
        return self._height_range.clamp(self._height[0].get_text())

    @min_height.setter
    def min_height(self, height: Any) -> None:
        (entry := self._height[0]).handler_block_by_func(
            on_positive_int_entry_insert_text
        )

        try:
            entry.set_text(
                str(
                    int(
                        RangeSize.model_fields["min"].default
                        if height is None
                        else height
                    )
                )
            )
        except (TypeError, ValueError):
            entry.set_text(str(height))
        finally:
            entry.handler_unblock_by_func(on_positive_int_entry_insert_text)

    @property
    def max_height(self) -> str:
        return self._height_range.clamp(self._height[1].get_text())

    @max_height.setter
    def max_height(self, height: Any) -> None:
        (entry := self._height[1]).handler_block_by_func(
            on_positive_int_entry_insert_text
        )

        try:
            entry.set_text(
                str(
                    int(
                        RangeSize.model_fields["max"].default
                        if height is None
                        else height
                    )
                )
            )
        except (TypeError, ValueError):
            entry.set_text(str(height))
        finally:
            entry.handler_unblock_by_func(on_positive_int_entry_insert_text)

    @property
    def min_grayscale(self) -> str:
        return self._grayscale_range.clamp(self._grayscale[0].get_text())

    @min_grayscale.setter
    def min_grayscale(self, grayscale: Any) -> None:
        (entry := self._grayscale[0]).handler_block_by_func(
            on_positive_int_entry_insert_text
        )

        try:
            entry.set_text(
                str(
                    RangeGrayScale.model_fields["min"].default
                    if grayscale is None
                    else grayscale
                )
            )
        finally:
            entry.handler_unblock_by_func(on_positive_int_entry_insert_text)

    @property
    def max_grayscale(self) -> str:
        return self._grayscale_range.clamp(self._grayscale[1].get_text())

    @max_grayscale.setter
    def max_grayscale(self, grayscale: Any) -> None:
        (entry := self._grayscale[1]).handler_block_by_func(
            on_positive_int_entry_insert_text
        )

        try:
            entry.set_text(
                str(
                    RangeGrayScale.model_fields["max"].default
                    if grayscale is None
                    else grayscale
                )
            )
        finally:
            entry.handler_unblock_by_func(on_positive_int_entry_insert_text)

    @property
    def min_grayscale_diff(self) -> str:
        return self._grayscale_diff_range.clamp(self._grayscale_diff[0].get_text())

    @min_grayscale_diff.setter
    def min_grayscale_diff(self, diff: Any) -> None:
        (entry := self._grayscale_diff[0]).handler_block_by_func(
            on_int_entry_insert_text
        )

        try:
            entry.set_text(
                str(
                    RangeGrayScaleDiff.model_fields["min"].default
                    if diff is None
                    else diff
                )
            )
        finally:
            entry.handler_unblock_by_func(on_int_entry_insert_text)

    @property
    def max_grayscale_diff(self) -> str:
        return self._grayscale_diff_range.clamp(self._grayscale_diff[1].get_text())

    @max_grayscale_diff.setter
    def max_grayscale_diff(self, diff: Any) -> None:
        (entry := self._grayscale_diff[1]).handler_block_by_func(
            on_int_entry_insert_text
        )

        try:
            entry.set_text(
                str(
                    RangeGrayScaleDiff.model_fields["max"].default
                    if diff is None
                    else diff
                )
            )
        finally:
            entry.handler_unblock_by_func(on_int_entry_insert_text)

    @property
    def layer(self) -> Collection[int]:
        return self._layer.value

    @layer.setter
    def layer(self, ids: Iterable[int]) -> None:
        self._layer.value = ids


class DefectFilterSetting:
    def __init__(self, defs: Iterable[DefectDef] | None = None):
        if defs is None:
            with open(Settings().config_path().defect_display(), "rb") as f:
                defs = loads(f.read())

        self._list = _DefectFilterList(defs, self._on_selection_changed)
        self._params = _DefectFilterParams()
        self._box = Box(orientation=Orientation.HORIZONTAL, spacing=10)
        self._box.add(self._list.widget)
        self._box.add(self._params.widget)
        self.value = []

    def hide_layer(self) -> None:
        self._params.hide_layer()

    @property
    def widget(self) -> Widget:
        return self._box

    @property
    def value(self) -> Sequence[Mapping[str, Any]]:
        self._value[self._list.selected] = self._params.value
        return self._value

    @value.setter
    def value(self, filters: Collection[Mapping[str, Any]] | None) -> None:
        # Util.jsonReader.ObjectLikeでラップされていてPydanticでエラーになる
        # JSONを経由してシンプルな辞書に戻す
        if filters is not None:
            filters = loads(dumps(filters))

        if not filters:
            filters = [DefectFilter(abnormality=0.0).model_dump(by_alias=True)]

        if lacks := range(len(filters), len(self._list)):
            default = DefectFilter()
            for _ in lacks:
                filters.append(default.model_dump(by_alias=True))

        self._value = filters
        self._params.value = self._value[self._list.selected]

    def set_imported_design_layer(self, design_layer: Any) -> None:
        self._params.set_imported_design_layer(design_layer)

    def set_imported_design_layer_ids(self, ids: Iterable[int]) -> None:
        self._params.set_imported_design_layer_ids(ids)

    def _on_selection_changed(self, old: int, current: int) -> None:
        self._value[old] = self._params.value
        self._params.value = self._value[current]
