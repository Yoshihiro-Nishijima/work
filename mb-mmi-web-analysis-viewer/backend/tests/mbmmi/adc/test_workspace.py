import os
import time
from importlib import resources
from os import fspath, makedirs, mkdir, symlink

import anyio
import polars as pl
import pytest
from anyio import to_thread
from mbmmi.adc import ADCPath
from mbmmi.adc.features import SFOV_DEFECT_FEATURES_SCHEMA
from mbmmi.adc.workspace import (
    ADC_WORKSPACE_PREFIX,
    DefectAnnotationPage,
    DefectFeaturesQuery,
    annotate_defects,
    clean_adc_workspaces,
    create_adc_input_files,
    create_adc_workspace,
    find_page,
    save_annotation_csv,
)
from mbmmi.result import ResultPath

# noinspection SpellCheckingInspection
pytestmark = pytest.mark.anyio


def test_create_adc_workspace(tmp_path):
    id_ = create_adc_workspace(tmp_path, tmp_path)
    workspace = tmp_path / f"{ADC_WORKSPACE_PREFIX}{id_}"

    assert workspace.is_dir()
    assert (workspace / "result").readlink() == tmp_path


def test_create_adc_workspace_id_regeneration(tmp_path, monkeypatch):
    # 先に衝突するIDのディレクトリを作成
    colliding_id = "collision"
    unique_id = "unique"
    (tmp_path / f"{ADC_WORKSPACE_PREFIX}{colliding_id}").mkdir()

    # token_urlsafe をモック化して、最初は衝突ID、次にユニークIDを返す
    ids = [colliding_id, unique_id]

    def fake_token_urlsafe():
        return ids.pop(0)

    monkeypatch.setattr("mbmmi.adc.workspace.token_urlsafe", fake_token_urlsafe)

    # 実行すると最初の試行は衝突、次の試行でユニークIDが選ばれる
    id_ = create_adc_workspace(tmp_path, tmp_path)
    assert id_ == unique_id

    workspace = tmp_path / f"{ADC_WORKSPACE_PREFIX}{id_}"
    assert workspace.is_dir()
    assert (workspace / "result").readlink() == tmp_path


def test_create_adc_workspace_id_exhaustion(tmp_path, monkeypatch):
    # 常に同じIDを返して、5回試行後に失敗することを確認
    colliding_id = "collision"
    (tmp_path / f"{ADC_WORKSPACE_PREFIX}{colliding_id}").mkdir()

    monkeypatch.setattr("mbmmi.adc.workspace.token_urlsafe", lambda: colliding_id)

    with pytest.raises(FileExistsError):
        create_adc_workspace(tmp_path, tmp_path)


class TestCreateADCInputFiles:
    def test_copy(self, tmp_path):
        mkdir(result_dir := tmp_path / "result")
        mkdir(result_adc := ADCPath(result_dir / "ADC"))

        features = pl.DataFrame({"idx": [1, 2, 3]}, schema={"idx": pl.UInt8})
        features.write_ipc_stream(
            result_adc.defect_features(".arrows"), compression="zstd"
        )
        result_adc.annotation(".csv").write_bytes(b"0\n1\n")

        workspace = ADCPath(tmp_path)
        assert create_adc_input_files(workspace) is False
        assert pl.read_ipc(workspace.defect_features(), memory_map=True).equals(
            features
        )
        assert workspace.annotation().read_bytes() == bytes([0, 1, 0])

    def test_concat(self, tmp_path):
        mkdir(result_dir := ResultPath(tmp_path / "result"))

        csvfile = result_dir.defect_features_csv(1, 1)
        makedirs(csvfile.parent)
        symlink(str(resources.files(__package__) / "DefectFeas.csv"), csvfile)
        pl.DataFrame(
            [(1, 1, 1)],
            schema={"defectId": pl.UInt32, "mFOVno": pl.UInt32, "sFOVno": pl.UInt8},
            orient="row",
        ).write_database(
            "defects", f"sqlite:///{result_dir.images_db()}", engine="adbc"
        )

        workspace = ADCPath(tmp_path)
        assert create_adc_input_files(workspace) is True
        assert (
            pl.read_ipc(workspace.defect_features(), memory_map=True)
            .select_seq(pl.exclude("id", "iid"))
            .equals(
                pl.read_csv(
                    fspath(csvfile),
                    has_header=False,
                    schema=SFOV_DEFECT_FEATURES_SCHEMA,
                )
            )
        )
        assert workspace.annotation().read_bytes() == bytes([0])


@pytest.mark.parametrize(
    ("params", "expected"),
    [
        ({}, "?page=1"),
        ({"sort_key": "abnormality"}, "?page=1&sort_key=abnormality"),
        ({"sort_ascending": "on"}, "?page=1&sort_ascending=on"),
        ({"user_annotation": "any"}, "?page=1&xlabel=any"),
        ({"auto_classification": "7"}, "?page=1&ylabel=7"),
        ({"categories": [1, 2, 5]}, "?page=1&category=1&category=2&category=5"),
    ],
)
def test_defect_features_query_page_link(params, expected):
    assert DefectFeaturesQuery(**params).page_link(1) == expected


def test_find_page(tmp_path):
    workspace = ADCPath(tmp_path)

    workspace.annotation().write_bytes(bytes([1, 2, 1, 0, 1]))
    pl.DataFrame(
        [
            [1, 1, 1, 1, 1],
            [1, 2, 3, 4, 5],
            [1, 1, 1, 1, 1],
            [7, 7, 7, 7, 7],
            [10, 10, 10, 10, 10],
        ],
        schema={
            "id": pl.UInt32,
            "iid": pl.UInt8,
            "idx": pl.UInt8,
            "cog_x": pl.Float64,
            "cog_y": pl.Float64,
        },
    ).write_ipc(workspace.defect_features(), compression="uncompressed")

    page = find_page(
        workspace,
        DefectFeaturesQuery(
            page=0,
            sort_key="index",
            sort_ascending="off",
            categories=[1, 2],
            user_annotation="1",
            auto_classification="none",
        ),
        data_per_page=1,
    )

    assert page.num_pages == 3
    assert page.no == 0
    assert page.links == range(3)
    assert list(page.user_annotations) == [0, 1, 2]
    assert list(page.auto_classifications) == []
    assert list(page.iter_defects()) == [
        DefectAnnotationPage.Defect(
            index=5,
            mfov_no=1,
            sfov_no=5,
            defect_no=2,
            cog_x=7.0,
            cog_y=10.0,
            category=1,
        )
    ]
    assert next(page.iter_defects()).image("name") == "/results/name/1/5-2-defect.png"


def test_annotate_defects(tmp_path):
    workspace = ADCPath(tmp_path)
    workspace.annotation().write_bytes(bytes([0, 0, 0]))

    annotate_defects(workspace, [[1, 1, 99], (3, 2)])

    assert workspace.annotation().read_bytes() == bytes([1, 0, 2])


def test_save_annotation_csv(tmp_path):
    workspace = ADCPath(tmp_path)
    workspace.annotation().write_bytes(bytes([1, 0, 2]))

    save_annotation_csv(workspace, csvfile := workspace.annotation(".csv"))

    assert csvfile.read_text() == "1\n0\n2\n"


async def test_clean_adc_workspaces(tmp_path):
    a = anyio.Path(tmp_path, ADC_WORKSPACE_PREFIX + "a")
    b = anyio.Path(tmp_path, ADC_WORKSPACE_PREFIX + "b")

    await a.mkdir()
    await b.mkdir()

    now = time.time()
    await to_thread.run_sync(os.utime, a, (now, now - 24 * 60 * 59))
    await to_thread.run_sync(os.utime, b, (now, now - 24 * 60 * 61))

    await clean_adc_workspaces(tmp_path, keep_days=1)
    assert await a.exists()
    assert not await b.exists()

    await clean_adc_workspaces(tmp_path, keep_days=None)
    assert not await a.exists()
