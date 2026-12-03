from collections.abc import Mapping
from typing import Any, Literal

from gi.repository.Gtk import (
    Box,
    CheckButton,
    ComboBoxText,
    Entry,
    Frame,
    Grid,
    Label,
    Orientation,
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
from mbmmi.recipe.digital_abcc import DeepCurveEstimation as _DeepCurveEstimation
from mbmmi.recipe.digital_abcc import GlobalLinearCorrection as _GlobalLinearCorrection


class DigitalABCC:
    def __init__(self):
        self._check_button = CheckButton(label="Digital ABCC")

        self._frame = Frame(
            label_widget=self._check_button, label_xalign=0.035, margin=5
        )

        self._method = ComboBoxText()
        self._method.append_text("Deep Curve Estimation")
        self._method.append_text("Global Linear Correction")
        self._method.set_active(0)
        self._method.connect("changed", self._on_method_change)
        box = Box(orientation=Orientation.HORIZONTAL, spacing=5)
        box.add(Label(label="Method:", xalign=1))
        box.add(self._method)

        self._deep_curve_estimation = DeepCurveEstimation()
        self._global_linear_correction = GlobalLinearCorrection()

        self._box = Box(orientation=Orientation.VERTICAL, margin=5, spacing=5)
        self._box.add(box)
        self._box.add(self._deep_curve_estimation.widget)
        self._box.add(self._global_linear_correction.widget)

        self._frame.add(self._box)

        self._box.set_sensitive(False)
        self._check_button.connect(
            "toggled", lambda checked: self._box.set_sensitive(checked.get_active())
        )
        self._deep_curve_estimation.widget.connect(
            "show", lambda widget: widget.set_visible(self._method.get_active() == 0)
        )
        self._global_linear_correction.widget.connect(
            "show", lambda widget: widget.set_visible(self._method.get_active() == 1)
        )

    @property
    def widget(self) -> Widget:
        return self._frame

    @property
    def value(self) -> Mapping[str, Any]:
        return {
            "enabled": self.checked,
            "method": self.method,
            "percentileThreshold": float(
                self._deep_curve_estimation.percentile_threshold
            ),
            "downscalingFactor": int(self._deep_curve_estimation.downscaling_factor),
            "contrastGain": float(self._deep_curve_estimation.contrast_gain),
            "brightnessBias": int(self._deep_curve_estimation.brightness_bias),
            "shadows": int(self._global_linear_correction.shadows),
            "midtones": int(self._global_linear_correction.midtones),
            "highlights": int(self._global_linear_correction.highlights),
        }

    @value.setter
    def value(self, value: Mapping[str, Any]) -> None:
        self.checked = value.get("enabled", False)
        self.method = value.get("method")
        self._deep_curve_estimation.percentile_threshold = value.get(
            "percentileThreshold"
        )
        self._deep_curve_estimation.downscaling_factor = value.get("downscalingFactor")
        self._deep_curve_estimation.contrast_gain = value.get("contrastGain")
        self._deep_curve_estimation.brightness_bias = value.get("brightnessBias")
        self._global_linear_correction.shadows = value.get("shadows")
        self._global_linear_correction.midtones = value.get("midtones")
        self._global_linear_correction.highlights = value.get("highlights")

    @property
    def checked(self) -> bool:
        return self._check_button.get_active()

    @checked.setter
    def checked(self, checked: True) -> None:
        self._check_button.set_active(checked)

    @property
    def method(self) -> Literal["Deep Curve Estimation", "Global Linear Correction"]:
        return self._method.get_active_text()

    @method.setter
    def method(self, method: Any) -> None:
        match method:
            case "Deep Curve Estimation":
                self._method.set_active(0)
            case "Global Linear Correction":
                self._method.set_active(1)
            case int():
                self._method.set_active(method)

    def _on_method_change(self, combobox: ComboBoxText) -> None:
        if combobox.get_active() == 1:
            self._deep_curve_estimation.widget.hide()
            self._global_linear_correction.widget.show()
        else:
            self._global_linear_correction.widget.hide()
            self._deep_curve_estimation.widget.show()


class DeepCurveEstimation:
    _percentile_threshold_range = FloatEntryRange.from_pydantic_field_info(
        _DeepCurveEstimation.model_fields["percentile_threshold"], ".2f"
    )
    _downscaling_factor_range = IntEntryRange.from_pydantic_field_info(
        _DeepCurveEstimation.model_fields["downscaling_factor"]
    )
    _contrast_gain_range = FloatEntryRange.from_pydantic_field_info(
        _DeepCurveEstimation.model_fields["contrast_gain"], ".1f"
    )
    _brightness_bias_range = IntEntryRange.from_pydantic_field_info(
        _DeepCurveEstimation.model_fields["brightness_bias"]
    )

    def __init__(self):
        self._percentile_threshold = Entry(max_length=5, width_chars=5, xalign=1)
        self._downscaling_factor = Entry(max_length=2, width_chars=5, xalign=1)
        self._contrast_gain = Entry(max_length=3, width_chars=5, xalign=1)
        self._brightness_bias = Entry(max_length=2, width_chars=5, xalign=1)

        self._percentile_threshold.connect(
            "insert-text", on_positive_float_entry_insert_text
        )
        self._percentile_threshold.connect(
            "focus-out-event",
            on_number_entry_focus_out,
            self._percentile_threshold_range,
        )
        self._downscaling_factor.connect(
            "insert-text", on_positive_int_entry_insert_text
        )
        self._downscaling_factor.connect(
            "focus-out-event", on_number_entry_focus_out, self._downscaling_factor_range
        )
        self._contrast_gain.connect("insert-text", on_positive_float_entry_insert_text)
        self._contrast_gain.connect(
            "focus-out-event", on_number_entry_focus_out, self._contrast_gain_range
        )
        self._brightness_bias.connect("insert-text", on_positive_int_entry_insert_text)
        self._brightness_bias.connect(
            "focus-out-event", on_number_entry_focus_out, self._brightness_bias_range
        )

        self._grid = Grid(column_spacing=5, row_spacing=5)

        self._grid.attach(Label(label="Percentile Threshold:", xalign=1), 0, 0, 1, 1)
        self._grid.attach(self._percentile_threshold, 1, 0, 1, 1)
        self._grid.attach(
            Label(label=self._percentile_threshold_range.label, xalign=0), 2, 0, 1, 1
        )

        self._grid.attach(Label(label="Downscaling Factor:", xalign=1), 0, 1, 1, 1)
        self._grid.attach(self._downscaling_factor, 1, 1, 1, 1)
        self._grid.attach(
            Label(label=self._downscaling_factor_range.label, xalign=0), 2, 1, 1, 1
        )

        self._grid.attach(Label(label="Contrast Gain:", xalign=1), 0, 2, 1, 1)
        self._grid.attach(self._contrast_gain, 1, 2, 1, 1)
        self._grid.attach(
            Label(label=self._contrast_gain_range.label, xalign=0), 2, 2, 1, 1
        )

        self._grid.attach(Label(label="Brightness Bias:", xalign=1), 0, 3, 1, 1)
        self._grid.attach(self._brightness_bias, 1, 3, 1, 1)
        self._grid.attach(
            Label(label=self._brightness_bias_range.label, xalign=0), 2, 3, 1, 1
        )

    @property
    def widget(self) -> Widget:
        return self._grid

    @property
    def percentile_threshold(self) -> str:
        return self._percentile_threshold_range.clamp(
            self._percentile_threshold.get_text()
        )

    @percentile_threshold.setter
    def percentile_threshold(self, percentile_threshold: Any) -> None:
        self._percentile_threshold.handler_block_by_func(
            on_positive_float_entry_insert_text
        )

        try:
            self._percentile_threshold.set_text(
                format(
                    _DeepCurveEstimation.model_fields["percentile_threshold"].default
                    if percentile_threshold is None
                    else percentile_threshold,
                    self._percentile_threshold_range.format_spec,
                )
            )
        except (TypeError, ValueError):
            self._percentile_threshold.set_text(str(percentile_threshold))
        finally:
            self._percentile_threshold.handler_unblock_by_func(
                on_positive_float_entry_insert_text
            )

    @property
    def downscaling_factor(self) -> str:
        return self._downscaling_factor_range.clamp(self._downscaling_factor.get_text())

    @downscaling_factor.setter
    def downscaling_factor(self, downscaling_factor: Any) -> None:
        self._downscaling_factor.handler_block_by_func(
            on_positive_int_entry_insert_text
        )

        try:
            self._downscaling_factor.set_text(
                str(
                    int(
                        _DeepCurveEstimation.model_fields["downscaling_factor"].default
                        if downscaling_factor is None
                        else downscaling_factor
                    )
                )
            )
        except (TypeError, ValueError):
            self._downscaling_factor.set_text(str(downscaling_factor))
        finally:
            self._downscaling_factor.handler_unblock_by_func(
                on_positive_int_entry_insert_text
            )

    @property
    def contrast_gain(self) -> str:
        return self._contrast_gain_range.clamp(self._contrast_gain.get_text())

    @contrast_gain.setter
    def contrast_gain(self, contrast_gain: Any) -> None:
        self._contrast_gain.handler_block_by_func(on_positive_float_entry_insert_text)

        try:
            self._contrast_gain.set_text(
                format(
                    _DeepCurveEstimation.model_fields["contrast_gain"].default
                    if contrast_gain is None
                    else contrast_gain,
                    self._contrast_gain_range.format_spec,
                )
            )
        except (TypeError, ValueError):
            self._contrast_gain.set_text(str(contrast_gain))
        finally:
            self._contrast_gain.handler_unblock_by_func(
                on_positive_float_entry_insert_text
            )

    @property
    def brightness_bias(self) -> str:
        return self._brightness_bias_range.clamp(self._brightness_bias.get_text())

    @brightness_bias.setter
    def brightness_bias(self, brightness_bias: Any) -> None:
        self._brightness_bias.handler_block_by_func(on_positive_int_entry_insert_text)

        try:
            self._brightness_bias.set_text(
                str(
                    int(
                        _DeepCurveEstimation.model_fields["brightness_bias"].default
                        if brightness_bias is None
                        else brightness_bias
                    )
                )
            )
        except (TypeError, ValueError):
            self._brightness_bias.set_text(str(brightness_bias))
        finally:
            self._brightness_bias.handler_unblock_by_func(
                on_positive_int_entry_insert_text
            )


class GlobalLinearCorrection:
    _shadows_range = IntEntryRange.from_pydantic_field_info(
        _GlobalLinearCorrection.model_fields["shadows"]
    )
    _midtones_range = IntEntryRange.from_pydantic_field_info(
        _GlobalLinearCorrection.model_fields["midtones"]
    )
    _highlights_range = IntEntryRange.from_pydantic_field_info(
        _GlobalLinearCorrection.model_fields["highlights"]
    )

    def __init__(self):
        self._shadows = Entry(max_length=3, width_chars=4, xalign=1)
        self._midtones = Entry(max_length=3, width_chars=4, xalign=1)
        self._highlights = Entry(max_length=3, width_chars=4, xalign=1)

        self._shadows.connect("insert-text", on_int_entry_insert_text)
        self._shadows.connect(
            "focus-out-event", on_number_entry_focus_out, self._shadows_range
        )
        self._midtones.connect("insert-text", on_positive_int_entry_insert_text)
        self._midtones.connect(
            "focus-out-event", on_number_entry_focus_out, self._midtones_range
        )
        self._highlights.connect("insert-text", on_int_entry_insert_text)
        self._highlights.connect(
            "focus-out-event", on_number_entry_focus_out, self._highlights_range
        )

        self._grid = Grid(column_spacing=5, row_spacing=5)

        self._grid.attach(Label(label="Shadows:", xalign=1), 0, 0, 1, 1)
        self._grid.attach(self._shadows, 1, 0, 1, 1)
        self._grid.attach(Label(label=self._shadows_range.label, xalign=0), 2, 0, 1, 1)

        self._grid.attach(Label(label="Midtones:", xalign=1), 0, 1, 1, 1)
        self._grid.attach(self._midtones, 1, 1, 1, 1)
        self._grid.attach(Label(label=self._midtones_range.label, xalign=0), 2, 1, 1, 1)

        self._grid.attach(Label(label="Highlights:", xalign=1), 0, 2, 1, 1)
        self._grid.attach(self._highlights, 1, 2, 1, 1)
        self._grid.attach(
            Label(label=self._highlights_range.label, xalign=0), 2, 2, 1, 1
        )

    @property
    def widget(self) -> Widget:
        return self._grid

    @property
    def shadows(self) -> str:
        return self._shadows_range.clamp(self._shadows.get_text())

    @shadows.setter
    def shadows(self, shadows: Any) -> None:
        self._shadows.handler_block_by_func(on_int_entry_insert_text)

        try:
            self._shadows.set_text(
                str(
                    int(
                        _GlobalLinearCorrection.model_fields["shadows"].default
                        if shadows is None
                        else shadows
                    )
                )
            )
        except (TypeError, ValueError):
            self._shadows.set_text(str(shadows))
        finally:
            self._shadows.handler_unblock_by_func(on_int_entry_insert_text)

    @property
    def midtones(self) -> str:
        return self._midtones_range.clamp(self._midtones.get_text())

    @midtones.setter
    def midtones(self, midtones: Any) -> None:
        self._midtones.handler_block_by_func(on_positive_int_entry_insert_text)

        try:
            self._midtones.set_text(
                str(
                    int(
                        _GlobalLinearCorrection.model_fields["midtones"].default
                        if midtones is None
                        else midtones
                    )
                )
            )
        except (TypeError, ValueError):
            self._midtones.set_text(str(midtones))
        finally:
            self._midtones.handler_unblock_by_func(on_positive_int_entry_insert_text)

    @property
    def highlights(self) -> str:
        return self._highlights_range.clamp(self._highlights.get_text())

    @highlights.setter
    def highlights(self, highlights: Any) -> None:
        self._highlights.handler_block_by_func(on_int_entry_insert_text)

        try:
            self._highlights.set_text(
                str(
                    int(
                        _GlobalLinearCorrection.model_fields["highlights"].default
                        if highlights is None
                        else highlights
                    )
                )
            )
        except (TypeError, ValueError):
            self._highlights.set_text(str(highlights))
        finally:
            self._highlights.handler_unblock_by_func(on_int_entry_insert_text)
