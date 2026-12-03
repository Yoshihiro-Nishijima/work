from anyio import sleep
from mbmmi.env import get_settings

from aiapp.model.file_manager import ModelFileManager
from aiapp.model.path import TrainingDataPath

# TODO intervalは要調整
INTERVAL = 10


_model_file_manager: ModelFileManager = None


def get_model_file_manager() -> ModelFileManager:
    """モデルファイルマネージャ取得

    Returns:
        ModelFileManager: ジョブマネージャ
    """
    return _model_file_manager


def set_model_file_manager(model_file_manager: ModelFileManager):
    """ジョブマネージャをグローバル変数に設定

    Args:
        job_manager (JobManager): ジョブマネージャ
    """
    global _model_file_manager
    _model_file_manager = model_file_manager


async def watch_deleteing_model(
    interval: float = INTERVAL,
):
    """削除中モデルリストファイル監視

    無限ループを行うため、使用・修正に注意すること

    Args:
        interval (float): 監視間隔(秒)
    """
    settings = get_settings()
    model_file_manager = ModelFileManager(TrainingDataPath(settings.training_data_dir))

    set_model_file_manager(model_file_manager)

    while True:
        await sleep(interval)

        while await model_file_manager.delete_generation_dir():
            pass
