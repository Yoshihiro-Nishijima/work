from enum import IntEnum


class JobProcessState(IntEnum):
    UNKNOWN = 0
    QUEUED = 1
    CREATING_LEARNING_DATA = 2
    LEARNING = 3
