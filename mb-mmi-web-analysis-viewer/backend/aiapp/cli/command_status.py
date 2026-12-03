from enum import IntEnum


class CommandStatus(IntEnum):
    SUCCESS = 0
    OTHER_ERROR = 1
    INTERRUPTION_BY_USER = 2
    READ_ERROR = 3
    PREPROCESSING_ERROR = 4
    WRITE_ERROR = 5
    TRAINING_ERROR = 6
