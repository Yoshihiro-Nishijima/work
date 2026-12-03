import json
import time
from enum import Enum
from logging import getLogger
from typing import Optional

import anyio
from coredis import Redis
from pydantic import BaseModel, Field

logger = getLogger(__name__)


class JobStatus(str, Enum):
    # UI表示用に先頭は大文字
    QUEUED = "Queued"
    RUNNING = "Running"
    FAILED = "Failed"


class DeleteJobOutcome(str, Enum):
    """delete_job 結果の詳細分類。"""

    DELETED = "deleted"
    NOT_FOUND = "not_found"
    # RUNNING もしくは FAILED など削除不可状態
    INVALID_STATE = "invalid_state"
    # 削除処理時のデータ不整合(例: 親子関係の不一致)
    INCONSISTENT = "inconsistent"
    # DB操作に失敗
    DB_FAILED = "db_failed"
    # FILE操作に失敗
    FILE_FAILED = "file_failed"


class RetryJobOutcome(str, Enum):
    """retry_job 結果の詳細分類。"""

    QUEUED = "Queued"
    NOT_FOUND = "not_found"
    # RUNNING もしくは QUEUED などリトライ不可状態
    INVALID_STATE = "invalid_state"


class Job(BaseModel):
    name: str = Field(min_length=1, pattern="^[-_a-zA-Z0-9]+$")
    status: JobStatus
    registered_at: int
    progress: int = 0
    # xxx_atは日時ではなくEPOCH秒で指定
    started_at: Optional[int] = None
    failed_at: Optional[int] = None
    error_message: Optional[str] = None
    # 削除対象リソースのスナップショット (表示用) を保持 (JSON 文字列化)
    resource_snapshot: Optional[dict] = None
    # 削除キュー処理順の連番 (list_jobsで自動設定)
    idx: Optional[int] = None
    # ZSET用の優先度スコア (デバッグ用)
    priority_score: Optional[float] = None

    def to_dict(self) -> dict:
        """Job オブジェクトを Redis 保存用 dict に変換する。

        Returns:
            dict: None 値を除いたフィールド。`status` は文字列化し、
                  `resource_snapshot` は JSON 文字列へシリアライズ。
        """
        d = self.model_dump(exclude_none=True)
        d["status"] = self.status.value
        if "resource_snapshot" in d:
            d["resource_snapshot"] = json.dumps(d["resource_snapshot"])
        return d

    @staticmethod
    def from_dict(data: str | dict) -> "Job":
        """dict または JSON 文字列から Job オブジェクトを生成する。

        Args:
            data (str | dict): ジョブ情報。 `resource_snapshot` が
                JSON 文字列の場合は復元する。

        Returns:
            Job: 復元された Job。
        """
        if isinstance(data, str):
            data_dict = json.loads(data)
        else:
            data_dict = data
        return Job(
            name=data_dict["name"],
            status=JobStatus(data_dict["status"]),
            progress=data_dict.get("progress", 0),
            registered_at=data_dict["registered_at"],
            started_at=data_dict.get("started_at"),
            failed_at=data_dict.get("failed_at"),
            error_message=data_dict.get("error_message"),
            resource_snapshot=(
                json.loads(data_dict["resource_snapshot"])
                if data_dict.get("resource_snapshot")
                else None
            ),
        )


class QueueManager:
    """
    各種ジョブキューをValkeyで管理するクラス。
    ジョブ追加・取得/開始・完了・失敗・一覧取得・失敗ジョブの自動削除に対応。
    キューはZSETで管理され、スコアで優先度付けされる。
    スコア計算ロジックは初期化時に外部から指定可能(デフォルトはregistered_atを使用)。
    """

    def __init__(
        self,
        key_prefix: str,
        host: str = "localhost",
        port: int = 6379,
        score_calculator: Optional[callable] = None,
    ):
        """QueueManager を初期化する。

        Args:
            key_prefix (str): キューのキー接頭辞。
                末尾に記号 ("-", ":" 等) を付けないこと。
            host (str): Valkey ホスト名。
            port (int): Valkey ポート番号。
            score_calculator (callable | None): スコア計算関数。
                引数: (name: str, snapshot: dict | None, registered_at: int)
                戻り値: int
                None の場合はデフォルト実装(registered_atを使用)を使用。
        """
        self.redis = Redis(host=host, port=port, decode_responses=True)
        # ログ用に保存
        self.host = host
        self.port = port
        self.score_calculator = score_calculator or self._default_score_calculator
        # 末尾の記号を除去
        while key_prefix and key_prefix[-1] in "-:_@#$":
            key_prefix = key_prefix[:-1]
        self.key_prefix = key_prefix
        self.queue_key = f"{self.key_prefix}-queue"

    async def isAvailable(self, timeout: float = 1.0) -> bool:
        """Redis/Valkey の利用可否を確認します。

        `ping()` を anyio のタイムアウトで待ち、応答(pong)が返れば
        True を返します。タイムアウトや接続エラーなどの例外が発生した
        場合は False を返して利用不可と見なします。

        Args:
            timeout (float): ping 応答を待つ秒数(デフォルト 1.0 秒)。

        Returns:
            bool: 指定時間内に Redis が応答した場合は True。
        """
        try:
            with anyio.fail_after(timeout):
                pong = await self.redis.ping()
            return bool(pong)
        except TimeoutError:
            logger.warning(
                "Redis ping timed out after %.2fs (host=%s port=%s)",
                timeout,
                getattr(self, "host", "<unknown>"),
                getattr(self, "port", "<unknown>"),
            )
            return False
        except Exception as e:
            logger.error(
                "Redis availability check failed (host=%s port=%s): %s",
                getattr(self, "host", "<unknown>"),
                getattr(self, "port", "<unknown>"),
                str(e),
            )
            return False

    def _to_key(self, name: str) -> str:
        """ジョブ個別ハッシュ用の Redis キー名を生成する。

        Args:
            name (str): ジョブ名 (プライマリキー)。

        Returns:
            str: 個別ジョブの Redis キー。
        """
        return f"{self.key_prefix}:{name}"

    def _default_score_calculator(
        self, name: str, snapshot: dict | None, registered_at: int
    ) -> int:
        """デフォルトのスコア計算関数。

        登録時刻(registered_at)をそのままスコアとして使用する。
        FIFO順(登録順)でジョブが処理される。

        Args:
            name (str): ジョブ名。
            snapshot (dict | None): リソーススナップショット(未使用)。
            registered_at (int): 登録時刻。

        Returns:
            int: スコア。
        """
        return registered_at

    async def get_job(self, name: str) -> Job | None:
        """Redis に保存されたジョブを取得する。

        Args:
            name (str): ジョブ名

        Returns:
            Job | None: 復元成功した Job。存在しない / 破損時は None。
        """
        job_data = await self.redis.hgetall(self._to_key(name))
        if not job_data:
            return None
        try:
            return Job.from_dict(job_data)
        except Exception:
            return None

    async def add_job(self, name: str, snapshot: dict | None = None) -> bool:
        """ジョブをキューへ追加し QUEUED 状態で登録する。

        Args:
            name (str): ジョブ名。
            snapshot (dict | None): 関連リソース表示用スナップショット。

        Returns:
            bool: 新規追加時 True。既存ジョブ名が存在する場合 False。

        Raises:
            ValidationError: name がバリデーション (正規表現/長さ) に失敗した場合。
        """
        # 既存確認 (既にジョブ詳細ハッシュが存在するなら二重追加しない)
        exists = await self.redis.exists([self._to_key(name)])
        if exists:
            return False
        now = int(time.time())
        job = Job(
            name=name,
            status=JobStatus.QUEUED,
            progress=0,
            registered_at=now,
            resource_snapshot=snapshot,
        )
        # 優先度スコアを計算
        score = self.score_calculator(name, snapshot, now)

        # bzpopminとの競合を防ぐため、先にハッシュを作成してからキューに追加
        # 1. 先にジョブ詳細を作成
        await self.redis.hset(self._to_key(name), job.to_dict())

        # 2. その後でZSETに追加 (この時点でdelete_jobが取得可能になる)
        zadd_result = await self.redis.zadd(self.queue_key, {name: score})
        logger.info(
            "add_job: name=%s, score=%f, zadd_result=%s, queue_key=%s",
            name,
            score,
            zadd_result,
            self.queue_key,
        )
        return True

    async def list_jobs(
        self, status: Optional[JobStatus | list[JobStatus]] = None
    ) -> list[Job]:
        """ジョブ一覧を取得する。

        状態別に異なるソートキーで取得:
        - QUEUED: ZSETからスコア順で取得
        - RUNNING: registered_at昇順
        - FAILED: failed_at昇順
        表示順: RUNNING → QUEUED → FAILED
        各ジョブの idx フィールドには処理順の連番(1始まり)が自動設定される。

        Args:
            status (JobStatus | list[JobStatus] | None): フィルタするステータス。
                単一のJobStatusまたはJobStatusのリストを指定可能。None で全件。

        Returns:
            list[Job]: 条件に合致したジョブのリスト。
                各ジョブの idx と priority_score には処理順とスコアが設定される。
        """
        # statusをリストに正規化
        status_list = (
            None
            if status is None
            else (status if isinstance(status, list) else [status])
        )

        running_jobs = []
        queued_jobs = []
        failed_jobs = []

        # QUEUED: ZSETから取得(スコア順)
        if status_list is None or JobStatus.QUEUED in status_list:
            queued_items = await self.redis.zrange(
                self.queue_key, 0, -1, withscores=True
            )
            for name, score in queued_items:
                job = await self.get_job(name)
                if job and job.status == JobStatus.QUEUED:
                    job.priority_score = score
                    queued_jobs.append(job)

        # RUNNING/FAILED: ハッシュから取得
        if (
            status_list is None
            or JobStatus.RUNNING in status_list
            or JobStatus.FAILED in status_list
        ):
            async for key in self.redis.scan_iter(f"{self.key_prefix}:*"):
                job_data = await self.redis.hgetall(key)
                if not job_data:
                    continue
                try:
                    job = Job.from_dict(job_data)
                except Exception:
                    continue

                if job.status == JobStatus.RUNNING and (
                    status_list is None or JobStatus.RUNNING in status_list
                ):
                    running_jobs.append(job)
                elif job.status == JobStatus.FAILED and (
                    status_list is None or JobStatus.FAILED in status_list
                ):
                    failed_jobs.append(job)

        # 状態別ソート
        # RUNNING は registered_at 昇順
        running_jobs.sort(key=lambda j: j.registered_at)
        # FAILED は failed_at 昇順
        failed_jobs.sort(key=lambda j: j.failed_at or 0)
        # QUEUED は既にスコア順(ZRANGEの順序を維持)

        # 結合: RUNNING → QUEUED → FAILED
        jobs = running_jobs + queued_jobs + failed_jobs

        # idx を設定
        for idx, job in enumerate(jobs, start=1):
            job.idx = idx

        return jobs

    async def get_and_start_job(self, should_stop: callable) -> Optional[Job]:
        """キューから次の待機ジョブを取り出し RUNNING に更新して返す。

        1 秒単位でブロッキング pop (BZPOPMIN) を行い、
        `should_stop()` が True を返したら終了する。
        ZSETからスコア最小のジョブを取得。

            Args:
                should_stop (callable): True を返した時点で監視を中断する関数。

            Returns:
                Job | None: 取得して開始したジョブ。停止条件で終了した場合 None。
        """
        while True:
            if should_stop():
                return None
            # ブロッキングでZSETから最小スコアのジョブ名を取得
            queue_result = await self.redis.bzpopmin([self.queue_key], timeout=1)
            # タイムアウト時は Noneが返る
            if queue_result is None:
                continue

            _, name, _score = queue_result
            # nameに対応するジョブ情報を取得
            job = await self.get_job(name)
            if not job:
                logger.warning("Job data not found for name=%s", name)
                continue

            # キュー内のジョブ情報を開始に更新
            if job.status != JobStatus.QUEUED:
                logger.warning(
                    "Job '%s' status is %s (expected QUEUED). Skipped.",
                    name,
                    job.status,
                )
                continue

            job.status = JobStatus.RUNNING
            job.started_at = int(time.time())
            await self.redis.hset(self._to_key(name), job.to_dict())
            return job

    async def update_progress(self, name: str, progress: int) -> bool:
        """RUNNING 状態のジョブ進捗を更新する。

        0-100 にクランプし、同値かつ前回更新から 3 秒未満の場合は抑制。

        Args:
            name (str): 対象ジョブ名。
            progress (int): 新しい進捗値 (0-100 を想定、内部でクランプ)。

        Returns:
            bool: 更新した場合 True。RUNNING でない/抑制条件で False。
        """
        key = self._to_key(name)
        status = await self.redis.hget(key, "status")
        if status != JobStatus.RUNNING.value:
            return False
        # 現在値取得
        current_progress = await self.redis.hget(key, "progress")
        last_progress_at = await self.redis.hget(key, "last_progress_at")
        now = int(time.time())
        # 値を 0-100 にクランプ
        clamped = max(0, min(100, progress))
        # 同値 & 前回更新から3秒以内なら抑制
        try:
            if (
                current_progress is not None
                and int(current_progress) == clamped
                and last_progress_at is not None
                and now - int(last_progress_at) < 3
            ):
                return False  # 更新無し
        except ValueError:
            # 破損値は無視して更新継続
            pass
        await self.redis.hset(key, {"progress": clamped, "last_progress_at": now})
        return True

    async def get_resource_snapshot(self, name: str) -> dict | None:
        """保存済みリソーススナップショットを取得する。

        Args:
            name (str): 対象ジョブ名。

        Returns:
            dict | None: 復元された dict。未設定または破損時は None。
        """
        job = await self.get_job(name)
        if not job or not job.resource_snapshot:
            return None

        try:
            return job.resource_snapshot
        except Exception:
            return None

    async def complete_job(self, name: str) -> bool:
        """ジョブ完了としてジョブ詳細 (ハッシュ) を削除する。

        Args:
            name (str): 完了対象ジョブ名。

        Returns:
            bool: 削除成功 True。
        """
        # ジョブ詳細を削除
        await self.redis.delete([self._to_key(name)])
        return True

    async def fail_job(self, name: str, error_message: str) -> bool:
        """ジョブ失敗を記録する。

        1 行目 + 256 文字に要約したエラーを保存し、FAILED ステータスと失敗時刻を更新。

        Args:
            name (str): 失敗したジョブ名。
            error_message (str): エラーメッセージ文字列。

        Returns:
            bool: 記録成功 True。
        """
        # 1行目 + 最大256文字に切り詰め
        if error_message:
            summary = error_message.splitlines()[0][:256]
        else:
            summary = ""

        await self.redis.hset(
            self._to_key(name),
            {
                "status": JobStatus.FAILED.value,
                "failed_at": int(time.time()),
                "error_message": summary,
            },
        )
        logger.error("Job failed: %s error=%s", name, summary)
        return True

    async def retry_job(self, name: str) -> RetryJobOutcome:
        """失敗ジョブをキューへ追加し QUEUED 状態に更新する。

        Args:
            name (str): 失敗したジョブ名。

        Returns:
            bool: リトライ成否
        """
        key = self._to_key(name)
        status = await self.redis.hget(key, "status")
        # 対象なし
        if not status:
            return RetryJobOutcome.NOT_FOUND
        # 失敗ジョブ以外はリトライ不可
        if status != JobStatus.FAILED.value:
            return RetryJobOutcome.INVALID_STATE

        # 失敗情報をクリアし、registered_atを現在時刻で更新してQUEUED状態に
        now = int(time.time())
        snapshot = await self.get_resource_snapshot(name)
        score = self.score_calculator(name, snapshot, now)

        # bzpopminとの競合を防ぐため、先にハッシュを更新してからキューに追加
        # 1. 先にハッシュを更新 (status=QUEUED, registered_at更新)
        await self.redis.hset(
            key,
            {
                "status": JobStatus.QUEUED.value,
                "registered_at": now,
            },
        )
        # failed_at と error_message フィールドを削除
        await self.redis.hdel(key, ["failed_at", "error_message"])

        # 2. その後でZSETに追加 (この時点でdelete_jobが取得可能になる)
        await self.redis.zadd(self.queue_key, {name: score})
        return RetryJobOutcome.QUEUED

    async def remove_from_queue(self, name: str) -> bool:
        """ZSETからジョブ名を削除する(ジョブ詳細は保持)。

        処理中のジョブが取得されないようロックする目的で使用。
        ジョブ詳細は削除しないため、後で再挿入やロールバックが可能。

        Args:
            name (str): キューから削除するジョブ名。

        Returns:
            bool: キューから削除された場合 True、キューに存在しなかった場合 False。
        """
        removed = await self.redis.zrem(self.queue_key, [name])
        return removed > 0

    async def requeue_job(self, name: str, snapshot: dict | None = None) -> bool:
        """ジョブをキューに再挿入する。

        失敗時のロールバック等で使用。ジョブ詳細が存在することが前提。
        registered_at は元のままでスコアを再計算してキューに追加。

        Args:
            name (str): 再挿入するジョブ名。
            snapshot (dict | None): リソーススナップショット(スコア計算に使用)。

        Returns:
            bool: 再挿入成功時 True、ジョブが存在しない場合 False。
        """
        job = await self.get_job(name)
        if not job:
            return False

        # スコア計算
        score = self.score_calculator(
            name, snapshot or job.resource_snapshot, job.registered_at
        )

        # ZSETに再追加
        await self.redis.zadd(self.queue_key, {name: score})
        logger.info(
            "requeue_job: name=%s, score=%f, queue_key=%s",
            name,
            score,
            self.queue_key,
        )
        return True

    async def delete_job(self, name: str) -> DeleteJobOutcome:
        """ジョブの削除を試みる。

        状態に応じた分類を返す:
            - QUEUED: 削除実行 -> DELETED
            - RUNNING / FAILED: 削除不可 -> INVALID_STATE
            - その他/存在しない: NOT_FOUND

        Args:
            name (str): 削除対象ジョブ名。

        Returns:
            DeleteJobOutcome: 結果分類。
        """
        key = self._to_key(name)
        status = await self.redis.hget(key, "status")
        if status is None:
            return DeleteJobOutcome.NOT_FOUND
        if status in (JobStatus.RUNNING.value, JobStatus.FAILED.value):
            return DeleteJobOutcome.INVALID_STATE
        if status != JobStatus.QUEUED.value:
            # その他定義外状態
            return DeleteJobOutcome.INVALID_STATE

        # ZSETからジョブ名を削除
        await self.redis.zrem(self.queue_key, [name])
        # ジョブ詳細を削除
        await self.redis.delete([key])
        return DeleteJobOutcome.DELETED

    async def delete_jobs_atomic(
        self, names: list[str]
    ) -> tuple[DeleteJobOutcome, list[str]]:
        """複数ジョブをアトミックに削除する。

        全てのジョブが削除可能な状態(QUEUED)の場合のみ削除を実行する。
        1つでも削除不可な状態があれば全て削除しない。

        Args:
            names (list[str]): 削除対象ジョブ名リスト。

        Returns:
            tuple[DeleteJobOutcome, list[str]]:
                - DeleteJobOutcome: 削除結果
                - list[str]: 削除できなかったジョブ名のリスト(成功時は空)
        """
        if not names:
            return DeleteJobOutcome.NOT_FOUND, []

        # Luaスクリプト: 全ジョブの状態を確認し、全てQUEUEDなら削除
        # 1つでも条件外なら全て削除しない
        lua_script = """
        local queued_status = 'Queued'
        local running_status = 'Running'
        local failed_status = 'Failed'

        local job_keys = {}
        local statuses = {}

        -- 各ジョブの状態を取得
        for i, key in ipairs(KEYS) do
            local status = redis.call('HGET', key, 'status')
            table.insert(statuses, status or 'nil')
            table.insert(job_keys, key)
        end

        -- 全ジョブの状態を検証
        local invalid_jobs = {}
        local not_found_jobs = {}

        for i, status in ipairs(statuses) do
            if status == 'nil' then
                table.insert(not_found_jobs, KEYS[i])
            elseif status == running_status or status == failed_status then
                table.insert(invalid_jobs, KEYS[i])
            elseif status ~= queued_status then
                table.insert(invalid_jobs, KEYS[i])
            end
        end

        -- 1つでも削除不可なジョブがあれば失敗を返す
        if #not_found_jobs > 0 then
            return {'not_found', cjson.encode(not_found_jobs)}
        end
        if #invalid_jobs > 0 then
            return {'invalid_state', cjson.encode(invalid_jobs)}
        end

        -- 全て削除可能なので削除実行
        for i, key in ipairs(job_keys) do
            -- ZSETからジョブ名を削除
            local name = string.match(key, '[^:]+$')
            redis.call('ZREM', ARGV[1], name)
            -- ジョブ詳細を削除
            redis.call('DEL', key)
        end

        return {'deleted', '[]'}
        """

        keys = [self._to_key(name) for name in names]

        try:
            # Luaスクリプトを実行 (ARGV[1]にqueue_keyを渡す)
            result = await self.redis.eval(lua_script, keys, [self.queue_key])

            outcome_str, failed_names_json = result
            failed_names = json.loads(failed_names_json)

            # キー名からジョブ名を抽出
            failed_names = [name.split(":")[-1] for name in failed_names if name]

            return DeleteJobOutcome(outcome_str), failed_names

        except Exception:
            logger.exception("Atomic delete failed")
            return DeleteJobOutcome.INVALID_STATE, names
