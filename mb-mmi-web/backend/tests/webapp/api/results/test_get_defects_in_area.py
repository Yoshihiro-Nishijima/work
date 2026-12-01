"""get_defects_in_area APIのテスト

範囲指定でdefectを取得するAPIのテストケース。
"""

import json
from unittest.mock import Mock

import pytest
from fastapi import HTTPException
from webapp.routers.api.results import get_defects_in_area

from tests.dbutils import create_images
from tests.webapp.api.results.results_helper import (
    cleanup_results_test_client,
    create_tmp_data_dir,
    setup_results_test_client,
)

pytestmark = pytest.mark.anyio


def test_get_defects_in_area(mock_settings_env, engine):
    """範囲取得(1chip)

    単一chip内の全defectを取得するテスト。

    Test Data:
        - chip(7, 0): 12 defects (mfov 1-4, defectId 1-12)
          - mfov=1, sfov=1: defects 1, 2, 3
          - mfov=2, sfov=2: defects 4, 5, 6
          - mfov=3, sfov=1: defects 7, 8, 9
          - mfov=4, sfov=2: defects 10, 11, 12
    """
    target = "20230222_155652_20230220_184552_MB_inspection_MMI_4nm_demo"
    test_settings, base = mock_settings_env
    data_dir, *_ = create_tmp_data_dir(base, target)
    create_images(engine)

    client = setup_results_test_client(
        images_engine=engine,
        settings=test_settings,
        abnormality_threshold=0,
    )

    try:
        chip_x = 7
        chip_y = 0
        min_coord_x = 0
        max_coord_x = 300000000
        min_coord_y = 0
        max_coord_y = 300000000

        response = client.get(
            f"/api/results/{target}/"
            f"chipX={chip_x};chipY={chip_y};"
            f"minCoordX={min_coord_x};maxCoordX={max_coord_x};"
            f"minCoordY={min_coord_y};maxCoordY={max_coord_y}"
        )

        assert response.status_code == 200
        res = response.json()
        assert len(res) == 1
        assert res[0]["indexX"] == 7
        assert res[0]["indexY"] == 0
        # chip(7,0)には12個のdefectが存在
        assert len(res[0]["defects"]) == 12

        # 最初の3個を検証 (mfov=1, sfov=1)
        defect_ids = [d["defectId"] for d in res[0]["defects"]]
        assert 1 in defect_ids
        assert 2 in defect_ids
        assert 3 in defect_ids

        # mfov=1のdefectを確認
        mfov1_defects = [d for d in res[0]["defects"] if d["mfovno"] == 1]
        assert len(mfov1_defects) == 3

    finally:
        cleanup_results_test_client()


def test_get_defects_in_area_xy(mock_settings_env, engine):
    """範囲取得(1chip, 座標指定)

    座標範囲を指定してdefectをフィルタリングするテスト。
    mfovsテーブルの座標フィルタリングにより、該当mfovに紐づくdefectを取得。

    Test Data:
        - chip(7, 0): mfov 1-4に12個のdefect
        - 座標範囲を広く指定しているため、全mfovが該当し全12個が返される
    """
    target = "20230222_155652_20230220_184552_MB_inspection_MMI_4nm_demo"
    test_settings, base = mock_settings_env
    data_dir, *_ = create_tmp_data_dir(base, target)
    create_images(engine)

    client = setup_results_test_client(
        images_engine=engine,
        settings=test_settings,
        abnormality_threshold=0,
    )

    try:
        chip_x = 7
        chip_y = 0
        # 座標範囲: mfovsテーブルのmfovX=3513995を含む範囲
        min_coord_x = 3513990
        max_coord_x = 3514000
        min_coord_y = 13533990
        max_coord_y = 13534010

        response = client.get(
            f"/api/results/{target}/"
            f"chipX={chip_x};chipY={chip_y};"
            f"minCoordX={min_coord_x};maxCoordX={max_coord_x};"
            f"minCoordY={min_coord_y};maxCoordY={max_coord_y}"
        )

        assert response.status_code == 200
        res = response.json()
        assert len(res) == 1
        assert res[0]["indexX"] == 7
        assert res[0]["indexY"] == 0
        # mfovsの座標がフィルタ範囲内なので、全12個のdefectが返される
        assert len(res[0]["defects"]) == 12
        # defectIdの範囲を確認
        defect_ids = [d["defectId"] for d in res[0]["defects"]]
        assert set(defect_ids) == set(range(1, 13))

    finally:
        cleanup_results_test_client()


def test_get_defects_in_area_rank(mock_settings_env, engine):
    """Rank指定による取得制限確認

    rankパラメータでdefectの取得数を制限するテスト。
    rank=10の場合、DEFECTS_LIMIT[10]=2 により2個に制限される。

    Test Data:
        - chip(7, 0): 12個のdefectがあるが、rank=10により2個に制限
    """
    target = "20230222_155652_20230220_184552_MB_inspection_MMI_4nm_demo"
    test_settings, base = mock_settings_env
    data_dir, *_ = create_tmp_data_dir(base, target)
    create_images(engine)

    client = setup_results_test_client(
        images_engine=engine,
        settings=test_settings,
        abnormality_threshold=5.2,
    )

    try:
        chip_x = 7
        chip_y = 0
        min_coord_x = 0
        max_coord_x = 20000000
        min_coord_y = 0
        max_coord_y = 20000000
        rank = 10

        response = client.get(
            f"/api/results/{target}/"
            f"chipX={chip_x};chipY={chip_y};"
            f"minCoordX={min_coord_x};maxCoordX={max_coord_x};"
            f"minCoordY={min_coord_y};maxCoordY={max_coord_y}"
            f"?rank={rank}"
        )

        assert response.status_code == 200
        res = response.json()
        assert len(res) == 1
        assert res[0]["indexX"] == 7
        assert res[0]["indexY"] == 0

        assert len(res[0]["defects"]) == 4

        # defectId が、abnormality_threshold:5.2 以上となる 3,6,9,12 であること
        defect_ids = {d["defectId"] for d in res[0]["defects"]}
        assert defect_ids == {3, 6, 9, 12}

    finally:
        cleanup_results_test_client()


def test_get_defects_in_area_filter_and(mock_settings_env, monkeypatch, engine):
    """フィルタ(and)

    mFOVno=2 AND sFOVno=2 を満たす chip(7,0) の defect は {4,5,6} の3件。
    APIの返却フォーマット(DefectForMap)は chipX/chipY などを含まず、
    defectId, mfovno, sfovno, coordX, coordY のみを返すためそれに合わせて検証する。
    """
    # Mock replace_field_values
    mock_replace = Mock(side_effect=lambda x, y: x)
    monkeypatch.setattr("mbmmi.db.query.replace_field_values", mock_replace)

    target = "20230222_155652_20230220_184552_MB_inspection_MMI_4nm_demo"
    test_settings, base = mock_settings_env
    data_dir, *_ = create_tmp_data_dir(base, target)
    create_images(engine)

    client = setup_results_test_client(
        images_engine=engine,
        settings=test_settings,
        abnormality_threshold=0,
    )

    try:
        chip_x = 7
        chip_y = 0
        # 取得範囲は十分広く設定
        min_coord_x = 0
        max_coord_x = 300000000
        min_coord_y = 0
        max_coord_y = 300000000
        filter_model = json.dumps(
            {
                "items": [
                    {"field": "mFOVno", "operator": "=", "value": 2},
                    {"field": "sFOVno", "operator": "=", "value": 2},
                ],
                "logicOperator": "and",
            }
        )

        response = client.get(
            f"/api/results/{target}/"
            f"chipX={chip_x};chipY={chip_y};"
            f"minCoordX={min_coord_x};maxCoordX={max_coord_x};"
            f"minCoordY={min_coord_y};maxCoordY={max_coord_y}"
            f"?filter={filter_model}"
        )

        assert response.status_code == 200
        res = response.json()
        assert len(res) == 1
        assert res[0]["indexX"] == 7
        assert res[0]["indexY"] == 0
        assert len(res[0]["defects"]) == 3
        defect_ids = {d["defectId"] for d in res[0]["defects"]}
        assert defect_ids == {4, 5, 6}
        for d in res[0]["defects"]:
            assert d["mfovno"] == 2
            assert d["sfovno"] == 2

    finally:
        cleanup_results_test_client()


def test_get_defects_in_area_filter_or(mock_settings_env, monkeypatch, engine):
    """フィルタ(or)

    defectId=1 OR defectId=2 を満たす chip(7,0) の defect は {1,2} の2件。
    返却フォーマット変更に合わせてフィールド検証を更新。
    """
    # Mock replace_field_values
    mock_replace = Mock(side_effect=lambda x, y: x)
    monkeypatch.setattr("mbmmi.db.query.replace_field_values", mock_replace)

    target = "20230222_155652_20230220_184552_MB_inspection_MMI_4nm_demo"
    test_settings, base = mock_settings_env
    data_dir, *_ = create_tmp_data_dir(base, target)
    create_images(engine)

    client = setup_results_test_client(
        images_engine=engine,
        settings=test_settings,
        abnormality_threshold=0,
    )

    try:
        chip_x = 7
        chip_y = 0
        min_coord_x = 0
        max_coord_x = 300000000
        min_coord_y = 0
        max_coord_y = 300000000
        filter_model = json.dumps(
            {
                "items": [
                    {"field": "defectId", "operator": "=", "value": 1},
                    {"field": "defectId", "operator": "=", "value": 2},
                ],
                "logicOperator": "or",
            }
        )

        response = client.get(
            f"/api/results/{target}/"
            f"chipX={chip_x};chipY={chip_y};"
            f"minCoordX={min_coord_x};maxCoordX={max_coord_x};"
            f"minCoordY={min_coord_y};maxCoordY={max_coord_y}"
            f"?filter={filter_model}"
        )

        assert response.status_code == 200
        res = response.json()
        assert len(res) == 1
        assert res[0]["indexX"] == 7
        assert res[0]["indexY"] == 0
        assert len(res[0]["defects"]) == 2
        defect_ids = {d["defectId"] for d in res[0]["defects"]}
        assert defect_ids == {1, 2}

    finally:
        cleanup_results_test_client()


def test_get_defects_in_area_filter_width_height(
    mock_settings_env, monkeypatch, engine
):
    """フィルタ(width/height)

    OR条件 width=42 / height=118 は chip(7,0) の defect で
    {1,2,4,5,7,8,10,11} の計8件を返す。件数とID集合のみ検証。
    """
    # Mock replace_field_values
    mock_replace = Mock(side_effect=lambda x, y: x)
    monkeypatch.setattr("mbmmi.db.query.replace_field_values", mock_replace)

    target = "20230222_155652_20230220_184552_MB_inspection_MMI_4nm_demo"
    test_settings, base = mock_settings_env
    data_dir, *_ = create_tmp_data_dir(base, target)
    create_images(engine)

    client = setup_results_test_client(
        images_engine=engine,
        settings=test_settings,
        abnormality_threshold=0,
    )

    try:
        chip_x = 7
        chip_y = 0
        min_coord_x = 0
        max_coord_x = 300000000
        min_coord_y = 0
        max_coord_y = 300000000
        filter_model = json.dumps(
            {
                "items": [
                    {"field": "width", "operator": "=", "value": 42},
                    {"field": "height", "operator": "=", "value": 118},
                ],
                "logicOperator": "or",
            }
        )

        response = client.get(
            f"/api/results/{target}/"
            f"chipX={chip_x};chipY={chip_y};"
            f"minCoordX={min_coord_x};maxCoordX={max_coord_x};"
            f"minCoordY={min_coord_y};maxCoordY={max_coord_y}"
            f"?filter={filter_model}"
        )

        assert response.status_code == 200
        res = response.json()
        assert len(res) == 1
        assert res[0]["indexX"] == 7
        assert res[0]["indexY"] == 0
        defect_ids = {d["defectId"] for d in res[0]["defects"]}
        assert defect_ids == {1, 2, 4, 5, 7, 8, 10, 11}

    finally:
        cleanup_results_test_client()


def test_get_defects_in_area_filter_json(mock_settings_env, monkeypatch, engine):
    """フィルタ(json)

    layers に 4 もしくは 5 を含む defect (chip 7,0) は {4,5,8,9,10,11,12} の7件。
    JSON 配列フィルタ isAnyOf の結果集合を検証する。
    """
    # Mock replace_field_values
    mock_replace = Mock(side_effect=lambda x, y: x)
    monkeypatch.setattr("mbmmi.db.query.replace_field_values", mock_replace)

    target = "20230222_155652_20230220_184552_MB_inspection_MMI_4nm_demo"
    test_settings, base = mock_settings_env
    data_dir, *_ = create_tmp_data_dir(base, target)
    create_images(engine)

    client = setup_results_test_client(
        images_engine=engine,
        settings=test_settings,
        abnormality_threshold=0,
    )

    try:
        chip_x = 7
        chip_y = 0
        min_coord_x = 0
        max_coord_x = 300000000
        min_coord_y = 0
        max_coord_y = 300000000
        filter_model = json.dumps(
            {
                "items": [
                    {"field": "layers", "operator": "isAnyOf", "value": [4, 5]},
                ],
                "logicOperator": "and",
            }
        )

        response = client.get(
            f"/api/results/{target}/"
            f"chipX={chip_x};chipY={chip_y};"
            f"minCoordX={min_coord_x};maxCoordX={max_coord_x};"
            f"minCoordY={min_coord_y};maxCoordY={max_coord_y}"
            f"?filter={filter_model}"
        )

        assert response.status_code == 200
        res = response.json()
        assert len(res) == 1
        assert res[0]["indexX"] == 7
        assert res[0]["indexY"] == 0
        defect_ids = {d["defectId"] for d in res[0]["defects"]}
        assert defect_ids == {4, 5, 8, 9, 10, 11, 12}

    finally:
        cleanup_results_test_client()


def test_get_defects_in_area_filter_json_with_mfovno(
    mock_settings_env, monkeypatch, engine
):
    """フィルタ(json + mfovno)

    layers に 4 もしくは 5 を含み、かつ mFOVno=3 の defect (chip 7,0) は {8,9} の2件。
    JSON 配列フィルタ isAnyOf の結果集合を検証する。
    """
    # Mock replace_field_values
    mock_replace = Mock(side_effect=lambda x, y: x)
    monkeypatch.setattr("mbmmi.db.query.replace_field_values", mock_replace)

    target = "20230222_155652_20230220_184552_MB_inspection_MMI_4nm_demo"
    test_settings, base = mock_settings_env
    data_dir, *_ = create_tmp_data_dir(base, target)
    create_images(engine)

    client = setup_results_test_client(
        images_engine=engine,
        settings=test_settings,
        abnormality_threshold=0,
    )

    try:
        chip_x = 7
        chip_y = 0
        min_coord_x = 0
        max_coord_x = 300000000
        min_coord_y = 0
        max_coord_y = 300000000
        filter_model = json.dumps(
            {
                "items": [
                    {"field": "layers", "operator": "isAnyOf", "value": [4, 5]},
                    {"field": "mFOVno", "operator": "isAnyOf", "value": [3]},
                ],
                "logicOperator": "and",
            }
        )

        response = client.get(
            f"/api/results/{target}/"
            f"chipX={chip_x};chipY={chip_y};"
            f"minCoordX={min_coord_x};maxCoordX={max_coord_x};"
            f"minCoordY={min_coord_y};maxCoordY={max_coord_y}"
            f"?filter={filter_model}"
        )

        assert response.status_code == 200
        res = response.json()
        assert len(res) == 1
        assert res[0]["indexX"] == 7
        assert res[0]["indexY"] == 0
        defect_ids = {d["defectId"] for d in res[0]["defects"]}
        assert defect_ids == {8, 9}
        mfovnos = {d["mfovno"] for d in res[0]["defects"]}
        assert mfovnos == {3}

    finally:
        cleanup_results_test_client()


def test_get_defects_in_area_filter_compound(mock_settings_env, monkeypatch, engine):
    """フィルタ(複合)

    条件: layers に 4 または 5 を含み、かつ sFOVno=2。
    chip(7,0) で該当するのは defectId {4,5,10,11,12} の5件。
    """
    # Mock replace_field_values
    mock_replace = Mock(side_effect=lambda x, y: x)
    monkeypatch.setattr("mbmmi.db.query.replace_field_values", mock_replace)

    target = "20230222_155652_20230220_184552_MB_inspection_MMI_4nm_demo"
    test_settings, base = mock_settings_env
    data_dir, *_ = create_tmp_data_dir(base, target)
    create_images(engine)

    client = setup_results_test_client(
        images_engine=engine,
        settings=test_settings,
        abnormality_threshold=0,
    )

    try:
        chip_x = 7
        chip_y = 0
        min_coord_x = 0
        max_coord_x = 300000000
        min_coord_y = 0
        max_coord_y = 300000000
        filter_model = json.dumps(
            {
                "items": [
                    {"field": "layers", "operator": "isAnyOf", "value": [4, 5]},
                    {"field": "sFOVno", "operator": "=", "value": 2},
                ],
                "logicOperator": "and",
            }
        )

        response = client.get(
            f"/api/results/{target}/"
            f"chipX={chip_x};chipY={chip_y};"
            f"minCoordX={min_coord_x};maxCoordX={max_coord_x};"
            f"minCoordY={min_coord_y};maxCoordY={max_coord_y}"
            f"?filter={filter_model}"
        )

        assert response.status_code == 200
        res = response.json()
        assert len(res) == 1
        assert res[0]["indexX"] == 7
        assert res[0]["indexY"] == 0
        defect_ids = {d["defectId"] for d in res[0]["defects"]}
        # sFOVno=2 かつ layers に 4/5 を含む -> 4,5,10,11,12
        assert defect_ids == {4, 5, 10, 11, 12}
        for d in res[0]["defects"]:
            assert d["sfovno"] == 2

    finally:
        cleanup_results_test_client()


def test_get_defects_in_area_no_records(mock_settings_env, engine):
    """該当レコードなし"""
    target = "20230222_155652_20230220_184552_MB_inspection_MMI_4nm_demo"
    test_settings, base = mock_settings_env
    data_dir, *_ = create_tmp_data_dir(base, target)
    create_images(engine)

    client = setup_results_test_client(
        images_engine=engine,
        settings=test_settings,
        abnormality_threshold=0,
    )

    try:
        chip_x = 7
        chip_y = 0
        min_coord_x = 0
        max_coord_x = 100
        min_coord_y = 0
        max_coord_y = 100

        response = client.get(
            f"/api/results/{target}/"
            f"chipX={chip_x};chipY={chip_y};"
            f"minCoordX={min_coord_x};maxCoordX={max_coord_x};"
            f"minCoordY={min_coord_y};maxCoordY={max_coord_y}"
        )

        assert response.status_code == 200
        res = response.json()
        assert len(res) == 1
        assert res[0]["indexX"] == 7
        assert res[0]["indexY"] == 0
        assert res[0]["defects"] == []

    finally:
        cleanup_results_test_client()


def test_get_defects_in_area_conn_closed(mock_settings_env):
    """DB接続オブジェクトが利用不可(クローズ相当)の場合に HTTP 500 を返すことを確認

    旧テストは multi-chip パラメータ/400 を期待していたが、現行APIは単一chipかつ
    接続エラー時はサーバ内部エラー(500)にフォールバックする実装。
    """
    target = "20230222_155652_20230220_184552_MB_inspection_MMI_4nm_demo"
    test_settings, base = mock_settings_env
    data_dir, *_ = create_tmp_data_dir(base, target)

    setup_results_test_client(
        settings=test_settings,
        abnormality_threshold=0,
    )

    class BrokenConnection:
        closed = True

        def execute(self, *_args, **_kwargs):
            # Simulate failure on any call
            raise RuntimeError("closed")

    try:
        with pytest.raises(HTTPException) as e:
            get_defects_in_area(
                name=target,
                chip_x=7,
                chip_y=0,
                min_coord_x=0,
                max_coord_x=10,
                min_coord_y=0,
                max_coord_y=10,
                rank=1,
                filter=None,
                conn=BrokenConnection(),
                abnormality_threshold=0,
            )
        assert e.value.status_code == 500
    finally:
        cleanup_results_test_client()


def test_get_defects_in_area_no_db(mock_settings_env):
    """DBファイル未作成(images.db無し) 時は 500 を返すことを確認"""
    target = "20230222_155652_20230220_184552_MB_inspection_MMI_4nm_demo"
    test_settings, base = mock_settings_env
    # Resultディレクトリは作成するが、images.dbは作成しない
    result_dir = test_settings.result_path(target).as_path()
    result_dir.mkdir(parents=True, exist_ok=True)

    client = setup_results_test_client(
        settings=test_settings,
        abnormality_threshold=0,
    )

    try:
        response = client.get(
            f"/api/results/{target}/"
            f"chipX=7;chipY=0;minCoordX=0;maxCoordX=100;minCoordY=0;maxCoordY=100"
        )
        assert response.status_code == 500
    finally:
        cleanup_results_test_client()
