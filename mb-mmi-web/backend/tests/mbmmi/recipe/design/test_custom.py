from mbmmi.recipe.design import Design, DesignType, Tone
from mbmmi.recipe.design.custom import Category, ManualLayout


def test_default_custom():
    design = Design.model_validate({"designType": DesignType.CUSTOM})

    assert not design.enabled
    assert design.design_type == DesignType.CUSTOM
    assert design.design_data == ""
    assert design.cell_name == ""
    assert design.offset_x == 0.0
    assert design.offset_y == 0.0
    assert design.design_layer == []
    assert design.manual_layout.model_dump_json() == ManualLayout().model_dump_json()


def test_default_manual_layout():
    layout = ManualLayout()

    assert layout.category == Category.HOLE
    assert layout.tone == Tone.CLEAR
    assert layout.size_x == 10
    assert layout.size_y == 10
    assert layout.pitch_x == 25
    assert layout.pitch_y == 25
    assert layout.shift_x == 12.5
    assert layout.shift_y == 12.5


def test_v_line_layout():
    layout = ManualLayout.model_validate({"category": Category.V_LINE})

    assert layout.category == Category.V_LINE
    assert layout.tone == Tone.CLEAR
    assert layout.size_x == 10
    assert layout.size_y == 10
    assert layout.pitch_x == 25
    assert layout.pitch_y == 25
    assert layout.shift_x == 12.5
    assert layout.shift_y == 12.5


def test_h_line_layout():
    layout = ManualLayout.model_validate({"category": Category.H_LINE})

    assert layout.category == Category.H_LINE
    assert layout.tone == Tone.CLEAR
    assert layout.size_x == 10
    assert layout.size_y == 10
    assert layout.pitch_x == 25
    assert layout.pitch_y == 25
    assert layout.shift_x == 12.5
    assert layout.shift_y == 12.5
