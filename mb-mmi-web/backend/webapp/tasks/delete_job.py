from logging import getLogger

from mbmmi.delete_queue.delete_file_manager import delete_trash
from mbmmi.delete_queue.queue_manager import DeleteQueueService
from mbmmi.env import get_settings

logger = getLogger("uvicorn.mmi.delete_job")


async def watch_delete_job() -> None:
    """削除ジョブキューを永続監視し、待機ジョブを順次処理する。

    1. 起動時に RUNNING 状態のジョブを再開
    2. BRPOP を使って待機ジョブを取得し削除処理を実行
    3. 外部停止条件は未実装 (should_stop は常に False)

    Returns:
        None
    """
    dq = DeleteQueueService()

    logger.info("[DeleteJob] Checking Redis availability...")
    available = await dq._qm.isAvailable()
    if not available:
        logger.error("[DeleteJob] Redis is not available. Delete Job Watcher stopped.")
        return
    logger.info("[DeleteJob] Redis is available.")

    def should_stop():
        # WEBサーバ稼働中は動き続ける。終了トリガーが必要かどうかは要検討
        return False

    logger.info("[DeleteJob] Start Delete Job Watcher.")

    # 最初に実行中(処理中)ジョブを処理
    running_jobs = await dq.get_running_jobs()
    for job in running_jobs:
        # 対象が ResultかToolDataか判定(スナップショットにnameがあれば Result)
        is_result = True if job.resource_snapshot.get("name") else False
        if is_result:
            logger.info("[DeleteJob] Continue Delete Result Job: %s", job.name)
            await _run_delete_result(dq, job.name)
        else:
            logger.info("[DeleteJob] Continue Delete ToolData Job: %s", job.name)
            await _run_delete_tooldata(dq, job.name)

    # 無限ループで待機中ジョブを処理
    while False:
        job = await dq.start(should_stop)
        if not job:
            continue
        # 対象が ResultかToolDataか判定(スナップショットにnameがあれば Result)
        is_result = True if job.resource_snapshot.get("name") else False
        if is_result:
            logger.info("[DeleteJob] Start Delete Result Job: %s", job.name)
            await _run_delete_result(dq, job.name)
        else:
            logger.info("[DeleteJob] Start Delete ToolData Job: %s", job.name)
            await _run_delete_tooldata(dq, job.name)


async def _run_delete_result(dq: DeleteQueueService, name: str) -> None:
    """Result削除ジョブを実行

    流れ:
        1. ゴミ箱からファイル/ディレクトリ削除
        2. 全削除後 complete 呼び出し

    Args:
        dq (DeleteQueueService): 削除キュー管理インスタンス。
        name (str): 削除対象 ResultName。

    Returns:
        None
    """

    try:
        # 1. ディレクトリ削除
        settings = get_settings()
        process = await delete_trash(
            settings, settings.result_trash_path(name).__fspath__()
        )
        if process.returncode != 0:
            logger.error("[DeleteJob] Delete Trash Error. %s: %s", name, process.stderr)
            await dq.fail(name, error_message=str(process.stderr))
            return
    except Exception as e:
        logger.exception("[DeleteJob] Unexpected Error. %s", name)
        await dq.fail(name, error_message=str(e))
        return

    try:
        # 2. 完了
        await dq.complete(name)
        logger.info("[DeleteJob] Complete Delete Result Job. %s", name)
    except Exception as e:
        logger.exception("[DeleteJob] Failed Delete Result. %s", name)
        await dq.fail(name, error_message=str(e))


async def _run_delete_tooldata(dq: DeleteQueueService, name: str) -> None:
    """ToolData 削除ジョブを実行

    流れ:
        1. ゴミ箱からファイル/ディレクトリ削除
        2. 全削除後 complete 呼び出し

    Args:
        dq (DeleteQueueService): 削除キュー管理インスタンス。
        name (str): 削除対象 ToolData 名。

    Returns:
        None
    """

    try:
        # 1. ディレクトリ削除
        settings = get_settings()
        process = await delete_trash(
            settings, settings.tool_data_trash_path(name).__fspath__()
        )
        if process.returncode != 0:
            logger.error("[DeleteJob] Delete Trash Error. %s: %s", name, process.stderr)
            await dq.fail(name, error_message=str(process.stderr))
            return
    except Exception as e:
        logger.exception("[DeleteJob] Unexpected Error. %s", name)
        await dq.fail(name, error_message=str(e))
        return

    try:
        # 2. 完了
        await dq.complete(name)
        logger.info("[DeleteJob] Complete Delete ToolData. %s", name)
    except Exception as e:
        logger.exception("[DeleteJob] Failed Delete ToolData. %s", name)
        await dq.fail(name, error_message=str(e))
