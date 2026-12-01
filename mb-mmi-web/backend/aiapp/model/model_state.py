from enum import IntEnum


class ModelState(IntEnum):
    QUEUED = 0
    PROCESSING = 1
    FINISHED = 2
    ERROR = 3
    CANCEL = 4
