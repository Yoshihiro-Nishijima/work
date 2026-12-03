# ruff: noqa: F401 未使用の(本番|モック)importを削除しないため

from aiapp.config import IS_MOCKED_TRAINING

if IS_MOCKED_TRAINING:
    from aiapp.training.mock.run_training import run_training
else:
    from aiapp.training.run_training import run_training
