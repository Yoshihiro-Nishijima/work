from importlib import resources

import pytest
from mbmmi.idw import IDW, create_idw
from orjson import loads


class TestIDW:
    @pytest.fixture(scope="class")
    def idw(self) -> IDW:
        with open(str(resources.files(__package__) / "idw.json")) as f:
            return create_idw(loads(f.read()))

    def test_wafer_size(self, idw):
        assert idw.wafer_size_um == 300000.0
        assert idw.wafer_size_nm == 300000000

    def test_chip_pitch(self, idw):
        assert idw.chip_pitch_um == (20000.0, 20000.0)
        assert idw.chip_pitch_nm == (20000000, 20000000)

    def test_map_offset(self, idw):
        assert idw.map_offset_um == (0.0, 0.0)
        assert idw.map_offset_nm == (0, 0)

    def test_map_origin(self, idw):
        assert idw.map_origin == (7, 7)

    def test_map_center(self, idw):
        assert idw.map_center_nm == (150000000.0, 150000000.0)

    def test_chips(self, idw):
        chips = list(idw.chips())

        assert chips[0].index() == (-2, -7)
        assert chips[-1].index() == (2, 7)
        assert len(chips) == 177

    def test_wafer_coords(self, idw):
        chip = next(idw.chips())

        assert chip.wafer_coords_um() == (-50000.0, -150000.0)
        assert chip.wafer_coords_nm() == (-50000000.0, -150000000.0)

    def test_stage_coords(self, idw):
        chip = next(idw.chips())

        assert chip.stage_coords_um() == (100000.0, 0.0)
        assert chip.stage_coords_nm() == (100000000.0, 0.0)

    def test_stage_rect(self, idw):
        chip = next(idw.chips())

        assert chip.stage_rect_um() == (0.0, 100000.0, 20000.0, 120000.0)
        assert chip.stage_rect_nm() == (0.0, 100000000.0, 20000000.0, 120000000.0)

    def test_mfov_size(self, idw):
        area = idw.areas[1]

        assert area.mfov_size_um == (132.08, 114.209)
        assert area.mfov_size_nm == (132080, 114209)

    def test_sfov_size(self, idw):
        area = idw.areas[1]

        assert area.sfov_size_nm == (1000, 1000)
