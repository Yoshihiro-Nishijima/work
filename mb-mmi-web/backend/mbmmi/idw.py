from collections.abc import Iterator, Mapping
from dataclasses import dataclass
from typing import Any

import numpy as np


@dataclass(eq=False, frozen=True, kw_only=True)
class IDW:
    wafer_size_nm: int
    chip_array: tuple[int, int]
    chip_pitch_nm: tuple[int, int]
    map_offset_nm: tuple[int, int]
    map_origin: tuple[int, int]
    map_center_nm: tuple[float, float]
    existence_chips: np.ndarray[tuple[int, int], bool]
    areas: Mapping[int, "InspectionArea"]

    @property
    def wafer_size_um(self) -> float:
        return self.wafer_size_nm / 1000.0

    @property
    def chip_pitch_um(self) -> tuple[float, float]:
        return self.chip_pitch_nm[0] / 1000.0, self.chip_pitch_nm[1] / 1000.0

    @property
    def map_offset_um(self) -> tuple[float, float]:
        return self.map_offset_nm[0] / 1000.0, self.map_offset_nm[1] / 1000.0

    def chips(self) -> Iterator["Chip"]:
        return (
            Chip(self, (x, y))
            for (y, x), existence in np.ndenumerate(self.existence_chips)
            if existence
        )


class Chip:
    _idw: IDW
    _index: tuple[int, int]

    def __init__(self, idw: "IDW", index: tuple[int, int]):
        self._idw = idw
        self._index = index

    def index(self) -> tuple[int, int]:
        origin_x, origin_y = self._idw.map_origin
        return self._index[0] - origin_x, self._index[1] - origin_y

    def wafer_coords_um(self) -> tuple[float, float]:
        x, y = self.wafer_coords_nm()
        return x / 1000.0, y / 1000.0

    def wafer_coords_nm(self) -> tuple[float, float]:
        pitch_x, pitch_y = self._idw.chip_pitch_nm
        center_x, center_y = self._idw.map_center_nm
        return pitch_x * self._index[0] - center_x, pitch_y * self._index[1] - center_y

    def stage_coords_um(self) -> tuple[float, float]:
        x, y = self.stage_coords_nm()
        return x / 1000.0, y / 1000.0

    def stage_coords_nm(self) -> tuple[float, float]:
        x, y = self.wafer_coords_nm()
        radius = self._idw.wafer_size_nm / 2
        return x + radius, y + radius

    def stage_rect_um(
        self,
    ) -> tuple[float, float, float, float]:  # (bottom, left, top, right)
        bottom, left, top, right = self.stage_rect_nm()
        return bottom / 1000.0, left / 1000.0, top / 1000.0, right / 1000.0

    def stage_rect_nm(
        self,
    ) -> tuple[float, float, float, float]:  # (bottom, left, top, right)
        left, bottom = self.stage_coords_nm()
        pitch_x, pitch_y = self._idw.chip_pitch_nm
        return bottom, left, bottom + pitch_y, left + pitch_x


@dataclass(eq=False, frozen=True)
class InspectionArea:
    mfov_size_nm: tuple[int, int]  # (width, height)
    sfov_size_nm: tuple[int, int]  # (width, height)

    @property
    def mfov_size_um(self) -> tuple[float, float]:
        width, height = self.mfov_size_nm
        return width / 1000.0, height / 1000.0


def create_idw(full_idw_dict: dict[str, Any]) -> IDW:
    chip_array = full_idw_dict["chipArray"]
    chip_pitch = full_idw_dict["chipPitch"]
    map_offset = full_idw_dict["mapOffset"]
    map_origin = full_idw_dict["mapOrigin"]
    chips = full_idw_dict["chipExist"]

    chips.reverse()

    return IDW(
        wafer_size_nm=full_idw_dict["waferSize"],
        chip_array=(chip_array["x"], chip_array["y"]),
        chip_pitch_nm=(chip_pitch["x"], chip_pitch["y"]),
        map_offset_nm=(map_offset["x"], map_offset["y"]),
        map_origin=(map_origin["x"], map_origin["y"]),
        map_center_nm=(
            chip_pitch["x"] * chip_array["x"] / 2 - map_offset["x"],
            chip_pitch["y"] * chip_array["y"] / 2 - map_offset["y"],
        ),
        existence_chips=np.array(
            [[chip != "0" for chip in row] for row in chips], dtype=bool
        ),
        areas={
            area["no"]: InspectionArea(
                mfov_size_nm=(area["mFOVSize"]["x"], area["mFOVSize"]["y"]),
                sfov_size_nm=(area["sFOVSize"]["x"], area["sFOVSize"]["y"]),
            )
            for area in full_idw_dict["inspectionArea"]
        },
    )
