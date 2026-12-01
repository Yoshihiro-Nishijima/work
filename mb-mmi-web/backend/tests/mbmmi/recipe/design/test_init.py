import pytest
from mbmmi.recipe.design import Design
from mbmmi.recipe.design.enum import DesignType, LayerType, Process, Tone
from mbmmi.recipe.design.imported import DesignLayer, Layer
from pydantic import ValidationError

MAX_TYPE_LAYER_COUNT = 10


def make_layer(layer_no, data_type):
    return Layer(
        layer_no=layer_no, datatype=data_type, filterDilationX=1, filterDilationY=1
    )


def make_design_layer(layer_id, type_, process, layers):
    return DesignLayer(
        layerID=layer_id, type=type_, tone=Tone.CLEAR, process=process, layers=layers
    )


def test_layer_type_count_exceeds_limit():
    layers = [
        make_design_layer(i, LayerType.TARGET, Process.NORMAL, [make_layer(i, 1)])
        for i in range(MAX_TYPE_LAYER_COUNT)
    ]
    with pytest.raises(ValidationError) as e:
        Design.model_validate(
            Design(designType=DesignType.IMPORTED, designLayer=layers)
        )

    errors = e.value.errors()
    assert len(errors) == 1
    print(errors)
    assert any(
        e["loc"]
        == (
            "Imported",
            "designLayer",
        )
        for e in errors
    )
    assert any("Too many layers of type" in e["msg"] for e in errors)


def test_duplicate_layerno_datatype():
    layers = [
        make_design_layer(1, LayerType.TARGET, Process.NORMAL, [make_layer(1, 1)]),
        make_design_layer(2, LayerType.TARGET, Process.NORMAL, [make_layer(1, 1)]),
        make_design_layer(3, LayerType.TARGET, Process.NORMAL, [make_layer(1, 1)]),
    ]
    with pytest.raises(ValidationError) as e:
        Design.model_validate(
            Design(designType=DesignType.IMPORTED, designLayer=layers)
        )
    errors = e.value.errors()
    assert len(errors) == 2
    print(errors)
    assert any(e["loc"] == ("Imported", "designLayer", 1, "layers", 0) for e in errors)
    assert any(e["loc"] == ("Imported", "designLayer", 2, "layers", 0) for e in errors)
    assert any("Duplicate LayerNo/DataType combination" in e["msg"] for e in errors)


def test_first_layer_process_not_normal():
    layers = [
        make_design_layer(2, LayerType.TARGET, Process.CUTTING, [make_layer(1, 1)]),
        make_design_layer(1, LayerType.TARGET, Process.NORMAL, [make_layer(2, 2)]),
    ]
    with pytest.raises(ValidationError) as e:
        Design.model_validate(
            Design(designType=DesignType.IMPORTED, designLayer=layers)
        )
    errors = e.value.errors()
    assert len(errors) == 1
    print(errors)
    assert any(e["loc"] == ("Imported", "designLayer", 0) for e in errors)
    assert any("must have Process=Normal" in e["msg"] for e in errors)


def test_valid_design_layers():
    layers = [
        make_design_layer(1, LayerType.TARGET, Process.NORMAL, [make_layer(1, 1)]),
        make_design_layer(2, LayerType.TARGET, Process.CUTTING, [make_layer(2, 2)]),
    ]
    try:
        Design.model_validate(
            Design(designType=DesignType.IMPORTED, designLayer=layers)
        )
    except ValidationError as e:
        pytest.fail(f"Unexpected exception {e.json()}")
