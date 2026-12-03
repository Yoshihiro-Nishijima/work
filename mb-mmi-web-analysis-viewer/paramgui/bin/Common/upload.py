from collections.abc import Collection, Iterable, Mapping
from typing import Any, cast

from gi.repository.Gtk import (
    Align,
    Box,
    CheckButton,
    ComboBoxText,
    Frame,
    Label,
    Orientation,
    Widget,
)
from mbmmi.env import Settings
from orjson import loads


class _UploadDestination:
    def __init__(self, label: str, servers: Iterable[str]):
        self._upload = CheckButton(label=label)
        self._server = ComboBoxText(width_request=255)
        self._defect_images = CheckButton(label="Defect Images", halign=Align.START)
        self._um_marker = CheckButton(label="μm marker", halign=Align.START)

        for server in servers:
            self._server.append_text(server)

        server_box = Box(orientation=Orientation.HORIZONTAL, spacing=5)
        server_box.add(Label(label="Server"))
        server_box.add(self._server)

        box = Box(
            orientation=Orientation.VERTICAL, margin_start=5, margin_end=5, spacing=5
        )
        box.pack_start(server_box, False, False, 0)
        box.pack_start(self._defect_images, False, False, 0)
        box.pack_start(self._um_marker, False, False, 0)

        self._frame = Frame(label_widget=self._upload, label_xalign=0.01)
        self._frame.add(box)

    @property
    def widget(self) -> Widget:
        return self._frame

    @property
    def value(self) -> Mapping[str, Any]:
        return {
            "enabled": self.upload,
            "server": self.server,
            "defectImages": self.defect_images,
            "umMarker": self.um_marker,
        }

    @value.setter
    def value(self, value: Mapping[str, Any]) -> None:
        self.upload = value.get("enabled")  # type: ignore[assignment]
        self.server = value.get("server")  # type: ignore[assignment]
        self.defect_images = value.get("defectImages")  # type: ignore[assignment]
        self.um_marker = value.get("umMarker")  # type: ignore[assignment]

    @property
    def upload(self) -> bool:
        return self._upload.get_active()

    @upload.setter
    def upload(self, upload: Any) -> None:
        try:
            self._upload.set_active(bool(upload))
        except (TypeError, ValueError):
            self._upload.set_active(False)

    @property
    def server(self) -> str:
        return self._server.get_active_text() or ""

    @server.setter
    def server(self, server: Any) -> None:
        for i, entry in enumerate(cast(Iterable[tuple[str]], self._server.get_model())):
            if entry[0] == server:
                self._server.set_active(i)
                return

        self._server.set_active(-1)

    @property
    def defect_images(self) -> bool:
        return self._defect_images.get_active()

    @defect_images.setter
    def defect_images(self, defect_images: Any) -> None:
        try:
            self._defect_images.set_active(bool(defect_images))
        except (TypeError, ValueError):
            self._defect_images.set_active(False)

    @property
    def um_marker(self) -> bool:
        return self._um_marker.get_active()

    @um_marker.setter
    def um_marker(self, um_marker: Any) -> None:
        try:
            self._um_marker.set_active(bool(um_marker))
        except (TypeError, ValueError):
            self._um_marker.set_active(False)


class UploadParam:
    def __init__(self, servers: Iterable[str] | None = None):
        if servers is None:
            with open(Settings().config_path().upload(), "rb") as f:
                servers = [server["name"] for server in loads(f.read())["servers"]]

        # Output design-based defect coordinates checkbox
        self._output_design_based_defect_coords = CheckButton(
            label="Output design-based defect coordinates",
            halign=Align.START,
            margin=5,
        )

        self._destinations = [
            _UploadDestination("Upload 1", servers),
            _UploadDestination("Upload 2", servers),
        ]

        destinations_box = Box(orientation=Orientation.HORIZONTAL, spacing=10)
        destinations_box.add(self._destinations[0].widget)
        destinations_box.add(self._destinations[1].widget)

        self._box = Box(orientation=Orientation.VERTICAL, spacing=5)
        self._box.add(self._output_design_based_defect_coords)
        self._box.add(destinations_box)

    @property
    def widget(self) -> Widget:
        return self._box

    @property
    def value(self) -> Collection[Mapping[str, Any]]:
        return [self._destinations[0].value, self._destinations[1].value]

    @value.setter
    def value(self, value: Collection[Mapping[str, Any]]) -> None:
        for destination, v in zip(self._destinations, value, strict=False):
            destination.value = v

        for destination in self._destinations[len(value) :]:
            destination.value = {}

    @property
    def output_design_based_defect_coords(self) -> bool:
        return self._output_design_based_defect_coords.get_active()

    @output_design_based_defect_coords.setter
    def output_design_based_defect_coords(self, value: Any) -> None:
        try:
            self._output_design_based_defect_coords.set_active(bool(value))
        except (TypeError, ValueError):
            self._output_design_based_defect_coords.set_active(False)

    def set_output_design_based_defect_coords_sensitive(self, enabled: bool) -> None:
        self._output_design_based_defect_coords.set_sensitive(enabled)
