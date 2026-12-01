from io import StringIO

from mbmmi.model import load_model_parameters


def test_load_dwa() -> None:
    model = load_model_parameters(StringIO("ABCC=2,4,5,6\n"))

    assert model.abcc.parameters == "2,4,5,6"
