import pytest
from mbmmi.recipe.design import Design, DesignType, LayerType, Process, Tone
from mbmmi.recipe.design.custom import Category, ManualLayout
from mbmmi.recipe.design.imported import DesignLayer, Layer, LayerOrder


def test_default_imported():
    design = Design()

    assert not design.enabled
    assert design.design_type == DesignType.IMPORTED
    assert design.design_data == ""
    assert design.cell_name == ""
    assert design.offset_x == 0.0
    assert design.offset_y == 0.0
    assert design.design_layer == []
    assert design.manual_layout.model_dump_json() == ManualLayout().model_dump_json()


def test_default_design_dict():
    design = Design()

    assert design.model_dump(by_alias=True) == {
        "enabled": False,
        "designType": DesignType.IMPORTED,
        "designData": "",
        "cellName": "",
        "offsetX": 0.0,
        "offsetY": 0.0,
        "designLayer": [],
        "manualLayout": {
            "tone": Tone.CLEAR,
            "category": Category.HOLE,
            "sizeX": 10,
            "sizeY": 10,
            "pitchX": 25,
            "pitchY": 25,
            "shiftX": 12.5,
            "shiftY": 12.5,
        },
    }


def test_design_layer_dict():
    layer = DesignLayer(
        layerID=1,
        type=LayerType.TARGET,
        tone=Tone.CLEAR,
        process=Process.NORMAL,
        layers=[Layer(layerNo=1, dataType=1, filterDilationX=0, filterDilationY=0)],
    )

    assert layer.model_dump(by_alias=True) == {
        "layerID": 1,
        "type": LayerType.TARGET,
        "tone": Tone.CLEAR,
        "process": Process.NORMAL,
        "layers": [
            {"layerNo": 1, "dataType": 1, "filterDilationX": 0, "filterDilationY": 0}
        ],
    }


@pytest.mark.parametrize(
    ("target", "lower", "lower2", "reference", "expected"),
    [
        (0, 0, 0, 0, []),
        (1, 0, 0, 0, [3]),
        (2, 0, 0, 0, [5]),
        (3, 0, 0, 0, [3, 5]),
        (3, 1, 0, 0, [2, 3, 5]),
        (3, 1, 1, 0, [1, 2, 3, 5]),
        (3, 1, 2, 0, [1, 2, 3, 5]),
        (3, 1, 3, 0, [1, 2, 3, 5]),
        (3, 1, 3, 1, [1, 2, 3, 5, 7]),
    ],
)
def test_layer_order(
    target: int, lower: int, lower2: int, reference: int, expected: list[int]
):
    layer_order = LayerOrder(
        [
            DesignLayer(
                layer_id=1,
                type=LayerType.LOWER2,
                tone=Tone.CLEAR,
                process=Process.NORMAL,
                layers=[
                    Layer(layer_no=1, datatype=2, filterDilationX=0, filterDilationY=0),
                    Layer(layer_no=3, datatype=4, filterDilationX=0, filterDilationY=0),
                ],
            ),
            DesignLayer(
                layer_id=2,
                type=LayerType.LOWER,
                tone=Tone.Dark,
                process=Process.CUTTING,
                layers=[
                    Layer(layer_no=5, datatype=6, filterDilationX=0, filterDilationY=0)
                ],
            ),
            DesignLayer(
                layer_id=3,
                type=LayerType.TARGET,
                tone=Tone.Dark,
                process=Process.CUTTING,
                layers=[
                    Layer(layer_no=7, datatype=8, filterDilationX=0, filterDilationY=0)
                ],
            ),
            DesignLayer(
                layer_id=5,
                type=LayerType.TARGET,
                tone=Tone.Dark,
                process=Process.CUTTING,
                layers=[
                    Layer(layer_no=9, datatype=10, filterDilationX=0, filterDilationY=0)
                ],
            ),
            DesignLayer(
                layer_id=7,
                type=LayerType.REFERENCE,
                tone=Tone.Dark,
                process=Process.CUTTING,
                layers=[
                    Layer(
                        layer_no=11, datatype=12, filterDilationX=0, filterDilationY=0
                    )
                ],
            ),
        ]
    )

    assert layer_order.map_from_order_bits(target, lower, lower2, reference) == expected
