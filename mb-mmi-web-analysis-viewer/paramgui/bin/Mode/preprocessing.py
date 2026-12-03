from collections.abc import Mapping
from typing import Any

from gi.repository.Gtk import Box, CheckButton, Entry, Frame, Label, Orientation, Widget
from handlers import (
    FloatEntryRange,
    IntEntryRange,
    on_number_entry_focus_out,
    on_positive_float_entry_insert_text,
    on_positive_int_entry_insert_text,
)
from mbmmi.recipe.inspection import Preprocessing as _Preprocessing


class BrightnessContrastCorrection:
    _clip_limit_range = IntEntryRange.from_pydantic_field_info(
        _Preprocessing.model_fields["clip_limit"]
    )
    _block_size_range = IntEntryRange.from_pydantic_field_info(
        _Preprocessing.model_fields["block_size"]
    )

    def __init__(self):
        self._brightness_contrast_correction = CheckButton(
            label="Brightness Contrast Correction"
        )
        self._frame = Frame(
            label_widget=self._brightness_contrast_correction,
            label_xalign=0.035,
            margin=5,
        )
        self._clip_limit = Entry(max_length=3, width_chars=4, xalign=1)
        self._block_size = Entry(max_length=4, width_chars=4, xalign=1)

        self._clip_limit.connect("insert-text", on_positive_int_entry_insert_text)
        self._clip_limit.connect(
            "focus-out-event", on_number_entry_focus_out, self._clip_limit_range
        )
        self._block_size.connect("insert-text", on_positive_int_entry_insert_text)
        self._block_size.connect(
            "focus-out-event", on_number_entry_focus_out, self._block_size_range
        )

        box = Box(orientation=Orientation.HORIZONTAL, spacing=5, margin=5)
        box.add(Label(label="Clip Limit:", width_chars=11, xalign=1))
        box.add(self._clip_limit)
        box.add(Label(label="Block Size:", width_chars=12, xalign=1))
        box.add(self._block_size)
        self._frame.add(box)

    @property
    def widget(self) -> Widget:
        return self._frame

    @property
    def brightness_contrast_correction(self) -> bool:
        return self._brightness_contrast_correction.get_active()

    @brightness_contrast_correction.setter
    def brightness_contrast_correction(self, enabled: bool) -> None:
        self._brightness_contrast_correction.set_active(enabled)

    @property
    def clip_limit(self) -> str:
        return self._clip_limit_range.clamp(self._clip_limit.get_text())

    @clip_limit.setter
    def clip_limit(self, clip_limit: Any) -> None:
        self._clip_limit.handler_block_by_func(on_positive_int_entry_insert_text)

        try:
            self._clip_limit.set_text(
                str(
                    int(
                        _Preprocessing.model_fields["clip_limit"].default
                        if clip_limit is None
                        else clip_limit
                    )
                )
            )
        except (TypeError, ValueError):
            self._clip_limit.set_text(str(clip_limit))
        finally:
            self._clip_limit.handler_unblock_by_func(on_positive_int_entry_insert_text)

    @property
    def block_size(self) -> str:
        return self._block_size_range.clamp(self._block_size.get_text())

    @block_size.setter
    def block_size(self, block_size: Any) -> None:
        self._block_size.handler_block_by_func(on_positive_int_entry_insert_text)

        try:
            self._block_size.set_text(
                str(
                    int(
                        _Preprocessing.model_fields["block_size"].default
                        if block_size is None
                        else block_size
                    )
                )
            )
        except (TypeError, ValueError):
            self._block_size.set_text(str(block_size))
        finally:
            self._block_size.handler_unblock_by_func(on_positive_int_entry_insert_text)


class Blur:
    _sigma_color_range = IntEntryRange.from_pydantic_field_info(
        _Preprocessing.model_fields["sigma_color"]
    )
    _sigma_space_range = IntEntryRange.from_pydantic_field_info(
        _Preprocessing.model_fields["sigma_space"]
    )

    def __init__(self):
        self._blur = CheckButton(label="Blur")
        self._frame = Frame(label_widget=self._blur, label_xalign=0.015, margin=5)
        self._sigma_color = Entry(max_length=3, width_chars=4, xalign=1)
        self._sigma_space = Entry(max_length=1, width_chars=4, xalign=1)

        self._sigma_color.connect("insert-text", on_positive_int_entry_insert_text)
        self._sigma_color.connect(
            "focus-out-event", on_number_entry_focus_out, self._sigma_color_range
        )
        self._sigma_space.connect("insert-text", on_positive_int_entry_insert_text)
        self._sigma_space.connect(
            "focus-out-event", on_number_entry_focus_out, self._sigma_space_range
        )

        box = Box(orientation=Orientation.HORIZONTAL, spacing=5, margin=5)
        box.add(Label(label="Sigma Color:", width_chars=11, xalign=1))
        box.add(self._sigma_color)
        box.add(Label(label="Sigma Space:", width_chars=12, xalign=1))
        box.add(self._sigma_space)
        self._frame.add(box)

    @property
    def widget(self) -> Widget:
        return self._frame

    @property
    def blur(self) -> bool:
        return self._blur.get_active()

    @blur.setter
    def blur(self, enabled: bool) -> None:
        self._blur.set_active(enabled)

    @property
    def sigma_color(self) -> str:
        return self._sigma_color_range.clamp(self._sigma_color.get_text())

    @sigma_color.setter
    def sigma_color(self, sigma_color: Any) -> None:
        self._sigma_color.handler_block_by_func(on_positive_int_entry_insert_text)

        try:
            self._sigma_color.set_text(
                str(
                    int(
                        _Preprocessing.model_fields["sigma_color"].default
                        if sigma_color is None
                        else sigma_color
                    )
                )
            )
        except (TypeError, ValueError):
            self._sigma_color.set_text(str(sigma_color))
        finally:
            self._sigma_color.handler_unblock_by_func(on_positive_int_entry_insert_text)

    @property
    def sigma_space(self) -> str:
        return self._sigma_space_range.clamp(self._sigma_space.get_text())

    @sigma_space.setter
    def sigma_space(self, sigma_space: Any) -> None:
        self._sigma_space.handler_block_by_func(on_positive_int_entry_insert_text)

        try:
            self._sigma_space.set_text(
                str(
                    int(
                        _Preprocessing.model_fields["sigma_space"].default
                        if sigma_space is None
                        else sigma_space
                    )
                )
            )
        except (TypeError, ValueError):
            self._sigma_space.set_text(str(sigma_space))
        finally:
            self._sigma_space.handler_unblock_by_func(on_positive_int_entry_insert_text)


class Zoom:
    _ratio_range = FloatEntryRange.from_pydantic_field_info(
        _Preprocessing.model_fields["zoom_ratio"], ".1f"
    )

    def __init__(self):
        self._zoom = CheckButton(label="Zoom")
        self._frame = Frame(label_widget=self._zoom, label_xalign=0.04, margin=5)
        self._ratio = Entry(max_length=3, width_chars=4, xalign=1)

        self._ratio.connect("insert-text", on_positive_float_entry_insert_text)
        self._ratio.connect(
            "focus-out-event", on_number_entry_focus_out, self._ratio_range
        )

        box = Box(orientation=Orientation.HORIZONTAL, spacing=5, margin=5)
        box.add(Label(label="Ratio:", width_chars=11, xalign=1))
        box.add(self._ratio)
        self._frame.add(box)

    @property
    def widget(self) -> Widget:
        return self._frame

    @property
    def zoom(self) -> bool:
        return self._zoom.get_active()

    @zoom.setter
    def zoom(self, enabled: bool) -> None:
        self._zoom.set_active(enabled)

    @property
    def ratio(self) -> str:
        return self._ratio_range.clamp(self._ratio.get_text())

    @ratio.setter
    def ratio(self, ratio: Any) -> None:
        self._ratio.handler_block_by_func(on_positive_float_entry_insert_text)

        try:
            self._ratio.set_text(
                format(
                    _Preprocessing.model_fields["zoom_ratio"].default
                    if ratio is None
                    else ratio,
                    self._ratio_range.format_spec,
                )
            )
        except (TypeError, ValueError):
            self._ratio.set_text(str(ratio))
        finally:
            self._ratio.handler_unblock_by_func(on_positive_float_entry_insert_text)


class Preprocessing:
    def __init__(self):
        self._brightness_contrast_correction = BrightnessContrastCorrection()
        self._blur = Blur()
        self._zoom = Zoom()

        bottom = Box(orientation=Orientation.HORIZONTAL)
        bottom.add(self._zoom.widget)

        self._box = Box(orientation=Orientation.VERTICAL)
        self._box.add(self._brightness_contrast_correction.widget)
        self._box.add(self._blur.widget)
        self._box.add(bottom)

    @property
    def widget(self) -> Widget:
        return self._box

    @property
    def value(self) -> Mapping[str, Any]:
        return {
            "brightnessContrastCorrection": (
                self._brightness_contrast_correction.brightness_contrast_correction
            ),
            "clipLimit": int(self._brightness_contrast_correction.clip_limit),
            "blockSize": int(self._brightness_contrast_correction.block_size),
            "blur": self._blur.blur,
            "sigmaColor": int(self._blur.sigma_color),
            "sigmaSpace": int(self._blur.sigma_space),
            "zoom": self._zoom.zoom,
            "zoomRatio": float(self._zoom.ratio),
        }

    @value.setter
    def value(self, value: Mapping[str, Any]) -> None:
        self._brightness_contrast_correction.brightness_contrast_correction = value.get(
            "brightnessContrastCorrection", False
        )
        self._brightness_contrast_correction.clip_limit = value.get("clipLimit")
        self._brightness_contrast_correction.block_size = value.get("blockSize")
        self._blur.blur = value.get("blur", False)
        self._blur.sigma_color = value.get("sigmaColor")
        self._blur.sigma_space = value.get("sigmaSpace")
        self._zoom.zoom = value.get("zoom", False)
        self._zoom.ratio = value.get("zoomRatio")
