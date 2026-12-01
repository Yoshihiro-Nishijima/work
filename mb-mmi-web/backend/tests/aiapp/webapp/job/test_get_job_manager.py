from aiapp.job.manager import JobManager
from aiapp.webapp.job import get_job_manager, set_job_manager


def test_get_job_manager():
    """get_job_manager/set_job_manager"""
    expected_job_manager = JobManager(4)
    set_job_manager(expected_job_manager)
    assert get_job_manager() == expected_job_manager
