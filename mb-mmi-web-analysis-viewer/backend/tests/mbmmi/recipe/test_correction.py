import pytest
from mbmmi.recipe import Correction
from mbmmi.recipe.common import Common, JobType
from pydantic import ValidationError


def test_default_correction():
    cor = Correction.model_validate({})

    assert cor.mag_x == 1
    assert cor.mag_y == 1
    assert cor.rotation == 0


def test_default_correction_dict():
    cor = Correction.model_validate({})

    assert cor.model_dump(by_alias=True) == {
        "correctionMagX": 1,
        "correctionMagY": 1,
        "correctionRotation": 0,
        "digitalABCC": {
            "enabled": False,
            "method": "Deep Curve Estimation",
            "percentileThreshold": 0,
            "downscalingFactor": 8,
            "contrastGain": 1.5,
            "brightnessBias": 0,
            "shadows": 0,
            "midtones": 128,
            "highlights": 255,
        },
    }


def test_camera():
    # ValidationErrorが発生しないこと
    try:
        Correction.model_validate(
            {"digitalABCC": {"enabled": True, "method": None}},
            context={
                "common": Common(
                    job_type=JobType.CAMERA,
                )
            },
        )
    except ValidationError as e:
        pytest.fail(f"ValidationError was raised unexpectedly: {e}")


def test_d2d():
    # digitalABCC.enabled=Falseの場合、ValidationErrorが発生しないこと
    try:
        Correction.model_validate(
            {"digitalABCC": {"enabled": False, "method": None}},
            context={
                "common": Common(
                    job_type=JobType.D2D,
                )
            },
        )
    except ValidationError as e:
        pytest.fail(f"ValidationError was raised unexpectedly: {e}")

    # digitalABCC.enabled=Trueの場合、ValidationErrorが発生すること
    with pytest.raises(ValidationError) as e:
        Correction.model_validate(
            {"digitalABCC": {"enabled": True, "method": None}},
            context={
                "common": Common(
                    job_type=JobType.D2D,
                )
            },
        )
    errors = e.value.errors()
    assert len(errors) == 1
    assert any(e["loc"] == ("digitalABCC",) for e in errors)
