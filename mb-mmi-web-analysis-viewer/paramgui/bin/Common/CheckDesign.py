"""

"""
from Util.Utils import Utils


class CheckDesign:
    def __init__(self):
        """construct"""

    """
    Comment
    """

    @classmethod
    def check_comment(cls, value):
        if not isinstance(value, str):
            rlt = False
        elif len(value) > 40:
            rlt = False
        else:
            rlt = Utils.matchRegexStr(value, r"[a-zA-Z0-9_\-]+", True)
        return rlt

    """
    IDD_Cond - DesignData
    """

    @classmethod
    def check_design_data(cls, value):
        rlt = False
        if value is None:
            rlt = False
        elif len(value) <= 0:
            rlt = False
        elif len(value) > 100:
            rlt = False
        elif Utils.matchRegexStr(value, r"[a-zA-Z0-9_\-%]+", True):
            rlt = True

        return rlt

    """
    IDD_Cond - Cell_Name
    """

    @classmethod
    def check_cell_name(cls, value):
        rlt = False
        if value is None:
            rlt = False
        elif len(value) > 40:
            rlt = False
        elif Utils.matchRegexStr(value, r"[a-zA-Z0-9_\-]+", True):
            rlt = True

        return rlt

    """
    OffsetX
    """

    @classmethod
    def check_offset_x(cls, value):
        if value is None:
            rlt = False
        else:
            rlt = Utils.isNumberRange(value, -30000000, 30000000)
        return rlt

    """
    OffsetY
    """

    @classmethod
    def check_offset_y(cls, value):
        if value is None:
            rlt = False
        else:
            rlt = Utils.isNumberRange(value, -30000000, 30000000)
        return rlt

    """
    LayerID
    """

    @classmethod
    def check_layer_id(cls, value):
        if value is None:
            rlt = False
        else:
            rlt = Utils.isNumberRange(value, 0, 2147483647)
        return rlt

    """
    LayerNo
    """

    @classmethod
    def check_layer_no(cls, value):
        if value is None:
            rlt = False
        else:
            rlt = Utils.isNumberRange(value, 0, 2147483647)
        return rlt

    """
    DataType
    """

    @classmethod
    def check_data_type(cls, value):
        if value is None:
            rlt = False
        else:
            rlt = Utils.isNumberRange(value, 0, 2147483647)
        return rlt

    """
    Filter Dilation
    """

    @classmethod
    def check_filter_dilation(cls, value):
        return Utils.isNumberRange(value, -100, 100)

    """
    Size_X
    """

    @classmethod
    def check_size_x(cls, value):
        if value is None:
            rlt = False
        else:
            rlt = Utils.isNumberRange(value, 0.01, 1000)
        return rlt

    """
    Size_Y
    """

    @classmethod
    def check_size_y(cls, value):
        if value is None:
            rlt = False
        else:
            rlt = Utils.isNumberRange(value, 0.01, 1000)
        return rlt

    """
    Pitch_X
    """

    @classmethod
    def check_pitch_x(cls, value):
        if value is None:
            rlt = False
        else:
            rlt = Utils.isNumberRange(value, 0.01, 1000)
        return rlt

    """
    Pitch_Y
    """

    @classmethod
    def check_pitch_y(cls, value):
        if value is None:
            rlt = False
        else:
            rlt = Utils.isNumberRange(value, 0.01, 1000)
        return rlt

    """
    Shift_X
    """

    @classmethod
    def check_shift_x(cls, value):
        if value is None:
            rlt = False
        else:
            rlt = Utils.isNumberRange(value, 0, 1000)
        return rlt

    """
    Shift_Y
    """

    @classmethod
    def check_shift_y(cls, value):
        if value is None:
            rlt = False
        else:
            rlt = Utils.isNumberRange(value, 0, 1000)
        return rlt
