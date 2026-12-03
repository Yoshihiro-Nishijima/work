from anyio import run_process
from fastapi.testclient import TestClient
from mbmmi.recipe import Common
from mbmmi.recipe.design import DesignLayer, Imported, LayerType, Process, Tone
from mbmmi.recipe.design.imported import Layer
from mbmmi.result.testrun import TESTRunPath
from orjson import dumps
from webapp.dependencies import get_test_run_path
from webapp.main import app
from webapp.routers.api.test_run import RefType, submit
from webapp.routers.api.test_run import init as init_test_run

client = TestClient(app)


async def run_echo():
    return await run_process(["echo", "test217"])


def test_init():
    app.dependency_overrides[init_test_run] = run_echo

    try:
        response = client.post(
            "/api/test-run/20221116_153000_yama_Unique001_matching/1-1"
        )
    finally:
        app.dependency_overrides = {}

    assert response.status_code == 200
    assert response.text == "test217"


def test_submit():
    app.dependency_overrides[submit] = run_echo

    try:
        response = client.post(
            "/api/test-run/20221116_153000_yama_Unique001_matching/test217/submit"
        )
    finally:
        app.dependency_overrides = {}

    assert response.status_code == 200
    assert not response.content


def test_get_defects(tmp_path):
    test_run_dir = tmp_path / "test-run" / "id"
    test_run_dir.mkdir(parents=True)

    (test_run_dir / "result.json").write_bytes(
        dumps(
            {
                "adr": {
                    "defectNum": 1,
                    "defectColumns": [
                        "PixelSub",
                        "Area",
                        "TopLeft",
                        "BottomRight",
                        "Cog",
                        "CogNm",
                        "DCogNm",
                        "WPixelSub",
                        "WArea",
                        "Abnormality",
                        "Gray",
                        "GrayDiff",
                        "LayerTar",
                        "LayerLow",
                        "LayerLow2",
                        "LayerRef",
                        "Width",
                        "Height",
                        "CaugthBy",
                    ],
                    "defects": [
                        [
                            0,
                            0,
                            [0, 0],
                            [0, 0],
                            [0.0, 0.0],
                            [0.0, 0.0],
                            [0.0, 0.0],
                            0,
                            0,
                            0.0,
                            0,
                            0,
                            0,
                            0,
                            1,
                            0,
                            0.0,
                            0.0,
                            1,
                        ],
                    ],
                }
            }
        )
    )

    recipe_dir = tmp_path / "recipe"
    recipe_dir.mkdir()

    (recipe_dir / "mmi_common_param.json").write_text(
        Common(
            job_type="Trainable D2DB",
            design=Imported(
                design_data="A",
                design_layer=[
                    DesignLayer(
                        layer_id=5,
                        type=LayerType.LOWER2,
                        tone=Tone.CLEAR,
                        process=Process.NORMAL,
                        layers=[
                            Layer(
                                layer_no=1,
                                datatype=2,
                                filterDilationX=0,
                                filterDilationY=0,
                            )
                        ],
                    )
                ],
            ),
        ).model_dump_json()
    )

    app.dependency_overrides[get_test_run_path] = lambda: TESTRunPath(tmp_path, "id")

    try:
        response = client.get("/api/test-run/result/id/defects")
    finally:
        app.dependency_overrides = {}

    defects = response.json()

    assert defects["total"] == 1
    assert defects["total"] == len(defects["defects"])
    assert defects["defects"][0] == {
        "defectNo": 1,
        "topLeftX": 0,
        "topLeftY": 0,
        "bottomRightX": 0,
        "bottomRightY": 0,
        "abnormality": 0.0,
        "defectClass": 0,
        "gray": 0,
        "grayDiff": 0,
        "layers": [5],
        "width": 0.0,
        "height": 0.0,
        "caughtBy": 1,
    }


def test_get_summary(tmp_path):
    test_run_dir = tmp_path / "test-run" / "id"
    test_run_dir.mkdir(parents=True)

    (test_run_dir / "result.json").write_text('{"adr": {"defectNum": 1}}')
    (tmp_path / "record.json").write_text(
        '{"defectDensity": 2.0, "tooldata": "tool", "class": "cls", "defectCount": 1}'
    )

    app.dependency_overrides[get_test_run_path] = lambda: TESTRunPath(tmp_path, "id")

    try:
        response = client.get("/api/test-run/result/id/summary")
    finally:
        app.dependency_overrides = {}

    assert response.json() == [
        {"column": "Defects", "data": 1},
        {"column": "Density", "data": "2.0 / mm²"},
    ]


# get_reference_offset 成功
def test_get_reference_offset(tmp_path):
    name = "test"
    test_run_id = "1"
    ref_type = RefType.ref1

    json_path = tmp_path / f"test-run/{test_run_id}/result.json"
    json_path.parent.mkdir(parents=True, exist_ok=True)
    json_path.write_bytes(b'{ "adr": { "shift": [100, 200],"shift2": [300, 400] } }')

    app.dependency_overrides[get_test_run_path] = lambda: TESTRunPath(
        tmp_path, test_run_id
    )

    try:
        # 正常応答(ref1)
        response = client.get(f"/api/test-run/{name}/{test_run_id}/{ref_type}/offset")
        assert response.status_code == 200
        # オフセットが取得できること
        res = response.json()
        assert res["x"] == 100
        assert res["y"] == 200

        # 正常応答(ref2)
        ref_type = RefType.ref2
        response = client.get(f"/api/test-run/{name}/{test_run_id}/{ref_type}/offset")
        assert response.status_code == 200
        # オフセットが取得できること
        res = response.json()
        assert res["x"] == 300
        assert res["y"] == 400

    finally:
        app.dependency_overrides = {}


# get_reference_offset 成功(ADR情報なし)
def test_get_reference_offset_no_adr(tmp_path):
    name = "test"
    test_run_id = "1"
    ref_type = RefType.ref1

    json_path = tmp_path / f"test-run/{test_run_id}/result.json"
    json_path.parent.mkdir(parents=True, exist_ok=True)
    json_path.write_bytes(b'{ "test": { "shift": [100, 200],"shift2": [300, 400] } }')

    app.dependency_overrides[get_test_run_path] = lambda: TESTRunPath(
        tmp_path, test_run_id
    )

    try:
        # 正常応答
        response = client.get(f"/api/test-run/{name}/{test_run_id}/{ref_type}/offset")
        assert response.status_code == 200
        # デフォルトのオフセットが取得できること
        res = response.json()
        assert res["x"] == 0
        assert res["y"] == 0

    finally:
        app.dependency_overrides = {}


# get_reference_offset 成功(Shift情報なし)
def test_get_reference_offset_no_shift(tmp_path):
    name = "test"
    test_run_id = "1"
    ref_type = RefType.ref1

    json_path = tmp_path / f"test-run/{test_run_id}/result.json"
    json_path.parent.mkdir(parents=True, exist_ok=True)
    json_path.write_bytes(b'{ "adr": { "shift2": [300, 400] } }')

    app.dependency_overrides[get_test_run_path] = lambda: TESTRunPath(
        tmp_path, test_run_id
    )

    try:
        # 正常応答
        response = client.get(f"/api/test-run/{name}/{test_run_id}/{ref_type}/offset")
        assert response.status_code == 200
        # デフォルトのオフセットが取得できること
        res = response.json()
        assert res["x"] == 0
        assert res["y"] == 0

    finally:
        app.dependency_overrides = {}


# get_reference_offset  失敗(ImageType不正)
def test_get_reference_offset_invalid_ref_type():
    name = "test"
    test_run_id = "1"
    ref_type = "testref"

    try:
        response = client.get(f"/api/test-run/{name}/{test_run_id}/{ref_type}/offset")
    finally:
        app.dependency_overrides = {}

    # 不正リクエスト応答
    assert response.status_code == 422
