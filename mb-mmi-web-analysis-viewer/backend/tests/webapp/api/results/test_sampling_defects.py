"""sampling_defects 関数のテスト

sampling_defects内部関数のテストケース。
"""

from unittest.mock import Mock

import pytest
from mbmmi.result.image import MFov
from sqlalchemy import or_, select
from webapp.routers.api.results import Defect_, sampling_defects

from tests.dbutils import create_images

pytestmark = pytest.mark.anyio


def test_sampling_defects_with_mfov_filter(monkeypatch, engine):
    """filter_mfov_compsにmfov_noが含まれている場合"""
    # Mock replace_field_values
    mock_replace = Mock(side_effect=lambda x, y: x)
    monkeypatch.setattr("mbmmi.db.query.replace_field_values", mock_replace)

    create_images(engine)

    with engine.connect() as conn:
        # mfov_no=2のフィルタを含む場合
        filter_mfov_comps = MFov.mfov_no == 2
        defects = sampling_defects(
            conn,
            chip_x=7,
            chip_y=0,
            min_coord_x=0,
            max_coord_x=300000000,
            min_coord_y=0,
            max_coord_y=300000000,
            filter_comps=None,
            filter_mfov_comps=filter_mfov_comps,
            rank=1,
            abnormality_threshold=0,
        )

        # mfov_no=2のdefectのみ取得されることを確認
        assert len(defects) == 3
        for d in defects:
            assert d["mfovno"] == 2


def test_sampling_defects_with_abnormality_filter(monkeypatch, engine):
    """filter_compsにabnormalityが含まれている場合

    テストデータ: chip(7,0)のdefectのabnormality値は 4.44, 5.185, 5.59
    """
    # Mock replace_field_values
    mock_replace = Mock(side_effect=lambda x, y: x)
    monkeypatch.setattr("mbmmi.db.query.replace_field_values", mock_replace)

    create_images(engine)

    with engine.connect() as conn:
        # abnormality >= 5.0 のフィルタを含む場合
        filter_comps = Defect_.abnormality >= 5.0
        defects = sampling_defects(
            conn,
            chip_x=7,
            chip_y=0,
            min_coord_x=0,
            max_coord_x=300000000,
            min_coord_y=0,
            max_coord_y=300000000,
            filter_comps=filter_comps,
            filter_mfov_comps=None,
            rank=1,
            abnormality_threshold=None,
        )

        # abnormality >= 5.0 のdefectが取得されることを確認
        # (abnormality_threshold=10は適用されない)
        # テストデータでは各mfovに abnormality が 5.185 と 5.59 のdefectが2個ずつ
        # 4つのmfovで合計8個
        assert len(defects) == 8
        for d in defects:
            # defectの詳細を取得して確認
            result = conn.execute(
                select(Defect_.abnormality).where(Defect_.defect_id == d["defectId"])
            ).fetchone()
            assert result[0] >= 5.0


def test_sampling_defects_with_abnormality_threshold_only(engine):
    """abnormality_thresholdを使用する場合"""
    create_images(engine)
    with engine.connect() as conn:
        # sfov_noのみのフィルタ(mfov_noとabnormalityは含まない)
        filter_comps = Defect_.sfov_no == 2
        defects = sampling_defects(
            conn,
            chip_x=7,
            chip_y=0,
            min_coord_x=0,
            max_coord_x=300000000,
            min_coord_y=0,
            max_coord_y=300000000,
            filter_comps=filter_comps,
            filter_mfov_comps=None,
            rank=1,
            abnormality_threshold=5.5,
        )

        # sfov_no=2 AND abnormality >= 5.5 AND (座標範囲内のmfov)
        # chip(7,0)のmfov 1-4のうち、sfov=2のdefectで abnormality >= 5.5 は
        # mfov=2: defect 6 (5.59)
        # mfov=4: defect 12 (5.59)
        # 合計2個
        assert len(defects) == 2
        for d in defects:
            assert d["sfovno"] == 2
            result = conn.execute(
                select(Defect_.abnormality).where(Defect_.defect_id == d["defectId"])
            ).fetchone()
            assert result[0] >= 5.5


def test_sampling_defects_with_mfov_and_abnormality_filters(monkeypatch, engine):
    """mFovフィルタとabnormalityフィルタの両方を指定

    filter_mfov_compsとfilter_compsの両方を指定した場合、
    両方の条件を満たすdefectのみが取得されることを確認する。

    テストデータ:
        chip(7,0)には mfov 1-4 があり、各mfovに3つのdefect
        mfov=1,2 で abnormality >= 5.0 のdefectは各mfovに2個ずつ、計4個
    """
    # Mock replace_field_values
    mock_replace = Mock(side_effect=lambda x, y: x)
    monkeypatch.setattr("mbmmi.db.query.replace_field_values", mock_replace)

    create_images(engine)

    with engine.connect() as conn:
        # mfov in (1,2) のフィルタ
        filter_mfov_comps = or_(MFov.mfov_no == 1, MFov.mfov_no == 2)
        # abnormality >= 5.0 のフィルタ
        filter_comps = Defect_.abnormality >= 5.0

        defects = sampling_defects(
            conn,
            chip_x=7,
            chip_y=0,
            min_coord_x=0,
            max_coord_x=300000000,
            min_coord_y=0,
            max_coord_y=300000000,
            filter_comps=filter_comps,
            filter_mfov_comps=filter_mfov_comps,
            rank=1,
            abnormality_threshold=None,  # filter_compsがあるので無視される
        )

        # mfov in (1,2) AND abnormality >= 5.0 の条件を満たすdefect
        # mfov=1: abnormality 5.185, 5.59 (2個)
        # mfov=2: abnormality 5.185, 5.59 (2個)
        # 合計4個
        assert len(defects) == 4
        for d in defects:
            assert d["mfovno"] in (1, 2)
            result = conn.execute(
                select(Defect_.abnormality).where(Defect_.defect_id == d["defectId"])
            ).fetchone()
            assert result[0] >= 5.0
