import pytest
from aiapp.job.job import is_in_progress
from mbmmi.training.job_info import JobProcessState


@pytest.mark.parametrize(
    ("status", "expected"),
    [
        (JobProcessState.UNKNOWN, False),
        (JobProcessState.QUEUED, False),
        (JobProcessState.CREATING_LEARNING_DATA, True),
        (JobProcessState.LEARNING, True),
    ],
)
def test_is_in_progress(status, expected):
    assert is_in_progress(status) is expected
