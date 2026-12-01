import json
import time
from contextlib import contextmanager
from unittest.mock import ANY, AsyncMock

import pytest
from pydantic import ValidationError

from mbmmi.util.queue_manager import (
    DeleteJobOutcome,
    Job,
    JobStatus,
    QueueManager,
    RetryJobOutcome,
)


class _AsyncIterator:
    def __init__(self, items):
        self._items = list(items)

    def __aiter__(self):
        self._iter = iter(self._items)
        return self

    async def __anext__(self):
        try:
            return next(self._iter)
        except StopIteration:
            raise StopAsyncIteration from None


@pytest.mark.anyio
async def test_is_available_returns_true():
    """Redis が応答する場合は True を返す"""
    # Arrange: 準備
    redis_mock = AsyncMock()
    redis_mock.ping.return_value = "PONG"
    qm = QueueManager(key_prefix="test", host="localhost", port=6379)
    qm.redis = redis_mock

    # Act: 実行
    result = await qm.isAvailable()

    # Assert: 検証
    assert result is True
    redis_mock.ping.assert_called_once()


@pytest.mark.anyio
async def test_is_available_timeout_returns_false(monkeypatch):
    """Redis ping がタイムアウトした場合は False を返す"""
    # Arrange: 準備
    redis_mock = AsyncMock()
    qm = QueueManager(key_prefix="test", host="localhost", port=6379)
    qm.redis = redis_mock

    @contextmanager
    def fake_fail_after(timeout):
        raise TimeoutError

    monkeypatch.setattr(
        "mbmmi.util.queue_manager.anyio.fail_after",
        fake_fail_after,
    )

    # Act: 実行
    result = await qm.isAvailable(timeout=0.01)

    # Assert: 検証
    assert result is False


@pytest.mark.anyio
async def test_is_available_error_returns_false():
    """Redis ping が例外なら False を返す"""
    # Arrange: 準備
    redis_mock = AsyncMock()
    redis_mock.ping.side_effect = RuntimeError("boom")
    qm = QueueManager(key_prefix="test", host="localhost", port=6379)
    qm.redis = redis_mock

    # Act: 実行
    result = await qm.isAvailable()

    # Assert: 検証
    assert result is False


@pytest.mark.anyio
async def test_add_and_list_jobs():
    redis_mock = AsyncMock()
    qm = QueueManager(key_prefix="test", host="localhost", port=6379)
    qm.redis = redis_mock

    # add_job
    redis_mock.exists.return_value = 0

    # time.timeをモックして固定値を返す
    fixed_time = 1700000000
    with pytest.MonkeyPatch.context() as mp:
        mp.setattr(time, "time", lambda: fixed_time)
        added = await qm.add_job("job1")

    assert added is True
    # スコアとして現在時刻(fixed_time)が指定されている
    redis_mock.zadd.assert_called_with("test-queue", {"job1": float(fixed_time)})
    redis_mock.hset.assert_called_with(
        "test:job1",
        {
            "name": "job1",
            "status": JobStatus.QUEUED.value,
            "progress": 0,
            "registered_at": fixed_time,
        },
    )

    # list_jobs
    base_time = int(time.time())
    job_obj = Job(
        name="job1",
        status=JobStatus.QUEUED,
        progress=0,
        registered_at=base_time,
    )
    job_obj2 = Job(
        name="job2",
        status=JobStatus.QUEUED,
        progress=10,
        registered_at=base_time + 10,  # 後から登録
    )

    # ZRANGEは(name, score)のタプルリストを返す
    redis_mock.zrange.return_value = [("job1", 100.0), ("job2", 200.0)]
    # RUNNING/FAILEDジョブ用のscan_iter(空)
    redis_mock.scan_iter = lambda pattern: _AsyncIterator([])
    # QUEUEDジョブの詳細取得用
    redis_mock.hgetall.side_effect = [
        job_obj.to_dict(),
        job_obj2.to_dict(),
    ]
    jobs = await qm.list_jobs()
    assert len(jobs) == 2
    assert jobs[0].name == "job1"
    assert jobs[0].priority_score == 100.0
    assert jobs[0].idx == 1
    assert jobs[1].name == "job2"
    assert jobs[1].priority_score == 200.0
    assert jobs[1].idx == 2


@pytest.mark.anyio
async def test_get_and_start_job():
    redis_mock = AsyncMock()
    qm = QueueManager(key_prefix="test-", host="localhost", port=6379)
    qm.redis = redis_mock

    # ジョブデータ
    name = "job1"
    job_obj = Job(
        name=name,
        status=JobStatus.QUEUED,
        progress=0,
        registered_at=int(time.time()),
    )
    redis_mock.bzpopmin.side_effect = [
        (qm.queue_key, name, 100.0),
        None,
    ]  # 1回目:ジョブ取得, 2回目:タイムアウト
    redis_mock.hgetall.return_value = job_obj.to_dict()
    redis_mock.hset.return_value = None

    call_count = {"count": 0}

    def should_stop():
        call_count["count"] += 1
        return call_count["count"] > 1

    job = await qm.get_and_start_job(should_stop)
    assert job is not None
    assert job.name == name
    assert job.status == JobStatus.RUNNING
    redis_mock.hset.assert_called_with(
        "test:job1",
        {
            "name": "job1",
            "status": JobStatus.RUNNING.value,
            "progress": 0,
            "registered_at": job_obj.registered_at,
            "started_at": ANY,
        },
    )

    job = await qm.get_and_start_job(lambda: True)
    assert job is None


@pytest.mark.anyio
async def test_update_progress():
    redis_mock = AsyncMock()
    qm = QueueManager(key_prefix="test-", host="localhost", port=6379)
    qm.redis = redis_mock
    # status=RUNNING の場合
    redis_mock.hget.return_value = JobStatus.RUNNING.value
    result = await qm.update_progress("job1", 50)
    assert result is True
    # last_progress_at も保存される
    args, kwargs = redis_mock.hset.call_args
    assert args[0] == "test:job1"
    assert "progress" in args[1]
    assert args[1]["progress"] == 50
    assert "last_progress_at" in args[1]
    assert isinstance(args[1]["last_progress_at"], int)


@pytest.mark.anyio
async def test_update_progress_suppressed_same_value_within_3s():
    redis = AsyncMock()
    qm = QueueManager(key_prefix="test", host="localhost", port=6379)
    qm.redis = redis
    # First update
    redis.hget.side_effect = [
        JobStatus.RUNNING.value,  # status
        None,  # current_progress
        None,  # last_progress_at
        JobStatus.RUNNING.value,  # status (second call)
        "50",  # current_progress same
        str(int(time.time())),  # last_progress_at now
    ]
    # First should update
    first = await qm.update_progress("jobA", 50)
    assert first is True
    # Second should be suppressed (return False)
    second = await qm.update_progress("jobA", 50)
    assert second is False


@pytest.mark.anyio
async def test_update_progress_not_suppressed_after_3s():
    redis = AsyncMock()
    qm = QueueManager(key_prefix="test", host="localhost", port=6379)
    qm.redis = redis
    past = int(time.time()) - 5
    redis.hget.side_effect = [
        JobStatus.RUNNING.value,  # status first
        "50",  # current_progress
        str(past),  # last_progress_at (older than 3s)
    ]
    result = await qm.update_progress("jobA", 50)
    assert result is True


@pytest.mark.anyio
async def test_update_progress_no_running():
    redis_mock = AsyncMock()
    qm = QueueManager(key_prefix="test-", host="localhost", port=6379)
    qm.redis = redis_mock
    # status=QUEUED の場合(更新されない)
    redis_mock.hget.return_value = JobStatus.QUEUED.value
    result = await qm.update_progress("job1", 50)
    assert result is False


@pytest.mark.anyio
async def test_complete_job():
    redis_mock = AsyncMock()
    qm = QueueManager(key_prefix="test-", host="localhost", port=6379)
    qm.redis = redis_mock
    result = await qm.complete_job("job1")
    redis_mock.delete.assert_called_with(["test:job1"])
    assert result is True


@pytest.mark.anyio
async def test_fail_job():
    redis_mock = AsyncMock()
    qm = QueueManager(key_prefix="test-", host="localhost", port=6379)
    qm.redis = redis_mock
    job_obj = Job(
        name="job1",
        status=JobStatus.RUNNING,
        progress=0,
        registered_at=int(time.time()),
    )
    redis_mock.get.return_value = job_obj.to_dict()
    result = await qm.fail_job("job1", "error")
    assert result is True
    redis_mock.hset.assert_called_with(
        "test:job1",
        {
            "status": JobStatus.FAILED.value,
            "failed_at": ANY,
            "error_message": "error",
        },
    )


@pytest.mark.anyio
async def test_retry_job():
    """FAILED 状態のジョブをリトライできることをテスト。"""
    redis_mock = AsyncMock()
    qm = QueueManager(key_prefix="test-", host="localhost", port=6379)
    qm.redis = redis_mock
    redis_mock.hget.return_value = JobStatus.FAILED.value
    redis_mock.hgetall.return_value = {
        "name": "job1",
        "status": "Failed",
        "registered_at": "1700000000",
    }

    # time.timeをモックして固定値を返す
    fixed_time = 1700001000
    with pytest.MonkeyPatch.context() as mp:
        mp.setattr(time, "time", lambda: fixed_time)
        result = await qm.retry_job("job1")

    assert result is RetryJobOutcome.QUEUED

    # QUEUED状態とregistered_atが現在時刻で更新される
    redis_mock.hset.assert_called_with(
        "test:job1",
        {
            "status": JobStatus.QUEUED.value,
            "registered_at": fixed_time,
        },
    )

    # failed_at と error_message フィールドが削除される
    redis_mock.hdel.assert_called_with("test:job1", ["failed_at", "error_message"])

    # キューに再追加される(ZADDでスコア付き)
    # スコアはregistered_atと同じ値(デフォルトスコア計算)
    redis_mock.zadd.assert_called_once_with("test-queue", {"job1": float(fixed_time)})


@pytest.mark.anyio
async def test_retry_job_no_job():
    """該当ジョブがない場合はリトライ不可。"""
    redis_mock = AsyncMock()
    qm = QueueManager(key_prefix="test-", host="localhost", port=6379)
    qm.redis = redis_mock
    redis_mock.hget.return_value = None
    result = await qm.retry_job("job1")
    assert result is RetryJobOutcome.NOT_FOUND


@pytest.mark.anyio
async def test_retry_job_not_failed():
    """FAILED 以外の状態のジョブはリトライ不可。"""
    redis_mock = AsyncMock()
    qm = QueueManager(key_prefix="test-", host="localhost", port=6379)
    qm.redis = redis_mock
    # QUEUED -> リトライ不可
    redis_mock.hget.return_value = JobStatus.QUEUED.value
    result = await qm.retry_job("job1")
    assert result is RetryJobOutcome.INVALID_STATE
    # RUNNING -> リトライ不可
    redis_mock.hget.return_value = JobStatus.RUNNING.value
    result = await qm.retry_job("job2")
    assert result is RetryJobOutcome.INVALID_STATE


@pytest.mark.anyio
async def test_delete_job():
    """QUEUED 状態のジョブを削除できることをテスト。"""
    redis_mock = AsyncMock()
    qm = QueueManager(key_prefix="test-", host="localhost", port=6379)
    qm.redis = redis_mock
    redis_mock.hget.return_value = JobStatus.QUEUED.value
    outcome = await qm.delete_job("job1")
    assert outcome == DeleteJobOutcome.DELETED
    # ZSETからジョブ名を削除
    redis_mock.zrem.assert_called_with("test-queue", ["job1"])
    # ジョブ詳細を削除
    redis_mock.delete.assert_called_with(["test:job1"])


@pytest.mark.anyio
async def test_delete_invalid_state_job():
    """RUNNING または FAILED 状態のジョブは削除不可。"""
    redis_mock = AsyncMock()
    qm = QueueManager(key_prefix="test-", host="localhost", port=6379)
    qm.redis = redis_mock
    # RUNNING -> INVALID_STATE
    redis_mock.hget.return_value = JobStatus.RUNNING.value
    outcome = await qm.delete_job("job1")
    assert outcome == DeleteJobOutcome.INVALID_STATE
    # zrem や delete は呼ばれない
    redis_mock.zrem.assert_not_called()
    redis_mock.delete.assert_not_called()

    # FAILED -> INVALID_STATE
    redis_mock.reset_mock()
    redis_mock.hget.return_value = JobStatus.FAILED.value
    outcome = await qm.delete_job("job2")
    assert outcome == DeleteJobOutcome.INVALID_STATE
    # zrem や delete は呼ばれない
    redis_mock.zrem.assert_not_called()
    redis_mock.delete.assert_not_called()


@pytest.mark.anyio
async def test_delete_not_found_job():
    """存在しないジョブの削除は NOT_FOUND。"""
    redis_mock = AsyncMock()
    qm = QueueManager(key_prefix="test-", host="localhost", port=6379)
    qm.redis = redis_mock
    redis_mock.hget.return_value = None
    outcome = await qm.delete_job("jobX")
    assert outcome == DeleteJobOutcome.NOT_FOUND
    # zrem や delete は呼ばれない
    redis_mock.zrem.assert_not_called()
    redis_mock.delete.assert_not_called()


@pytest.mark.anyio
async def test_add_name_validation_success():
    redis_mock = AsyncMock()
    qm = QueueManager(key_prefix="test", host="localhost", port=6379)
    qm.redis = redis_mock
    # 許可される文字
    for _name in ["abc", "ABC123", "valid_name-123", "A_B-C"]:
        redis_mock.exists.return_value = 0
        assert await qm.add_job(_name) is True
    # 1件は正しく保存される (最後のものを確認)
    redis_mock.hset.assert_any_call(
        "test:A_B-C",
        {
            "name": "A_B-C",
            "status": JobStatus.QUEUED.value,
            "progress": 0,
            "registered_at": ANY,
        },
    )


@pytest.mark.anyio
async def test_add_job_with_snapshot():
    redis_mock = AsyncMock()
    qm = QueueManager(key_prefix="snap", host="localhost", port=6379)
    qm.redis = redis_mock
    redis_mock.exists.return_value = 0
    snapshot = {"fieldA": 123, "fieldB": "value"}
    ok = await qm.add_job("sjob", snapshot=snapshot)
    assert ok is True
    # hset 呼び出し引数確認
    args_hset = None
    for c in redis_mock.hset.call_args_list:
        if c.args[0] == "snap:sjob":
            args_hset = c
            break
    assert args_hset is not None
    stored = args_hset.args[1]
    # resource_snapshot が JSON 化されているか
    assert "resource_snapshot" in stored
    decoded = json.loads(stored["resource_snapshot"])
    assert decoded == snapshot


@pytest.mark.anyio
async def test_get_resource_snapshot_success_and_missing_and_corrupt():
    class DummyRedisStateful:
        def __init__(self, initial: dict[str, dict]):
            self.store = initial

        async def hgetall(self, key: str):
            return self.store.get(key, {})

        async def hget(self, key: str, field: str):
            return self.store.get(key, {}).get(field)

        async def hset(self, key: str, mapping: dict):  # not needed
            self.store.setdefault(key, {}).update(mapping)

    # 正常ケース
    snapshot = {"field": 1}
    job = Job(
        name="jobSnap",
        status=JobStatus.QUEUED,
        progress=0,
        registered_at=int(time.time()),
        resource_snapshot=snapshot,
    )
    redis = DummyRedisStateful({"snap:jobSnap": job.to_dict()})
    qm = QueueManager(key_prefix="snap", host="localhost", port=6379)
    qm.redis = redis
    snap_ok = await qm.get_resource_snapshot("jobSnap")
    assert snap_ok == snapshot

    # 無い場合 -> None
    snap_missing = await qm.get_resource_snapshot("other")
    assert snap_missing is None

    # 破損 (非JSON) -> None
    redis.store["snap:jobSnap"]["resource_snapshot"] = "not-json"
    snap_corrupt = await qm.get_resource_snapshot("jobSnap")
    assert snap_corrupt is None


@pytest.mark.anyio
async def test_add_name_validation_failure():
    redis_mock = AsyncMock()
    qm = QueueManager(key_prefix="test", host="localhost", port=6379)
    qm.redis = redis_mock
    redis_mock.exists.return_value = 0
    invalid_names = [
        "",
        "space name",
        "name.with.dot",
        "slash/name",
        "日本語",
        "semi;colon",
        "star*",
        "paren()",
    ]
    for name in invalid_names:
        with pytest.raises(ValidationError):
            await qm.add_job(name)


@pytest.mark.anyio
async def test_add_job_duplicate():
    redis_mock = AsyncMock()
    qm = QueueManager(key_prefix="dup", host="localhost", port=6379)
    qm.redis = redis_mock
    # First add -> exists 0
    redis_mock.exists.return_value = 0
    ok1 = await qm.add_job("job1")
    assert ok1 is True
    # Second add -> exists 1 (simulate already present)
    redis_mock.exists.return_value = 1
    ok2 = await qm.add_job("job1")
    assert ok2 is False
    # Ensure zadd/hset called only once for that job name
    calls_zadd = [c for c in redis_mock.zadd.call_args_list if "job1" in str(c)]
    assert len(calls_zadd) == 1


@pytest.mark.anyio
async def test_list_jobs_sort_order_with_failed():
    """failed_at があるジョブが末尾に来ることをテスト。"""
    redis_mock = AsyncMock()
    qm = QueueManager(key_prefix="sort", host="localhost", port=6379)
    qm.redis = redis_mock

    base_time = int(time.time())
    # job1: QUEUED, registered_at=base_time-100
    job1 = Job(
        name="job1",
        status=JobStatus.QUEUED,
        progress=0,
        registered_at=base_time - 100,
    )
    # job4: QUEUED, registered_at=base_time-50
    job4 = Job(
        name="job4",
        status=JobStatus.QUEUED,
        progress=0,
        registered_at=base_time - 50,
    )
    # job2: FAILED, failed_at=base_time+50
    job2 = Job(
        name="job2",
        status=JobStatus.FAILED,
        progress=50,
        registered_at=base_time - 80,
        failed_at=base_time + 50,
    )
    # job5: FAILED, failed_at=base_time+100
    job5 = Job(
        name="job5",
        status=JobStatus.FAILED,
        progress=75,
        registered_at=base_time - 60,
        failed_at=base_time + 100,
    )
    # job3: RUNNING, registered_at=base_time
    job3 = Job(
        name="job3",
        status=JobStatus.RUNNING,
        progress=30,
        registered_at=base_time,
    )

    # QUEUEDジョブはzrangeから取得 (スコア順)
    redis_mock.zrange.return_value = [("job1", 100.0), ("job4", 150.0)]
    # RUNNING/FAILEDジョブはscan_iterから取得
    redis_mock.scan_iter = lambda pattern: _AsyncIterator(
        ["sort:job2", "sort:job3", "sort:job5"]
    )
    redis_mock.hgetall.side_effect = [
        job1.to_dict(),  # zrange用
        job4.to_dict(),  # zrange用
        job2.to_dict(),  # scan_iter用
        job3.to_dict(),  # scan_iter用
        job5.to_dict(),  # scan_iter用
    ]

    jobs = await qm.list_jobs()
    assert len(jobs) == 5
    # ソート順: RUNNING → QUEUED → FAILED
    # job3: RUNNING, registered_at=base_time
    # job1: QUEUED, registered_at=base_time-100
    # job4: QUEUED, registered_at=base_time-50
    # job2: FAILED, failed_at=base_time+50
    # job5: FAILED, failed_at=base_time+100
    assert jobs[0].name == "job3"  # RUNNING
    assert jobs[1].name == "job1"  # QUEUED
    assert jobs[2].name == "job4"  # QUEUED
    assert jobs[3].name == "job2"  # FAILED (failed_at早い)
    assert jobs[4].name == "job5"  # FAILED (failed_at遅い)


@pytest.mark.anyio
async def test_delete_jobs_atomic_success():
    """全てのジョブが QUEUED 状態の場合、アトミックに削除されることをテスト。"""
    redis_mock = AsyncMock()
    qm = QueueManager(key_prefix="atomic", host="localhost", port=6379)
    qm.redis = redis_mock

    # Luaスクリプトが成功を返す (outcome, json_array のタプル)
    # AsyncMockなので、awaitableにする必要がある
    async def mock_eval(*args, **kwargs):
        return ("deleted", "[]")

    redis_mock.eval = mock_eval

    outcome, failed = await qm.delete_jobs_atomic(["job1", "job2"])
    assert outcome == DeleteJobOutcome.DELETED, f"Expected DELETED, got {outcome}"
    assert failed == [], f"Expected empty list, got {failed}"


@pytest.mark.anyio
async def test_delete_jobs_atomic_not_found():
    """存在しないジョブがある場合、全て削除されないことをテスト。"""
    redis_mock = AsyncMock()
    qm = QueueManager(key_prefix="atomic", host="localhost", port=6379)
    qm.redis = redis_mock

    # Luaスクリプトが NOT_FOUND を返す
    async def mock_eval(*args, **kwargs):
        return ("not_found", '["atomic:job1"]')

    redis_mock.eval = mock_eval

    outcome, failed = await qm.delete_jobs_atomic(["job1", "job2"])
    assert outcome == DeleteJobOutcome.NOT_FOUND, f"Expected NOT_FOUND, got {outcome}"
    assert failed == ["job1"], f"Expected ['job1'], got {failed}"


@pytest.mark.anyio
async def test_delete_jobs_atomic_invalid_state():
    """RUNNING または FAILED 状態のジョブがある場合、全て削除されないことをテスト。"""
    redis_mock = AsyncMock()
    qm = QueueManager(key_prefix="atomic", host="localhost", port=6379)
    qm.redis = redis_mock

    # Luaスクリプトが INVALID_STATE を返す
    async def mock_eval(*args, **kwargs):
        return ("invalid_state", '["atomic:job2"]')

    redis_mock.eval = mock_eval

    outcome, failed = await qm.delete_jobs_atomic(["job1", "job2"])
    assert outcome == DeleteJobOutcome.INVALID_STATE, (
        f"Expected INVALID_STATE, got {outcome}"
    )
    assert failed == ["job2"], f"Expected ['job2'], got {failed}"


@pytest.mark.anyio
async def test_delete_jobs_atomic_empty_list():
    """空のジョブリストの場合、NOT_FOUND を返すことをテスト。"""
    redis_mock = AsyncMock()
    qm = QueueManager(key_prefix="atomic", host="localhost", port=6379)
    qm.redis = redis_mock

    outcome, failed = await qm.delete_jobs_atomic([])
    assert outcome == DeleteJobOutcome.NOT_FOUND
    assert failed == []

    # eval が呼ばれないことを確認
    redis_mock.eval.assert_not_called()


@pytest.mark.anyio
async def test_delete_jobs_atomic_exception():
    """Lua スクリプト実行時に例外が発生した場合の処理をテスト。"""
    redis_mock = AsyncMock()
    qm = QueueManager(key_prefix="atomic", host="localhost", port=6379)
    qm.redis = redis_mock

    # eval が例外を投げる
    redis_mock.eval.side_effect = Exception("Redis error")

    outcome, failed = await qm.delete_jobs_atomic(["job1", "job2"])
    assert outcome == DeleteJobOutcome.INVALID_STATE
    assert failed == ["job1", "job2"]


class TestRemoveFromQueue:
    """remove_from_queue メソッドのテストクラス"""

    @pytest.mark.anyio
    async def test_remove_existing_job_from_queue(self):
        """キューに存在するジョブを削除できる"""
        # Arrange
        redis_mock = AsyncMock()
        qm = QueueManager(key_prefix="test", host="localhost", port=6379)
        qm.redis = redis_mock
        redis_mock.zrem.return_value = 1  # 削除成功

        # Act
        result = await qm.remove_from_queue("job1")

        # Assert
        assert result is True
        redis_mock.zrem.assert_called_once_with("test-queue", ["job1"])

    @pytest.mark.anyio
    async def test_remove_non_existing_job_from_queue(self):
        """キューに存在しないジョブを削除しようとするとFalse"""
        # Arrange
        redis_mock = AsyncMock()
        qm = QueueManager(key_prefix="test", host="localhost", port=6379)
        qm.redis = redis_mock
        redis_mock.zrem.return_value = 0  # 削除対象なし

        # Act
        result = await qm.remove_from_queue("non_existing_job")

        # Assert
        assert result is False
        redis_mock.zrem.assert_called_once_with("test-queue", ["non_existing_job"])


class TestRequeueJob:
    """requeue_job メソッドのテストクラス"""

    @pytest.mark.anyio
    async def test_requeue_existing_job(self):
        """存在するジョブを再挿入できる"""
        # Arrange
        redis_mock = AsyncMock()
        qm = QueueManager(key_prefix="test", host="localhost", port=6379)
        qm.redis = redis_mock

        base_time = int(time.time())
        job_data = {
            "name": "job1",
            "status": JobStatus.QUEUED.value,
            "progress": 0,
            "registered_at": base_time,
        }
        redis_mock.hgetall.return_value = job_data

        # Act
        result = await qm.requeue_job("job1")

        # Assert
        assert result is True
        redis_mock.zadd.assert_called_once_with("test-queue", {"job1": base_time})

    @pytest.mark.anyio
    async def test_requeue_with_snapshot(self):
        """スナップショット付きでジョブを再挿入できる"""
        # Arrange
        redis_mock = AsyncMock()
        qm = QueueManager(key_prefix="test", host="localhost", port=6379)
        qm.redis = redis_mock

        base_time = int(time.time())
        snapshot = {"executionDate": base_time + 100, "name": "Result1"}
        job_data = {
            "name": "job1",
            "status": JobStatus.QUEUED.value,
            "progress": 0,
            "registered_at": base_time,
        }
        redis_mock.hgetall.return_value = job_data

        # Act
        result = await qm.requeue_job("job1", snapshot)

        # Assert
        assert result is True
        redis_mock.zadd.assert_called_once_with("test-queue", {"job1": base_time})

    @pytest.mark.anyio
    async def test_requeue_non_existing_job(self):
        """存在しないジョブを再挿入しようとするとFalse"""
        # Arrange
        redis_mock = AsyncMock()
        qm = QueueManager(key_prefix="test", host="localhost", port=6379)
        qm.redis = redis_mock
        redis_mock.hgetall.return_value = {}  # ジョブが存在しない

        # Act
        result = await qm.requeue_job("non_existing_job")

        # Assert
        assert result is False
        redis_mock.zadd.assert_not_called()

    @pytest.mark.anyio
    async def test_requeue_uses_original_registered_at(self):
        """再挿入時は元のregistered_atを使用してスコア計算する"""
        # Arrange
        redis_mock = AsyncMock()
        qm = QueueManager(key_prefix="test", host="localhost", port=6379)
        qm.redis = redis_mock

        original_time = 1700000000
        job_data = {
            "name": "job1",
            "status": JobStatus.QUEUED.value,
            "progress": 0,
            "registered_at": original_time,
        }
        redis_mock.hgetall.return_value = job_data

        # Act
        with pytest.MonkeyPatch.context() as mp:
            # 現在時刻は異なる値だがスコア計算には使われない
            mp.setattr(time, "time", lambda: original_time + 1000)
            result = await qm.requeue_job("job1")

        # Assert
        assert result is True
        # スコアは original_time で計算される
        redis_mock.zadd.assert_called_once_with("test-queue", {"job1": original_time})
