"""

"""
import json
import os
import re
import subprocess

from Util.Consts import Consts


class Utils:
    def __init__(self):
        """construct"""

    """
    regex match
    """

    @classmethod
    def matchRegexStr(cls, value, regStr, isEmpty=False):
        rlt = False
        if value is None:
            rlt = False
        elif isEmpty is True and len(value) == 0:
            rlt = True
        elif re.fullmatch(regStr, value):
            rlt = True

        return rlt

    """
    value <= max and value >= min
    """

    @classmethod
    def isNumberRange(cls, value, min_, max_):
        rlt = False
        if value is None:
            rlt = False
        elif cls.isFloat(value) and min_ <= value <= max_:
            rlt = True

        return rlt

    """
    value <= maxt
    """

    @classmethod
    def isNumberRangeMax(cls, value, max):
        rlt = False
        if value is None:
            rlt = False
        elif cls.isFloat(value) and value <= max:
            rlt = True

        return rlt

    """
    value >= min
    """

    @classmethod
    def isNumberRangeMin(cls, value, min):
        rlt = False
        if value is None:
            rlt = False
        elif cls.isFloat(value) and value >= min:
            rlt = True

        return rlt

    """
    value is integer
    """

    @classmethod
    def isInt(cls, value):
        ret = True
        try:
            int(value)
        except ValueError:
            ret = False
        except TypeError:
            ret = False

        return ret

    """
    value is float
    """

    @classmethod
    def isFloat(cls, value):
        ret = True
        try:
            float(value)
        except ValueError:
            ret = False
        except TypeError:
            ret = False

        return ret
