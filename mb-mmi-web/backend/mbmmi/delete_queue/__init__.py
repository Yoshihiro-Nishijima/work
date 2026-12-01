"""delete_queue package: helpers to enqueue delete jobs.

This package exposes a small compatibility API so callers can import either the
module-level functions (add, delete_job, ...) or the class-based service.
"""

from .queue_manager import DeleteQueueService

__all__ = [
    "DeleteQueueService",
    "add",
    "delete",
    "delete_result",
    "delete_tooldata",
    "is_result",
    "search",
]
