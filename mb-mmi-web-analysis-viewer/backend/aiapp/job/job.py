from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import Annotated

from anyio.abc import Process
from mbmmi.training.job_info import JobProcessState
from pydantic import PlainValidator


def is_in_progress(status: JobProcessState) -> bool:
    """ジョブの状態が実行中か判定する

    Args:
        status (JobProcessState): ジョブの状態
    Returns:
        bool: 実行中(前処理実行中 or 学習実行中)ならばTrue
    """
    return (
        status == JobProcessState.CREATING_LEARNING_DATA
        or status == JobProcessState.LEARNING
    )


def process_validator(value: Process | None):
    if (value is None) or isinstance(value, Process):
        return
    msg = f"Expected process, Process:{type(value)}"
    raise TypeError(msg)


@dataclass(order=True)
class TrainingJob:
    id: int
    submit_date: datetime
    execution_date: datetime | None
    finish_prospect_date: datetime | None
    training_type: str
    model_name: str
    generation_name: str
    process_state: JobProcessState
    # 進捗率(%)
    progress: float
    preprocess_total: int
    work_dir: Path
    process: Annotated[Process | None, PlainValidator(process_validator)]
    gpu_id: int | None = None
