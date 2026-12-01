"""
削除キューのsearch メソッドのフィルタ処理テスト.
量が多いのでqueue_managerとは別ファイル.
"""

import time
from unittest.mock import AsyncMock

import pytest

from mbmmi.db.query import FilterItem, FilterModel, SearchModel
from mbmmi.delete_queue.queue_manager import DeleteQueueService
from mbmmi.util.queue_manager import Job, JobStatus


def _create_mock_qm(test_data: list[dict]):
    """テストデータからモックQueueManagerを作成"""
    qm_mock = AsyncMock()

    # list_jobs の返り値を設定
    def mock_list_jobs(status=None):
        jobs = [
            Job(
                name=data["name"],
                status=JobStatus.QUEUED,
                registered_at=0,
                resource_snapshot=data,
            )
            for data in test_data
        ]
        # idx を設定
        for idx, job in enumerate(jobs, start=1):
            job.idx = idx
        return jobs

    qm_mock.list_jobs.side_effect = mock_list_jobs

    # get_resource_snapshot の返り値を設定
    def get_snapshot(name: str):
        for data in test_data:
            if data["name"] == name:
                return data
        return None

    qm_mock.get_resource_snapshot.side_effect = get_snapshot

    return qm_mock


@pytest.mark.anyio
async def test_search_filter_equals():
    """等価フィルタのテスト"""
    test_data = [
        {"name": "result1", "toolData": "td1", "status": 0, "idw": "ClassA"},
        {"name": "result2", "toolData": "td1", "status": 0, "idw": "ClassB"},
        {"name": "result3", "toolData": "td2", "status": 1, "idw": "ClassA"},
    ]
    qm_mock = _create_mock_qm(test_data)
    dq = DeleteQueueService(qm=qm_mock)

    # idw = "ClassA" でフィルタ
    model = SearchModel(
        start=0,
        limit=10,
        filter=FilterModel(
            items=[FilterItem(field="idw", operator="=", value="ClassA")]
        ),
    )
    filtered = await dq.search(model)

    # ClassA の2件のみ取得されることを確認
    assert len(filtered) == 2
    assert all(r["idw"] == "ClassA" for r in filtered)


@pytest.mark.anyio
async def test_search_filter_not_equals():
    """非等価フィルタのテスト"""
    test_data = [
        {"name": "result1", "toolData": "td1", "status": 0, "idw": "ClassA"},
        {"name": "result2", "toolData": "td1", "status": 0, "idw": "ClassB"},
        {"name": "result3", "toolData": "td2", "status": 1, "idw": "ClassA"},
    ]
    qm_mock = _create_mock_qm(test_data)
    dq = DeleteQueueService(qm=qm_mock)

    # idw != "ClassA" でフィルタ
    model = SearchModel(
        start=0,
        limit=10,
        filter=FilterModel(
            items=[FilterItem(field="idw", operator="!=", value="ClassA")]
        ),
    )
    filtered = await dq.search(model)

    assert len(filtered) == 1
    assert filtered[0]["idw"] == "ClassB"


@pytest.mark.anyio
async def test_search_filter_greater_than():
    """大小比較フィルタのテスト"""
    test_data = [
        {"name": "result1", "toolData": "td1", "status": 0, "reExecuted": 0},
        {"name": "result2", "toolData": "td1", "status": 0, "reExecuted": 1},
        {"name": "result3", "toolData": "td2", "status": 1, "reExecuted": 2},
    ]
    qm_mock = _create_mock_qm(test_data)
    dq = DeleteQueueService(qm=qm_mock)

    # reExecuted > 0 でフィルタ
    model = SearchModel(
        start=0,
        limit=10,
        filter=FilterModel(
            items=[FilterItem(field="reExecuted", operator=">", value=0)]
        ),
    )
    filtered = await dq.search(model)

    assert len(filtered) == 2
    assert all(r["reExecuted"] > 0 for r in filtered)


@pytest.mark.anyio
async def test_search_filter_is_any_of():
    """isAnyOfフィルタのテスト"""
    test_data = [
        {"name": "result1", "toolData": "td1", "status": 0, "idw": "ClassA"},
        {"name": "result2", "toolData": "td1", "status": 0, "idw": "ClassB"},
        {"name": "result3", "toolData": "td2", "status": 1, "idw": "ClassC"},
    ]
    qm_mock = _create_mock_qm(test_data)
    dq = DeleteQueueService(qm=qm_mock)

    # idw が ClassA または ClassC でフィルタ
    model = SearchModel(
        start=0,
        limit=10,
        filter=FilterModel(
            items=[
                FilterItem(field="idw", operator="isAnyOf", value=["ClassA", "ClassC"])
            ]
        ),
    )
    filtered = await dq.search(model)

    assert len(filtered) == 2
    assert {r["idw"] for r in filtered} == {"ClassA", "ClassC"}


@pytest.mark.anyio
async def test_search_filter_contains():
    """containsフィルタのテスト"""
    test_data = [
        {"name": "result1", "toolData": "td1", "operator": "user@example.com"},
        {"name": "result2", "toolData": "td1", "operator": "admin@example.com"},
        {"name": "result3", "toolData": "td2", "operator": "test@other.com"},
    ]
    qm_mock = _create_mock_qm(test_data)
    dq = DeleteQueueService(qm=qm_mock)

    # operator に "example" が含まれるものでフィルタ
    model = SearchModel(
        start=0,
        limit=10,
        filter=FilterModel(
            items=[FilterItem(field="operator", operator="contains", value="example")]
        ),
    )
    filtered = await dq.search(model)

    assert len(filtered) == 2
    assert all("example" in r["operator"] for r in filtered)


@pytest.mark.anyio
async def test_search_filter_is_empty():
    """isEmptyフィルタのテスト"""
    test_data = [
        {"name": "result1", "toolData": "td1", "comment": ""},
        {"name": "result2", "toolData": "td1", "comment": "some comment"},
        {"name": "result3", "toolData": "td2"},  # comment フィールドなし
    ]
    qm_mock = _create_mock_qm(test_data)
    dq = DeleteQueueService(qm=qm_mock)

    # comment が空でフィルタ
    model = SearchModel(
        start=0,
        limit=10,
        filter=FilterModel(
            items=[FilterItem(field="comment", operator="isEmpty", value=None)]
        ),
    )
    filtered = await dq.search(model)

    assert len(filtered) == 2
    assert all(not r.get("comment") for r in filtered)


@pytest.mark.anyio
async def test_search_filter_and_logic():
    """AND論理のフィルタテスト"""
    test_data = [
        {"name": "result1", "toolData": "td1", "reExecuted": 0, "idw": "ClassA"},
        {"name": "result2", "toolData": "td1", "reExecuted": 1, "idw": "ClassA"},
        {"name": "result3", "toolData": "td2", "reExecuted": 0, "idw": "ClassB"},
    ]
    qm_mock = _create_mock_qm(test_data)
    dq = DeleteQueueService(qm=qm_mock)

    # reExecuted=0 AND idw="ClassA" でフィルタ
    model = SearchModel(
        start=0,
        limit=10,
        filter=FilterModel(
            items=[
                FilterItem(field="reExecuted", operator="=", value=0),
                FilterItem(field="idw", operator="=", value="ClassA"),
            ],
            logicOperator="and",
        ),
    )
    filtered = await dq.search(model)

    assert len(filtered) == 1
    assert filtered[0]["name"] == "result1"


@pytest.mark.anyio
async def test_search_filter_or_logic():
    """OR論理のフィルタテスト"""
    test_data = [
        {"name": "result1", "toolData": "td1", "reExecuted": 0, "idw": "ClassA"},
        {"name": "result2", "toolData": "td1", "reExecuted": 1, "idw": "ClassB"},
        {"name": "result3", "toolData": "td2", "reExecuted": 0, "idw": "ClassC"},
    ]
    qm_mock = _create_mock_qm(test_data)
    dq = DeleteQueueService(qm=qm_mock)

    # reExecuted=1 OR idw="ClassC" でフィルタ
    model = SearchModel(
        start=0,
        limit=10,
        filter=FilterModel(
            items=[
                FilterItem(field="reExecuted", operator="=", value=1),
                FilterItem(field="idw", operator="=", value="ClassC"),
            ],
            logicOperator="or",
        ),
    )
    filtered = await dq.search(model)

    assert len(filtered) == 2
    assert {r["name"] for r in filtered} == {"result2", "result3"}


@pytest.mark.anyio
async def test_search_filter_with_job_status():
    """ジョブステータスでのフィルタテスト"""
    test_data = [
        {"name": "result1", "toolData": "td1"},
        {"name": "result2", "toolData": "td1"},
    ]
    qm_mock = _create_mock_qm(test_data)
    dq = DeleteQueueService(qm=qm_mock)

    # deleteStatus = "Queued" でフィルタ
    model = SearchModel(
        start=0,
        limit=10,
        filter=FilterModel(
            items=[
                FilterItem(
                    field="deleteStatus", operator="=", value=JobStatus.QUEUED.value
                )
            ]
        ),
    )
    filtered = await dq.search(model)

    # 全てQUEUEDステータスなので全件取得
    assert len(filtered) == 2


@pytest.mark.anyio
async def test_search_filter_date_is():
    """日付フィールドのisフィルタテスト"""
    # 2024-01-15 00:00:00 の分を基準
    target_minute = int(
        time.mktime(time.strptime("2024-01-15 00:00", "%Y-%m-%d %H:%M"))
    )
    same_minute = target_minute + 30  # 同一分内
    next_minute = target_minute + 70  # 次の分

    test_data = [
        {"name": "result1", "toolData": "td1", "executionDate": target_minute},
        {"name": "result2", "toolData": "td1", "executionDate": same_minute},
        {"name": "result3", "toolData": "td2", "executionDate": next_minute},
    ]
    qm_mock = _create_mock_qm(test_data)
    dq = DeleteQueueService(qm=qm_mock)

    # executionDate が同一分の範囲でフィルタ
    model = SearchModel(
        start=0,
        limit=10,
        filter=FilterModel(
            items=[
                FilterItem(field="executionDate", operator="is", value=target_minute)
            ]
        ),
    )
    filtered = await dq.search(model)

    # 同一分の2件のみ取得
    assert len(filtered) == 2
    assert {r["name"] for r in filtered} == {"result1", "result2"}


@pytest.mark.anyio
async def test_search_filter_date_after():
    """日付フィールドのafterフィルタテスト"""
    target_minute = int(
        time.mktime(time.strptime("2024-01-15 00:00", "%Y-%m-%d %H:%M"))
    )
    same_minute = target_minute + 30
    next_minute = target_minute + 70

    test_data = [
        {"name": "result1", "toolData": "td1", "executionDate": target_minute},
        {"name": "result2", "toolData": "td1", "executionDate": same_minute},
        {"name": "result3", "toolData": "td2", "executionDate": next_minute},
    ]
    qm_mock = _create_mock_qm(test_data)
    dq = DeleteQueueService(qm=qm_mock)

    model = SearchModel(
        start=0,
        limit=10,
        filter=FilterModel(
            items=[
                FilterItem(field="executionDate", operator="after", value=target_minute)
            ]
        ),
    )
    filtered = await dq.search(model)

    assert len(filtered) == 1
    assert filtered[0]["name"] == "result3"


@pytest.mark.anyio
async def test_search_filter_date_before():
    """日付フィールドのbeforeフィルタテスト"""
    target_minute = int(
        time.mktime(time.strptime("2024-01-15 00:00", "%Y-%m-%d %H:%M"))
    )
    same_minute = target_minute + 30
    next_minute = target_minute + 70

    test_data = [
        {"name": "result1", "toolData": "td1", "executionDate": target_minute},
        {"name": "result2", "toolData": "td1", "executionDate": same_minute},
        {"name": "result3", "toolData": "td2", "executionDate": next_minute},
    ]
    qm_mock = _create_mock_qm(test_data)
    dq = DeleteQueueService(qm=qm_mock)

    model = SearchModel(
        start=0,
        limit=10,
        filter=FilterModel(
            items=[
                FilterItem(
                    field="executionDate", operator="before", value=target_minute
                )
            ]
        ),
    )
    filtered = await dq.search(model)

    assert len(filtered) == 0


@pytest.mark.anyio
async def test_search_filter_date_on_or_after():
    """日付フィールドのonOrAfterフィルタテスト"""
    target_minute = int(
        time.mktime(time.strptime("2024-01-15 00:00", "%Y-%m-%d %H:%M"))
    )
    same_minute = target_minute + 30
    next_minute = target_minute + 70

    test_data = [
        {"name": "result1", "toolData": "td1", "executionDate": target_minute},
        {"name": "result2", "toolData": "td1", "executionDate": same_minute},
        {"name": "result3", "toolData": "td2", "executionDate": next_minute},
    ]
    qm_mock = _create_mock_qm(test_data)
    dq = DeleteQueueService(qm=qm_mock)

    model = SearchModel(
        start=0,
        limit=10,
        filter=FilterModel(
            items=[
                FilterItem(
                    field="executionDate",
                    operator="onOrAfter",
                    value=target_minute,
                )
            ]
        ),
    )
    filtered = await dq.search(model)

    assert len(filtered) == 3
    assert {r["name"] for r in filtered} == {"result1", "result2", "result3"}


@pytest.mark.anyio
async def test_search_filter_date_on_or_before():
    """日付フィールドのonOrBeforeフィルタテスト"""
    target_minute = int(
        time.mktime(time.strptime("2024-01-15 00:00", "%Y-%m-%d %H:%M"))
    )
    same_minute = target_minute + 30
    next_minute = target_minute + 70

    test_data = [
        {"name": "result1", "toolData": "td1", "executionDate": target_minute},
        {"name": "result2", "toolData": "td1", "executionDate": same_minute},
        {"name": "result3", "toolData": "td2", "executionDate": next_minute},
    ]
    qm_mock = _create_mock_qm(test_data)
    dq = DeleteQueueService(qm=qm_mock)

    model = SearchModel(
        start=0,
        limit=10,
        filter=FilterModel(
            items=[
                FilterItem(
                    field="executionDate",
                    operator="onOrBefore",
                    value=target_minute,
                )
            ]
        ),
    )
    filtered = await dq.search(model)

    assert len(filtered) == 2
    assert {r["name"] for r in filtered} == {"result1", "result2"}


@pytest.mark.anyio
async def test_search_filter_idx():
    """idxフィルタのテスト(検索結果に対する連番)"""
    test_data = [
        {"name": "result1", "toolData": "td1", "idw": "ClassA"},
        {"name": "result2", "toolData": "td1", "idw": "ClassB"},
        {"name": "result3", "toolData": "td2", "idw": "ClassA"},
        {"name": "result4", "toolData": "td2", "idw": "ClassB"},
    ]
    qm_mock = _create_mock_qm(test_data)
    dq = DeleteQueueService(qm=qm_mock)

    # フィルタなしで全件取得してidxを確認
    model = SearchModel(start=0, limit=10)
    filtered = await dq.search(model)

    # idx は 1 から始まる連番
    assert len(filtered) == 4
    assert filtered[0]["idx"] == 1
    assert filtered[1]["idx"] == 2
    assert filtered[2]["idx"] == 3
    assert filtered[3]["idx"] == 4


@pytest.mark.anyio
async def test_search_filter_idx_with_filter():
    """フィルタ適用時のidxテスト(削除キュー処理順は保持される)"""
    test_data = [
        {"name": "result1", "toolData": "td1", "idw": "ClassA"},
        {"name": "result2", "toolData": "td1", "idw": "ClassB"},
        {"name": "result3", "toolData": "td2", "idw": "ClassA"},
        {"name": "result4", "toolData": "td2", "idw": "ClassB"},
    ]
    qm_mock = _create_mock_qm(test_data)
    dq = DeleteQueueService(qm=qm_mock)

    # idw="ClassA" でフィルタ
    model = SearchModel(
        start=0,
        limit=10,
        filter=FilterModel(
            items=[FilterItem(field="idw", operator="=", value="ClassA")]
        ),
    )
    filtered = await dq.search(model)

    # ClassA の2件のみ取得され、idx は元の処理順(1, 3)が保持される
    assert len(filtered) == 2
    assert filtered[0]["name"] == "result1"
    assert filtered[0]["idx"] == 1  # 元の処理順
    assert filtered[1]["name"] == "result3"
    assert filtered[1]["idx"] == 3  # 元の処理順


@pytest.mark.anyio
async def test_search_with_start_pagination():
    """start指定時のページネーションテスト(idxは削除キュー処理順を保持)"""
    test_data = [
        {"name": "result1", "toolData": "td1", "idw": "ClassA"},
        {"name": "result2", "toolData": "td1", "idw": "ClassA"},
        {"name": "result3", "toolData": "td2", "idw": "ClassA"},
        {"name": "result4", "toolData": "td2", "idw": "ClassA"},
    ]
    qm_mock = _create_mock_qm(test_data)
    dq = DeleteQueueService(qm=qm_mock)

    # start=2 で取得(3番目から)
    model = SearchModel(start=2, limit=10)
    filtered = await dq.search(model)

    # 3番目と4番目を取得、idx は削除キュー処理順(3, 4)を保持
    assert len(filtered) == 2
    assert filtered[0]["name"] == "result3"
    assert filtered[0]["idx"] == 3
    assert filtered[1]["name"] == "result4"
    assert filtered[1]["idx"] == 4


@pytest.mark.anyio
async def test_search_filter_idx_as_condition():
    """idxをフィルタ条件として指定した場合のテスト"""
    test_data = [
        {"name": "result1", "toolData": "td1", "idw": "ClassA"},
        {"name": "result2", "toolData": "td1", "idw": "ClassB"},
        {"name": "result3", "toolData": "td2", "idw": "ClassA"},
        {"name": "result4", "toolData": "td2", "idw": "ClassB"},
    ]
    qm_mock = _create_mock_qm(test_data)
    dq = DeleteQueueService(qm=qm_mock)

    # idx=2 でフィルタ(実装上、idxはフィルタ時点で存在するためマッチする)
    model = SearchModel(
        start=0,
        limit=10,
        filter=FilterModel(items=[FilterItem(field="idx", operator="=", value=2)]),
    )
    filtered = await dq.search(model)

    # idx=2 のレコードのみ取得される
    assert len(filtered) == 1
    assert filtered[0]["idx"] == 2
    assert filtered[0]["name"] == "result2"


@pytest.mark.anyio
async def test_search_filter_idx_greater_than():
    """idxをフィルタ条件(大小比較)として指定した場合のテスト

    idx > 2 でフィルタすると、削除キュー処理順が3以降のレコードを取得できる。
    """
    test_data = [
        {"name": "result1", "toolData": "td1", "idw": "ClassA"},
        {"name": "result2", "toolData": "td1", "idw": "ClassB"},
        {"name": "result3", "toolData": "td2", "idw": "ClassA"},
        {"name": "result4", "toolData": "td2", "idw": "ClassB"},
    ]
    qm_mock = _create_mock_qm(test_data)
    dq = DeleteQueueService(qm=qm_mock)

    # idx > 2 でフィルタ
    model = SearchModel(
        start=0,
        limit=10,
        filter=FilterModel(items=[FilterItem(field="idx", operator=">", value=2)]),
    )
    filtered = await dq.search(model)

    # idx が 3, 4 のレコードを取得
    assert len(filtered) == 2
    assert filtered[0]["idx"] == 3
    assert filtered[0]["name"] == "result3"
    assert filtered[1]["idx"] == 4
    assert filtered[1]["name"] == "result4"
