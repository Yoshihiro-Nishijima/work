from collections.abc import Mapping, Sequence
from contextlib import suppress
from typing import Any

from gi.repository.Gtk import (
    Box,
    Entry,
    Label,
    Orientation,
    Widget,
)
from handlers import (
    FloatEntryRange,
    on_number_entry_focus_out,
    on_positive_float_entry_insert_text,
)
from mbmmi.recipe.inspection import DefectFeatureExtraction


class DefectFeatureExtractionSetting:
    _feature_angle_range = FloatEntryRange(0, 179.9, ".1f")

    def __init__(self):
        feature_angle_label_box = Box(orientation=Orientation.HORIZONTAL)
        feature_angle_label_box.pack_start(
            Label(label="Feature Angles [degrees]:"), False, False, 0
        )
        feature_angle_label_box.pack_end(
            Label(label=self._feature_angle_range.label), False, False, 0
        )

        feature_angle_entries = [None, None, None, None]
        feature_angle_entry_box = Box(orientation=Orientation.HORIZONTAL)
        for i in range(3, -1, -1):
            entry = Entry(max_length=5, width_chars=5, xalign=1)
            entry.connect("insert-text", on_positive_float_entry_insert_text)
            entry.connect(
                "focus-out-event", on_number_entry_focus_out, self._feature_angle_range
            )
            feature_angle_entries[i] = entry
            feature_angle_entry_box.pack_end(entry, False, False, 5)
        self._feature_angle_entries: Sequence[Entry] = feature_angle_entries

        self._box = Box(orientation=Orientation.VERTICAL, margin=5, spacing=5)
        self._box.add(feature_angle_label_box)
        self._box.add(feature_angle_entry_box)

    @property
    def widget(self) -> Widget:
        return self._box

    @property
    def value(self) -> Mapping[str, Any]:
        return {"featureAngles": self.feature_angles}

    @value.setter
    def value(self, value: Mapping[str, Any]) -> None:
        self.feature_angles = value.get("featureAngles")

    @property
    def feature_angles(self) -> Sequence[float]:
        angles = DefectFeatureExtraction.model_fields[
            "feature_angles"
        ].default_factory()

        for i, entry in enumerate(self._feature_angle_entries):
            with suppress(ValueError):
                angles[i] = float(self._feature_angle_range.clamp(entry.get_text()))

        return angles

    @feature_angles.setter
    def feature_angles(self, angles: Any) -> None:
        defaults = DefectFeatureExtraction.model_fields[
            "feature_angles"
        ].default_factory()

        if not isinstance(angles, Sequence) or isinstance(angles, (str, bytes)):
            for entry, angle in zip(self._feature_angle_entries, defaults, strict=True):
                entry.set_text(format(angle, self._feature_angle_range.format_spec))
            return

        for i, entry in enumerate(self._feature_angle_entries):
            try:
                angle = format(float(angles[i]), self._feature_angle_range.format_spec)
            except IndexError:
                angle = format(defaults[i], self._feature_angle_range.format_spec)
            except TypeError:
                angle = ""
            except ValueError:
                angle = str(angles[i])

            entry.set_text(angle)
