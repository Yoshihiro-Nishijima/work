"""

"""
from Util.Utils import Utils


class CheckModeParam:
    def __init__(self):
        """construct"""

    """
    SearchArea
    """

    @classmethod
    def check_search_area(cls, value):
        if value is None:
            rlt = False
        else:
            rlt = Utils.isNumberRange(value, 2, 96)
        return rlt

    """
    CorrectionMagX
    """

    @classmethod
    def check_correction_mag_x(cls, value):
        if value is None:
            rlt = False
        else:
            rlt = Utils.isNumberRange(value, 0.5, 1.5)
        return rlt

    """
    CorrectionMagY
    """

    @classmethod
    def check_correction_mag_y(cls, value):
        if value is None:
            rlt = False
        else:
            rlt = Utils.isNumberRange(value, 0.5, 1.5)
        return rlt

    """
    CorrectionRotation
    """

    @classmethod
    def check_correction_rotation(cls, value):
        if value is None:
            rlt = False
        else:
            rlt = Utils.isNumberRange(value, -190, 190)
        return rlt

    """
    FOV
    """

    @classmethod
    def check_clipping_fov(cls, value):
        if value is None:
            rlt = False
        else:
            rlt = Utils.isNumberRange(value, 0.135, 45)
        return rlt

    """
    Distance
    """

    @classmethod
    def check_distance(cls, value):
        if value is None:
            rlt = False
        else:
            rlt = Utils.isNumberRange(value, 0.0, 100000.0)
        return rlt
