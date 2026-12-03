from datetime import datetime, timedelta
from logging import getLogger
from typing import Any, Optional, TypedDict

from sqlalchemy import Connection, insert, select

from mbmmi.db.query import FilterItem, SearchModel
from mbmmi.delete_queue.delete_file_manager import (
    move_result_trash,
    move_tooldata_trash,
    restore_result_trash,
    restore_tooldata_trash,
)
from mbmmi.env import Settings
from mbmmi.result.table import Result
from mbmmi.tool_data.table import TOOLData
from mbmmi.util.queue_manager import (
    DeleteJobOutcome,
    Job,
    JobStatus,
    QueueManager,
    RetryJobOutcome,
)

logger = getLogger(__name__)


class TrashOperationError(Exception):
    """Base exception for trash operation failures."""


class TrashRestoreError(TrashOperationError):
    def __init__(self, path: str):
        super().__init__(f"Restore from trash failed for {path}")


class TrashRollbackError(TrashOperationError):
    def __init__(self, path: str):
        super().__init__(f"Rollback restore from trash failed for {path}")


class TrashMoveError(TrashOperationError):
    def __init__(self, path: str):
        super().__init__(f"Move to trash failed for {path}")


class TrashMoveRollbackError(TrashOperationError):
    def __init__(self, path: str):
        super().__init__(f"Rollback move to trash failed for {path}")


DeleteProgressRecord = TypedDict(
    "DeleteProgressRecord",
    {
        # Result の全フィールド+ジョブ情報
        **{
            str(c.name): (
                c.type.python_type | None
                if c is Result.process_time.property.columns[0]
                else c.type.python_type
            )
            for c in Result.__mapper__.c
        },
        "idx": int,
        "deleteStatus": str,
        "deleteError": Optional[str],
    },
)

# スコア係数: 10^12 (1兆)
# executionDateの最大値 (2100年頃のEPOCH秒) は約4*10^9のため、
# Tool (0 ~ 4*10^9) → Result (10^12 ~ 10^12+4*10^9) の順序が保証される。
_SCORE_MULTIPLIER = 10**12


def delete_queue_score_calculator(
    name: str, snapshot: dict | None, registered_at: int
) -> int:
    """削除キュー用のスコア計算関数。

    Tool→Result の順で、同グループ内は executionDate 昇順になるよう合成スコアを計算。
    合成スコア = group_weight * SCORE_MULTIPLIER + execution_date
      - Tool (snapshot["name"]なし): group_weight=0
      - Result (snapshot["name"]あり): group_weight=1
      - execution_date: snapshot["executionDate"] または registered_at

    Args:
        name (str): ジョブ名(未使用)。
        snapshot (dict | None): リソーススナップショット。
        registered_at (int): 登録時刻(フォールバック用)。

    Returns:
        int: 合成スコア。
    """
    # Tool/Resultの判定(nameフィールドの有無)
    is_result = bool(snapshot and snapshot.get("name"))
    group_weight = 1 if is_result else 0

    # 実行日時の取得(なければregistered_atをフォールバック)
    execution_date = registered_at
    if snapshot and "executionDate" in snapshot:
        execution_date = snapshot["executionDate"]

    return int(group_weight * _SCORE_MULTIPLIER + execution_date)


def _match_filter_item(data: dict, item: FilterItem) -> bool:
    """単一のフィルタ条件が data にマッチするか判定

    Args:
        data (dict): フィルタ対象のデータ
        item (FilterItem): フィルタ条件

    Returns:
        bool: マッチする場合 True
    """
    field_value = data.get(item.field)
    operator = item.operator
    filter_value = item.value

    # 演算子による判定
    match operator:
        case "=" | "equals":
            return field_value == filter_value
        case "!=":
            return field_value != filter_value
        case "<":
            if field_value is None:
                return False
            return field_value < filter_value
        case "<=":
            if field_value is None:
                return False
            return field_value <= filter_value
        case ">":
            if field_value is None:
                return False
            return field_value > filter_value
        case ">=":
            if field_value is None:
                return False
            return field_value >= filter_value
        case "is":
            # 日付フィールドの場合は分単位の範囲でマッチ
            if "date" in item.field.lower() and isinstance(filter_value, (int, float)):
                if field_value is None:
                    return False
                minute_start = datetime.fromtimestamp(filter_value)
                next_minute = minute_start + timedelta(minutes=1)
                return minute_start.timestamp() <= field_value < next_minute.timestamp()
            if filter_value is None:
                return field_value is None
            return field_value == filter_value
        case "not":
            # 日付フィールドの場合は分単位範囲以外
            if "date" in item.field.lower() and isinstance(filter_value, (int, float)):
                if field_value is None:
                    return True
                minute_start = datetime.fromtimestamp(filter_value)
                next_minute = minute_start + timedelta(minutes=1)
                return (
                    field_value < minute_start.timestamp()
                    or next_minute.timestamp() <= field_value
                )
            if filter_value is None:
                return field_value is not None
            return field_value != filter_value
        case "isEmpty":
            return field_value is None or field_value == ""
        case "isNotEmpty":
            return field_value is not None and field_value != ""
        case "isAnyOf":
            if not isinstance(filter_value, list):
                return False
            return field_value in filter_value
        case "isNotAnyOf":
            if not isinstance(filter_value, list):
                return True
            return field_value not in filter_value
        case "contains":
            if field_value is None or filter_value is None:
                return False
            return str(filter_value) in str(field_value)
        case "startsWith":
            if field_value is None or filter_value is None:
                return False
            return str(field_value).startswith(str(filter_value))
        case "endsWith":
            if field_value is None or filter_value is None:
                return False
            return str(field_value).endswith(str(filter_value))
        case "after":
            # 次の分以降
            if field_value is None or not isinstance(filter_value, (int, float)):
                return False
            minute_start = datetime.fromtimestamp(filter_value)
            next_minute = minute_start + timedelta(minutes=1)
            return field_value >= next_minute.timestamp()
        case "onOrAfter":
            if field_value is None:
                return False
            return field_value >= filter_value
        case "before":
            if field_value is None:
                return False
            return field_value < filter_value
        case "onOrBefore":
            # 分単位の上限(次の分の00秒未満)
            if field_value is None or not isinstance(filter_value, (int, float)):
                return False
            minute_start = datetime.fromtimestamp(filter_value)
            next_minute = minute_start + timedelta(minutes=1)
            return field_value < next_minute.timestamp()
        case _:
            return True


def _apply_filter(data: dict, model: SearchModel) -> bool:
    """フィルタモデルに基づいて data がマッチするか判定

    Args:
        data (dict): フィルタ対象のデータ
        model (SearchModel): 検索条件

    Returns:
        bool: マッチする場合 True
    """
    if not model.filter or not model.filter.items:
        return True

    results = [_match_filter_item(data, item) for item in model.filter.items]

    # logic_operator に基づいて判定
    if model.filter.logic_operator == "or":
        return any(results)
    else:  # "and" または None
        return all(results)


async def _restore_from_trash(
    settings: Settings,
    results: list[str],
    tooldatas: list[str],
) -> None:
    """ゴミ箱から元のデータディレクトリにファイルを戻す。

    処理中に例外が発生した場合、すでに移動したファイルを元に戻す(ロールバック)

    Args:
        settings (Settings): 設定(パス生成に利用)
        results (list[str]): 復元する Result 名のリスト
        tooldatas (list[str]): 復元する ToolData 名のリスト

    Raises:
        Exception: ファイル復元に失敗した場合(ロールバック後に raise)
    """
    processed_result_names: list[str] = []
    processed_tooldata_names: list[str] = []

    try:
        for td_name in tooldatas:
            trash_path = settings.tool_data_trash_path(td_name).__fspath__()
            process = await restore_tooldata_trash(settings, trash_path)
            if process.returncode != 0:
                logger.error(
                    "Restore from trash failed for %s: %s",
                    trash_path,
                    process.stderr,
                )
                raise TrashRestoreError(trash_path)  # noqa TRY301

            processed_tooldata_names.append(td_name)

        for result_name in results:
            trash_path = settings.result_trash_path(result_name).__fspath__()
            process = await restore_result_trash(settings, trash_path)
            if process.returncode != 0:
                logger.error(
                    "Restore from trash failed for %s: %s",
                    trash_path,
                    process.stderr,
                )
                raise TrashRestoreError(trash_path)  # noqa: TRY301

            processed_result_names.append(result_name)

    except Exception:
        # ロールバック: すでに移動したファイルをゴミ箱に戻す
        logger.warning(
            f"File restore failed. "
            f"Rolling back {len(processed_tooldata_names)} tooldatas"
            f" and {len(processed_result_names)} results"
        )

        try:
            # 逆方向(ゴミ箱へ)に移動してロールバック
            for result_name in reversed(processed_result_names):
                original_path = settings.result_path(result_name).__fspath__()
                # ロールバック用なので排他ロックは取得しない
                process = await move_result_trash(settings, original_path)
                if process.returncode != 0:
                    logger.error(  # noqa
                        "Rollback Restore from trash failed for %s: %s",
                        original_path,
                        process.stderr,
                    )
                    raise TrashRollbackError(original_path)  # noqa: TRY301

            for td_name in reversed(processed_tooldata_names):
                original_path = settings.tool_data_path(td_name).__fspath__()
                # ロールバック用なので排他ロックは取得しない
                process = await move_tooldata_trash(settings, original_path)
                if process.returncode != 0:
                    logger.error(  # noqa
                        "Rollback Restore from trash failed for %s: %s",
                        original_path,
                        process.stderr,
                    )
                    raise TrashRollbackError(original_path)  # noqa: TRY301

        except Exception:
            logger.exception("Rollback failed after restore error. ")

        # 元の例外を再度 raise
        raise

    return None


async def _move_to_trash_for_rollback(
    settings: Settings,
    results: list[str],
    tooldatas: list[str],
) -> None:
    """データディレクトリからゴミ箱にファイルを移動
    - リストア失敗時のロールバック用
    - 処理中に例外が発生した場合、すでに移動したファイルを元に戻す(ロールバック)

    Args:
        settings (Settings): 設定(パス生成に利用)
        results (list[str]): 移動する Result 名のリスト
        tooldatas (list[str]): 移動する ToolData 名のリスト

    Raises:
        Exception: ファイル移動に失敗した場合(ロールバック後に raise)
    """
    processed_results: list[str] = []
    processed_tooldatas: list[str] = []

    try:
        # ToolData を処理
        for td_name in tooldatas:
            original_path = settings.tool_data_path(td_name).__fspath__()
            # ロールバック用なので排他ロックは取得しない
            process = await move_tooldata_trash(settings, original_path)
            if process.returncode != 0:
                logger.error(
                    "Move to trash failed for %s: %s",
                    original_path,
                    process.stderr,
                )
                raise TrashMoveError(original_path)  # noqa: TRY301
            processed_tooldatas.append(td_name)

        # Result を処理
        for result_name in results:
            original_path = settings.result_path(result_name).__fspath__()
            # ロールバック用なので排他ロックは取得しない
            process = await move_result_trash(settings, original_path)
            if process.returncode != 0:
                logger.error(
                    "Move to trash failed for %s: %s",
                    original_path,
                    process.stderr,
                )
                raise TrashMoveError(original_path)  # noqa: TRY301
            processed_results.append(result_name)

    except Exception:
        # ロールバック: すでに移動したファイルを元に戻す
        logger.warning(
            f"File move failed. "
            f"Rolling back {len(processed_tooldatas)} tooldatas"
            f" and {len(processed_results)} results"
        )

        try:
            # 逆方向(ゴミ箱から元の場所へ)に移動してロールバック
            for result_name in reversed(processed_results):
                trash_path = settings.result_trash_path(result_name).__fspath__()
                process = await restore_result_trash(settings, trash_path)
                if process.returncode != 0:
                    logger.error(  # noqa
                        "Rollback restore from trash failed for %s: %s",
                        trash_path,
                        process.stderr,
                    )
                    raise TrashRollbackError(trash_path)  # noqa: TRY301

            for td_name in reversed(processed_tooldatas):
                trash_path = settings.tool_data_trash_path(td_name).__fspath__()
                process = await restore_tooldata_trash(settings, trash_path)
                if process.returncode != 0:
                    logger.error(  # noqa
                        "Rollback restore from trash failed for %s: %s",
                        trash_path,
                        process.stderr,
                    )
                    raise TrashRollbackError(trash_path)  # noqa: TRY301
        except Exception:
            logger.exception("Rollback failed after move error. ")

        # 元の例外を再度 raise
        raise

    return None


def _insert_from_snapshot(
    conn: Connection,
    results: list[dict],
    tooldatas: list[dict],
) -> tuple[list[dict], list[dict]]:
    """snapshotを元にResultテーブル、ToolDataテーブルにレコードを追加する。

    Args:
        conn (Connection): データベース接続
        results (list[dict]): 挿入する Result のスナップショット辞書リスト
        tooldatas (list[dict]): 挿入する ToolData のスナップショット辞書リスト

    Returns:
        tuple[list[dict], list[dict]]: (挿入した Result リスト, ToolData リスト)

    Raises:
        Exception: DB挿入またはコミットに失敗した場合
    """
    inserted_results: list[dict] = []
    inserted_tooldatas: list[dict] = []

    try:
        for td in tooldatas:
            # toolDataキーをnameに戻す(snapshotではtoolDataになっている)
            td_data = {("name" if k == "toolData" else k): v for k, v in td.items()}
            conn.execute(insert(TOOLData).values(**td_data))
            inserted_tooldatas.append(td)
            logger.info("Inserted ToolData to DB: %s", td_data.get("name"))

        for r in results:
            conn.execute(insert(Result).values(**r))
            inserted_results.append(r)
            logger.info("Inserted Result to DB: %s", r.get("name"))

        conn.commit()
    except Exception:
        logger.exception("Failed to insert records to DB")
        conn.rollback()
        raise

    return inserted_results, inserted_tooldatas


class DeleteQueueService:
    """削除キュー管理用のヘルパークラス.
    - キュー自体の管理は mbmmi/util/queue_managerを利用
    """

    def __init__(
        self,
        qm: Optional[QueueManager] = None,
        *,
        key_prefix: str = "del-result",
        **qm_kwargs: Any,
    ):
        if qm is None:
            valkey_config = Settings.load_valkey_config()
            qm_kwargs.setdefault("host", valkey_config["host"])
            qm_kwargs.setdefault("port", valkey_config["port"])
            qm_kwargs.setdefault("score_calculator", delete_queue_score_calculator)
        self._qm = qm or QueueManager(key_prefix=key_prefix, **qm_kwargs)

    async def add(self, results: list[dict], tool_datas: list[dict]) -> list[str]:
        """削除キューを追加
        - ResultsにToolDataの最後のResultが含まれていた場合はtool_datasに含めること
        - 本関数内ではそちらの検証は行わないので呼び出し側で対応すること

        Args:
            results (list[dict]): 削除Result一覧
            tool_datas (list[dict]): 削除ToolData一覧

        Returns:
            list[str]: 追加に失敗したResult/ToolData名リスト.成功時は空リスト
        """
        fail_names: list[str] = []

        # ToolData追加
        if tool_datas is not None:
            # executionDateで昇順ソート
            sorted_tool_datas = sorted(
                tool_datas, key=lambda td: td.get("executionDate", 0)
            )
            for tool_data in sorted_tool_datas:
                # Resultと合わせるため name を toolData にリネームして格納
                td_snapshot = {
                    "toolData" if k == "name" else k: v for k, v in tool_data.items()
                }
                td_name = tool_data["name"]
                ok = await self._qm.add_job(td_name, snapshot=td_snapshot)
                if not ok:
                    fail_names.append(td_name)

        # Result追加
        if len(fail_names) == 0:
            # executionDateで昇順ソート
            sorted_results = sorted(results, key=lambda r: r.get("executionDate", 0))
            for result in sorted_results:
                ok = await self._qm.add_job(result["name"], snapshot=result)
                if not ok:
                    fail_names.append(result["name"])

        return fail_names

    async def search(self, model: SearchModel) -> list[DeleteProgressRecord]:
        """削除キュー一覧検索

        Args:
            model (SearchModel): 検索条件(filter,start,limit)
                - filter: データフィールドに対するフィルタ条件
                - start: ページネーション用オフセット(フィルタ後の結果に対して適用)
                - limit: 取得件数上限

        Returns:
            list[DeleteProgressRecord]: 削除キュー一覧
                - idx: 削除キュー処理順を表す連番(1始まり)

        """
        # 削除キュー一覧取得(登録順=list_jobsソート順、idx付き)
        jobs = await self._qm.list_jobs()
        if not jobs:
            return []

        results: list[DeleteProgressRecord] = []
        skipped = 0  # startまでにスキップしたアイテム数

        for job in jobs:
            snap = await self._qm.get_resource_snapshot(job.name)
            if snap is None:
                base = {}
            else:
                base = snap

            # ジョブ情報を追加
            job_info = {
                "idx": job.idx,  # 処理順の連番
                "deleteStatus": job.status.value,
                "deleteError": job.error_message,
            }
            # 型的には DeleteProgressInfo 相当の dict を生成
            record = {**base, **job_info}

            # フィルタ処理
            if not _apply_filter(record, model):
                continue

            # startまでのレコードをスキップ
            if skipped < model.start:
                skipped += 1
                continue

            results.append(record)

            # Limit チェック
            if len(results) >= model.limit:
                break

        return results

    async def is_result(self, name: str) -> bool:
        """対象がResultか否かを返す
        - スナップショットに name が含まれていればResult(なければToolData)

        Args:
            name (str): 削除キュー名

        Returns:
            bool: Resultか否か
        """
        snapshot = await self._qm.get_resource_snapshot(name)
        if snapshot and snapshot.get("name"):
            return True
        return False

    async def get_job(self, name: str) -> Job | None:
        """削除キューのジョブを取得

        Args:
            name (str): 削除キュー名

        Returns:
            Job | None: ジョブ情報。存在しない場合はNone
        """
        return await self._qm.get_job(name)

    async def delete_result(
        self,
        result_name: str,
        conn: Connection,
        settings: Settings,
    ) -> tuple[DeleteJobOutcome, str]:
        """削除キューからResultを削除
        - 削除キューの関連ToolDataを合わせて削除
        - 削除キューに関連ToolDataがない場合は forceがTrueでなければ削除不可

        Args:
            result_name (str): Result名
            conn (Connection): データベース接続
            settings (Settings): 設定

        Returns:
            tuple[DeleteJobOutcome, str]: (削除結果, 関連ToolData名)
        """
        # 1. まずキューから削除(処理をロック)
        removed_from_queue = await self._qm.remove_from_queue(result_name)

        # 2. ジョブ詳細を取得
        result_job = await self._qm.get_job(result_name)
        result = await self._qm.get_resource_snapshot(result_name)

        # 3. ジョブが処理中/失敗中の場合は不整合のため削除不可
        if result_job and result_job.status != JobStatus.QUEUED:
            await self._qm.requeue_job(result_name, result)
            return DeleteJobOutcome.INVALID_STATE, ""

        # 4. ジョブが存在しない、またはキューにない場合はDBを確認
        if not result_job or not result or not removed_from_queue:
            # DBを確認して削除済みか処理済みか判定
            result_db = conn.execute(
                select(Result).where(Result.name == result_name)
            ).scalar_one_or_none()

            if result_db:
                # DBにデータがある = 削除済み(削除APIが既に呼ばれて完了している)
                return DeleteJobOutcome.DELETED, ""
            else:
                # DBにデータがない = 処理済み(処理が完了してジョブもDBも削除済)
                return DeleteJobOutcome.NOT_FOUND, ""

        # 5. ジョブが存在する場合は削除処理を実行
        tool_data_name = result.get("toolData")
        if not tool_data_name:
            # ToolData情報がない場合は再挿入してエラー
            await self._qm.requeue_job(result_name, result)
            return DeleteJobOutcome.INCONSISTENT, ""

        tool_data_job = await self._qm.get_job(tool_data_name)
        tool_data_snapshot = await self._qm.get_resource_snapshot(tool_data_name)
        tool_data_db = conn.execute(
            select(TOOLData).where(TOOLData.name == tool_data_name)
        ).scalar_one_or_none()

        # 関連ToolDataがキューに存在しない場合
        if not tool_data_job or not tool_data_snapshot:
            # ToolDataがDBにも存在しない場合は不整合のため削除不可
            if tool_data_db is None:
                await self._qm.requeue_job(result_name, result)
                return DeleteJobOutcome.INCONSISTENT, tool_data_name
            else:
                # ToolDataがDBに存在する場合はResultのみ削除
                return await self._delete_result_without_tooldata(
                    result_name, result, tool_data_name, conn, settings
                )

        # 関連ToolDataキューが処理中/処理失敗の場合は不整合になるため削除不可
        if tool_data_job.status != JobStatus.QUEUED:
            await self._qm.requeue_job(result_name, result)
            return DeleteJobOutcome.INCONSISTENT, tool_data_name

        # 関連ToolDataがキューにある場合はResultと合わせて削除
        return await self._delete_result_with_tooldata(
            result_name, result, tool_data_name, tool_data_snapshot, conn, settings
        )

    async def _delete_result_without_tooldata(
        self,
        result_name: str,
        result: dict,
        tool_data_name: str,
        conn: Connection,
        settings: Settings,
    ) -> tuple[DeleteJobOutcome, str]:
        """関連ToolDataがキューに無い場合のResult削除処理

        Args:
            result_name (str): Result名
            result (dict): Resultスナップショット
            tool_data_name (str): 関連ToolData名
            conn (Connection): データベース接続
            settings (Settings): 設定

        Returns:
            tuple[DeleteJobOutcome, str]: (削除結果, 関連ToolData名)
        """
        # ディレクトリをゴミ箱から復元
        try:
            await _restore_from_trash(settings, [result_name], [])
        except Exception:
            logger.exception(f"Failed to restore Result '{result_name}' from trash")
            await self._qm.requeue_job(result_name, result)
            return DeleteJobOutcome.FILE_FAILED, tool_data_name

        # DBにデータを復元
        try:
            _insert_from_snapshot(conn, [result], [])
        except Exception:
            # DB復元失敗時はゴミ箱に戻す
            try:
                await _move_to_trash_for_rollback(settings, [result_name], [])
            except Exception:
                logger.exception(f"Failed to move Result '{result_name}' to trash")
            await self._qm.requeue_job(result_name, result)
            return DeleteJobOutcome.DB_FAILED, tool_data_name

        # Result のみ削除キューから削除
        outcome = await self._qm.delete_job(result_name)

        return outcome, tool_data_name

    async def _delete_result_with_tooldata(
        self,
        result_name: str,
        result: dict,
        tool_data_name: str,
        tool_data: dict,
        conn: Connection,
        settings: Settings,
    ) -> tuple[DeleteJobOutcome, str]:
        """ResultとToolDataを削除キューとDBから削除する共通処理

        ゴミ箱からの復元、削除キューからの削除、DB復元を行う。
        失敗時はロールバックとしてゴミ箱に戻す。

        Args:
            result_name (str): Result名
            result (dict): Resultスナップショット
            tool_data_name (str): 関連ToolData名
            tool_data (dict): ToolDataスナップショット
            conn (Connection): データベース接続
            settings (Settings): 設定

        Returns:
            tuple[DeleteJobOutcome, str]: (削除結果, 関連ToolData名)
        """
        # ディレクトリをゴミ箱から復元
        try:
            await _restore_from_trash(settings, [result_name], [tool_data_name])
        except Exception:
            logger.exception(
                f"Failed to restore Result '{result_name}' "
                f"and ToolData '{tool_data_name}' from trash"
            )
            await self._qm.requeue_job(result_name, result)
            await self._qm.requeue_job(tool_data_name, tool_data)
            return DeleteJobOutcome.FILE_FAILED, tool_data_name

        # DBにデータを復元
        try:
            _insert_from_snapshot(conn, [result], [tool_data])
        except Exception:
            # DB復元失敗時はゴミ箱に戻す
            try:
                await _move_to_trash_for_rollback(
                    settings, [result_name], [tool_data_name]
                )
            except Exception:
                logger.exception(
                    f"Failed to move Result '{result_name}' "
                    f"and ToolData '{tool_data_name}' to trash"
                )
            await self._qm.requeue_job(result_name, result)
            await self._qm.requeue_job(tool_data_name, tool_data)
            return DeleteJobOutcome.DB_FAILED, tool_data_name

        # ToolDataとResultを両方アトミックに削除キューから削除
        outcome, failed = await self._qm.delete_jobs_atomic(
            [tool_data_name, result_name]
        )

        return outcome, tool_data_name

    async def delete_tooldata(
        self,
        tool_data_name: str,
        conn: Connection,
        settings: Settings,
    ) -> DeleteJobOutcome:
        """削除キューからToolDataを削除
        - 削除キューの関連Resultsから最後のResultも合わせて削除
        - 削除キューに関連Resultがない場合は削除不可

        Args:
            tool_data_name (str): ToolData名
            conn (Connection): データベース接続
            settings (Settings): 設定

        Returns:
            DeleteJobOutcome: 削除結果
        """
        # 1. まずキューから削除(処理をロック)
        removed_from_queue = await self._qm.remove_from_queue(tool_data_name)

        # 2. ジョブ詳細を取得
        tool_data_job = await self._qm.get_job(tool_data_name)
        tool_data = await self._qm.get_resource_snapshot(tool_data_name)

        # 3. ジョブが存在しない、またはキューにない場合はDBを確認
        if not tool_data_job or not tool_data or not removed_from_queue:
            # DBを確認して削除済みか処理済みか判定
            tool_data_db = conn.execute(
                select(TOOLData).where(TOOLData.name == tool_data_name)
            ).scalar_one_or_none()

            if tool_data_db:
                # DBにデータがある = 削除済み(削除APIが既に呼ばれて完了している)
                return DeleteJobOutcome.DELETED
            else:
                # DBにデータがない = 処理済み(処理が完了してジョブもDBも削除済み)
                return DeleteJobOutcome.NOT_FOUND

        # 4. ジョブが存在する場合は削除処理を実行
        if tool_data_job.status != JobStatus.QUEUED:
            await self._qm.requeue_job(tool_data_name, tool_data)
            return DeleteJobOutcome.INVALID_STATE

        # 関連Result名取得
        latest_result_name = await self._get_last_result_by_tool_data(tool_data_name)
        if not latest_result_name:
            await self._qm.requeue_job(tool_data_name, tool_data)
            return DeleteJobOutcome.INCONSISTENT

        result = await self._qm.get_resource_snapshot(latest_result_name)
        if not result:
            await self._qm.requeue_job(tool_data_name, tool_data)
            return DeleteJobOutcome.INCONSISTENT

        # ResultもキューFrom削除(ToolDataと同時に処理)
        removed_result_from_queue = await self._qm.remove_from_queue(latest_result_name)
        if not removed_result_from_queue:
            # Resultが既に処理済みの場合はToolDataを再挿入
            await self._qm.requeue_job(tool_data_name, tool_data)
            return DeleteJobOutcome.INCONSISTENT

        # ResultとToolDataを両方削除
        outcome, _ = await self._delete_result_with_tooldata(
            latest_result_name, result, tool_data_name, tool_data, conn, settings
        )
        return outcome

    async def _get_last_result_by_tool_data(self, tool_data_name: str) -> Optional[str]:
        """ToolDataに紐づくResultが削除キューに含まれている最後(スコア最大)のResultを取得

        Args:
            tool_data_name (str): ToolData名

        Returns:
            str|None: Result名.
        """
        latest_result_name = None
        # QueueManagerのlist_jobsを使って全ジョブを取得(スコア昇順)
        all_jobs = await self._qm.list_jobs(status=[JobStatus.QUEUED])

        for job in all_jobs:
            # ToolDataに紐づくResult(QUEUED状態)を取得
            if (
                job.resource_snapshot
                and job.resource_snapshot.get("toolData") == tool_data_name
                and job.resource_snapshot.get("name")
            ):
                # list_jobsがスコア昇順のため、最後にマッチしたものがスコア最大
                latest_result_name = job.name

        return latest_result_name

    async def get_result_names(self, tool_data: Optional[str] = None) -> set[str]:
        """ToolDataに紐づくResultNameのSetを取得

        Args:
            tool_data (str|None): ToolData名

        Returns:
            set[str]: Result名
        """
        all_jobs = await self._qm.list_jobs(status=JobStatus.QUEUED)
        result_names = {
            job.resource_snapshot.get("name")
            for job in all_jobs
            if job.resource_snapshot
            and job.resource_snapshot.get("name")
            and (
                (not tool_data)
                or (tool_data and job.resource_snapshot.get("toolData") == tool_data)
            )
        }

        return result_names

    async def complete(self, name: str) -> bool:
        """完了として削除キュー(詳細)から削除

        Args:
            name (str): ResultNameまたはToolData名

        Returns:
            bool: 削除成否
        """
        return await self._qm.complete_job(name)

    async def fail(self, name: str, error_message: str) -> bool:
        """失敗ステータスに更新

        Args:
            name (str): 失敗したResultNameまたはToolData名
            error_message (str): 生のエラーメッセージ文字列。

        Returns:
            bool: 更新成否
        """
        return await self._qm.fail_job(name, error_message)

    async def retry(self, name: str) -> RetryJobOutcome:
        """失敗した削除処理を再度キューに追加

        Args:
            name (str): 失敗したResultNameまたはToolData名

        Returns:
            RetryJobOutcome: リトライ結果
        """
        return await self._qm.retry_job(name)

    async def get_running_jobs(self) -> list[Job]:
        """処理中の削除ジョブリスト取得
        - 通常はWEBサーバにつき最大1つ

        Returns:
            list[Job]: 処理中の削除ジョブリスト取得
        """
        return await self._qm.list_jobs(JobStatus.RUNNING)

    async def start(self, should_stop: callable) -> Optional[Job]:
        """キューから次の待機ジョブ名を取り出し RUNNING に更新して返す。

        1 秒単位でブロッキング pop (BRPOP) を行い、
        `should_stop()` が True を返したら終了する。

            Args:
                should_stop (callable): True を返した時点で監視を中断する関数。

            Returns:
                Job | None: 開始ジョブ。該当がない場合、停止条件で終了した場合 None。
        """
        return await self._qm.get_and_start_job(should_stop)
