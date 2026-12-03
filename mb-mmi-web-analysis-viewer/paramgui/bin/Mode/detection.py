from collections.abc import Callable, Mapping
from typing import Any

from gi.repository.Gtk import (
    Box,
    Button,
    ComboBoxText,
    Entry,
    Grid,
    Label,
    Orientation,
    RadioButton,
    Widget,
)
from handlers import (
    FloatEntryRange,
    IntEntryRange,
    on_number_entry_focus_out,
    on_positive_float_entry_insert_text,
    on_positive_int_entry_insert_text,
)
from mbmmi.recipe.inspection import Detection


class DetectionSetting:
    _search_area_range = IntEntryRange.from_pydantic_field_info(
        Detection.model_fields["search_area"]
    )
    _threshold_range = FloatEntryRange.from_pydantic_field_info(
        Detection.model_fields["threshold"], ".1f"
    )
    _tolerance_distance_range = FloatEntryRange.from_pydantic_field_info(
        Detection.model_fields["tolerance_distance"], ".1f"
    )
    _gain_range = IntEntryRange.from_pydantic_field_info(
        Detection.model_fields["positive_gain"]
    )

    def __init__(
        self,
        job_type: str,
        model_list_dialog_factory: Callable[[], Callable[[Callable[[str], Any]], None]],
    ):
        self._model = Entry(max_length=40)

        # Algorithm Version - radio buttons generated from model field range
        algo_field = Detection.model_fields["algorithm_version"]
        ge, le = algo_field.metadata
        first_radio = None

        self._algorithm_versions = []
        for v in range(ge.ge, le.le + 1):
            rb = RadioButton.new_with_label_from_widget(first_radio, str(v))

            if first_radio is None:
                first_radio = rb

            self._algorithm_versions.append(rb)

        self._search_area = Entry(max_length=4, width_chars=5, xalign=1)

        # Matching Downscale Factor
        self._matching_downscale_factor = ComboBoxText()
        ge, le = Detection.model_fields["matching_downscale_factor"].metadata
        for v in range(ge.ge, le.le + 1):
            self._matching_downscale_factor.append_text(str(v))
        for cell in self._matching_downscale_factor.get_cells():
            cell.set_property("xalign", 1)

        self._threshold = Entry(max_length=5, width_chars=5, xalign=1)
        self._tolerance_distance = Entry(max_length=4, width_chars=5, xalign=1)
        self._positive_gain = Entry(max_length=4, width_chars=5, xalign=1)
        self._negative_gain = Entry(max_length=4, width_chars=5, xalign=1)
        self._box = Box(orientation=Orientation.VERTICAL, margin=5, spacing=5)

        self._search_area.connect("insert-text", on_positive_int_entry_insert_text)
        self._search_area.connect(
            "focus-out-event", on_number_entry_focus_out, self._search_area_range
        )
        self._threshold.connect("insert-text", on_positive_float_entry_insert_text)
        self._threshold.connect(
            "focus-out-event", on_number_entry_focus_out, self._threshold_range
        )
        self._tolerance_distance.connect(
            "insert-text", on_positive_float_entry_insert_text
        )
        self._tolerance_distance.connect(
            "focus-out-event", on_number_entry_focus_out, self._tolerance_distance_range
        )
        self._positive_gain.connect("insert-text", on_positive_int_entry_insert_text)
        self._positive_gain.connect(
            "focus-out-event", on_number_entry_focus_out, self._gain_range
        )
        self._negative_gain.connect("insert-text", on_positive_int_entry_insert_text)
        self._negative_gain.connect(
            "focus-out-event", on_number_entry_focus_out, self._gain_range
        )

        if job_type in ("Trainable D2DB", "Trainable D2D"):
            open_model_list_dialog = model_list_dialog_factory()
            button = Button(label="...")
            button.get_style_context().add_class("__v-model-button")
            button.connect(
                "clicked", lambda _: open_model_list_dialog(self._model.set_text)
            )

            box = Box(orientation=Orientation.HORIZONTAL)
            box.pack_start(
                Label(label="Model:", margin_start=11, margin_end=4, height_request=23),
                False,
                False,
                0,
            )
            box.pack_start(self._model, True, True, 0)
            box.pack_start(button, False, False, 0)
            self._box.add(box)

        grid = Grid(column_spacing=5, row_spacing=5)
        row = 0

        if job_type == "D2D":
            algo_box = Box(orientation=Orientation.HORIZONTAL, spacing=6)

            for rb in self._algorithm_versions:
                algo_box.pack_start(rb, False, False, 0)

            grid.attach(Label(label="Algorithm Version:", xalign=1), 0, row, 1, 1)
            grid.attach(algo_box, 1, row, 1, 1)
            row += 1

            grid.attach(Label(label="Search Area [nm]:", xalign=1), 0, row, 1, 1)
            grid.attach(self._search_area, 1, row, 1, 1)
            grid.attach(
                Label(label=self._search_area_range.label, xalign=0), 2, row, 1, 1
            )
            row += 1

            grid.attach(
                Label(label="Matching Downscale Factor:", xalign=1), 0, row, 1, 1
            )
            grid.attach(self._matching_downscale_factor, 1, row, 1, 1)
            row += 1

        grid.attach(Label(label="Threshold:", xalign=1), 0, row, 1, 1)
        grid.attach(self._threshold, 1, row, 1, 1)
        grid.attach(Label(label=self._threshold_range.label, xalign=0), 2, row, 1, 1)
        row += 1

        grid.attach(Label(label="Tolerance Distance:", xalign=1), 0, row, 1, 1)
        grid.attach(self._tolerance_distance, 1, row, 1, 1)
        grid.attach(
            Label(label=self._tolerance_distance_range.label, xalign=0), 2, row, 1, 1
        )
        row += 1

        grid.attach(Label(label="Positive Gain [%]:", xalign=1), 0, row, 1, 1)
        grid.attach(self._positive_gain, 1, row, 1, 1)
        grid.attach(Label(label=self._gain_range.label, xalign=0), 2, row, 1, 1)
        row += 1

        grid.attach(Label(label="Negative Gain [%]:", xalign=1), 0, row, 1, 1)
        grid.attach(self._negative_gain, 1, row, 1, 1)
        grid.attach(Label(label=self._gain_range.label, xalign=0), 2, row, 1, 1)

        self._box.add(grid)

    @property
    def widget(self) -> Widget:
        return self._box

    @property
    def value(self) -> Mapping[str, Any]:
        return {
            "model": self.model,
            "algorithmVersion": self.algorithm_version,
            "searchArea": int(self.search_area),
            "matchingDownscaleFactor": self.matching_downscale_factor,
            "threshold": self.threshold,
            "toleranceDistance": self.tolerance_distance,
            "positiveGain": self.positive_gain,
            "negativeGain": self.negative_gain,
        }

    @value.setter
    def value(self, value: Mapping[str, Any]) -> None:
        self.model = value.get("model", "")
        self.algorithm_version = value.get("algorithmVersion")
        self.search_area = value.get("searchArea")
        self.matching_downscale_factor = value.get("matchingDownscaleFactor")
        self.threshold = value.get("threshold")
        self.tolerance_distance = value.get("toleranceDistance")
        self.positive_gain = value.get("positiveGain")
        self.negative_gain = value.get("negativeGain")

    @property
    def model_entry(self) -> Widget:
        return self._model

    @property
    def model(self) -> str:
        return self._model.get_text()

    @model.setter
    def model(self, model: str) -> None:
        self._model.set_text(model)

    @property
    def algorithm_version(self) -> int:
        for i, rb in enumerate(self._algorithm_versions):
            if rb.get_active():
                return i

        return Detection.model_fields["algorithm_version"].default

    @algorithm_version.setter
    def algorithm_version(self, algorithm_version: Any) -> None:
        try:
            rb = self._algorithm_versions[int(algorithm_version)]
        except (IndexError, TypeError, ValueError):
            rb = self._algorithm_versions[
                Detection.model_fields["algorithm_version"].default
            ]

        rb.set_active(True)

    @property
    def search_area(self) -> str:
        return self._search_area_range.clamp(self._search_area.get_text())

    @search_area.setter
    def search_area(self, search_area: Any) -> None:
        self._search_area.handler_block_by_func(on_positive_int_entry_insert_text)

        try:
            self._search_area.set_text(
                str(
                    int(
                        Detection.model_fields["search_area"].default
                        if search_area is None
                        else search_area
                    )
                )
            )
        except (TypeError, ValueError):
            self._search_area.set_text(str(search_area))
        finally:
            self._search_area.handler_unblock_by_func(on_positive_int_entry_insert_text)

    @property
    def matching_downscale_factor(self) -> int:
        try:
            return int(self._matching_downscale_factor.get_active_text())
        except (TypeError, ValueError):
            return Detection.model_fields["matching_downscale_factor"].default

    @matching_downscale_factor.setter
    def matching_downscale_factor(self, matching_downscale_factor: Any) -> None:
        v = str(matching_downscale_factor)

        for i, entry in enumerate(self._matching_downscale_factor.get_model()):
            if v == entry[0]:
                self._matching_downscale_factor.set_active(i)
                return

        v = str(Detection.model_fields["matching_downscale_factor"].default)

        for i, entry in enumerate(self._matching_downscale_factor.get_model()):
            if v == entry[0]:
                self._matching_downscale_factor.set_active(i)
                return

    @property
    def threshold(self) -> str:
        return self._threshold_range.clamp(self._threshold.get_text())

    @threshold.setter
    def threshold(self, threshold: Any) -> None:
        self._threshold.handler_block_by_func(on_positive_float_entry_insert_text)

        try:
            self._threshold.set_text(
                format(
                    Detection.model_fields["threshold"].default
                    if threshold is None
                    else threshold,
                    self._threshold_range.format_spec,
                )
            )
        except (TypeError, ValueError):
            self._threshold.set_text(str(threshold))
        finally:
            self._threshold.handler_unblock_by_func(on_positive_float_entry_insert_text)

    @property
    def tolerance_distance(self) -> str:
        return self._tolerance_distance_range.clamp(self._tolerance_distance.get_text())

    @tolerance_distance.setter
    def tolerance_distance(self, tolerance_distance: Any) -> None:
        self._tolerance_distance.handler_block_by_func(
            on_positive_float_entry_insert_text
        )

        try:
            self._tolerance_distance.set_text(
                format(
                    Detection.model_fields["tolerance_distance"].default
                    if tolerance_distance is None
                    else tolerance_distance,
                    self._tolerance_distance_range.format_spec,
                )
            )
        except (TypeError, ValueError):
            self._tolerance_distance.set_text(str(tolerance_distance))
        finally:
            self._tolerance_distance.handler_unblock_by_func(
                on_positive_float_entry_insert_text
            )

    @property
    def positive_gain(self) -> str:
        return self._gain_range.clamp(self._positive_gain.get_text())

    @positive_gain.setter
    def positive_gain(self, positive_gain: Any) -> None:
        self._positive_gain.handler_block_by_func(on_positive_int_entry_insert_text)

        try:
            self._positive_gain.set_text(
                str(
                    int(
                        Detection.model_fields["positive_gain"].default
                        if positive_gain is None
                        else positive_gain
                    )
                )
            )
        except (TypeError, ValueError):
            self._positive_gain.set_text(str(positive_gain))
        finally:
            self._positive_gain.handler_unblock_by_func(
                on_positive_int_entry_insert_text
            )

    @property
    def negative_gain(self) -> str:
        return self._gain_range.clamp(self._negative_gain.get_text())

    @negative_gain.setter
    def negative_gain(self, negative_gain: Any) -> None:
        self._negative_gain.handler_block_by_func(on_positive_int_entry_insert_text)

        try:
            self._negative_gain.set_text(
                str(
                    int(
                        Detection.model_fields["negative_gain"].default
                        if negative_gain is None
                        else negative_gain
                    )
                )
            )
        except (TypeError, ValueError):
            self._negative_gain.set_text(str(negative_gain))
        finally:
            self._negative_gain.handler_unblock_by_func(
                on_positive_int_entry_insert_text
            )
