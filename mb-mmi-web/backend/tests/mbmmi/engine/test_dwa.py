from mbmmi.engine import load_dwa
from six import StringIO


def test_load_dwa() -> None:
    dwa = load_dwa(
        StringIO("""\
[Common]
IImagePath=tool/0000001/001.bmp
ABCC=2,4,5,6

[ADR]
IRefImgPath=tooldata/0000003/001.bmp
IRefImgPath2=tooldata/0000002/001.bmp
IModelPrmFilePath=result/Model/D2D/a/model_prm.txt
""")
    )

    assert dwa.input_image_path == "tool/0000001/001.bmp"
    assert dwa.reference_image_path1 == "tooldata/0000003/001.bmp"
    assert dwa.reference_image_path2 == "tooldata/0000002/001.bmp"
    assert dwa.model_parameters_file_path == "result/Model/D2D/a/model_prm.txt"
    assert dwa.abcc.parameters == "2,4,5,6"
