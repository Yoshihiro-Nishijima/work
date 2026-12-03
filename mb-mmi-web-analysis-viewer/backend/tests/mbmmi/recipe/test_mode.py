import pytest
from mbmmi.recipe import Common, Correction, DesignMatching, Inspection, Mode
from mbmmi.recipe.common import JobType
from mbmmi.recipe.design import Design
from pydantic import ValidationError


def test_default_mode():
    mode = Mode.model_validate({})

    assert mode.fileid == "MB-MMI-Mode"
    assert mode.version == 1
    assert mode.revision == 1
    assert mode.matching.model_dump_json() == DesignMatching().model_dump_json()
    assert mode.inspection.model_dump_json() == Inspection().model_dump_json()
    assert (
        mode.correction.model_dump_json()
        == Correction.model_validate({}).model_dump_json()
    )


def test_overwrite_version_and_revision():
    mode = Mode.model_validate({"version": 2000, "revision": 5000})

    assert mode.version == 1
    assert mode.revision == 1


invalid_mode = {
    "matching": {"matchingMethod": None},
    "inspection": {"detection": {"threshold": "abc"}},
    "adc": {"enabled": None},
    "correction": {"correctionRotation": 200},
}


def test_camera():
    # matching,inspection,adc,correctionでValidationErrorが発生しないこと
    try:
        Mode.model_validate(
            invalid_mode,
            context={"common": Common(job_type=JobType.CAMERA)},
        )
    except ValidationError as e:
        pytest.fail(f"ValidationError was raised unexpectedly: {e}")


def test_matching():
    # matching,correctionでValidationErrorが発生すること
    with pytest.raises(ValidationError) as e:
        Mode.model_validate(
            invalid_mode,
            context={"common": Common(job_type=JobType.MATCHING)},
        )

    errors = e.value.errors()
    assert len(errors) == 2
    assert any(e["loc"] == ("matching",) for e in errors)
    assert any(e["loc"] == ("correction", "correctionRotation") for e in errors)


def test_trainable_d2db():
    # matching,inspection,adc,correctionでValidationErrorが発生すること
    with pytest.raises(ValidationError) as e:
        Mode.model_validate(
            invalid_mode,
            context={"common": Common(job_type=JobType.TRAINABLE_D2DB)},
        )

    errors = e.value.errors()
    assert len(errors) == 4
    assert any(e["loc"] == ("matching",) for e in errors)
    assert any(e["loc"] == ("inspection", "detection", "threshold") for e in errors)
    assert any(e["loc"] == ("adc", "enabled") for e in errors)
    assert any(e["loc"] == ("correction", "correctionRotation") for e in errors)


def test_d2d():
    # matching(design=True),inspection,adc,correctionでValidationErrorが発生すること
    with pytest.raises(ValidationError) as e:
        Mode.model_validate(
            invalid_mode,
            context={
                "common": Common(
                    job_type=JobType.D2D,
                    design=Design(enabled=True, designType="Imported"),
                )
            },
        )

    errors = e.value.errors()
    assert len(errors) == 4
    assert any(e["loc"] == ("matching",) for e in errors)
    assert any(e["loc"] == ("inspection", "detection", "threshold") for e in errors)
    assert any(e["loc"] == ("adc", "enabled") for e in errors)
    assert any(e["loc"] == ("correction", "correctionRotation") for e in errors)

    # matching(design=False)でValidationErrorが発生しないこと
    try:
        Mode.model_validate(
            {"matching": {"matchingMethod": None}},
            context={
                "common": Common(
                    job_type=JobType.D2D,
                    design=Design(enabled=False, designType="Imported"),
                )
            },
        )
    except ValidationError as e:
        pytest.fail(f"ValidationError was raised unexpectedly: {e}")


def test_no_common():
    try:
        Mode.model_validate(
            {"matching": {"matchingMethod": None}},
        )
    except ValidationError as e:
        pytest.fail(f"ValidationError was raised unexpectedly: {e}")
