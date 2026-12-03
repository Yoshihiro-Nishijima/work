from unittest.mock import Mock

import pytest
from mbmmi.model.list import ModelList, ModelListsContext
from mbmmi.recipe import ADC, Common, JobType
from mbmmi.recipe.adc import ensure_adc_compatibility
from pydantic import ValidationError


def _create_model_lists_context(adc_models=None, d2d_models=None, d2db_models=None):
    """Helper to create ModelListsContext for testing."""
    # Create mock ModelList objects
    adc_mock = Mock(spec=ModelList)
    d2d_mock = Mock(spec=ModelList)
    d2db_mock = Mock(spec=ModelList)

    # Configure search/to_list behavior
    adc_mock.search.return_value = adc_models or []
    d2d_mock.search.return_value = d2d_models or []
    d2db_mock.search.return_value = d2db_models or []

    return ModelListsContext(d2db=d2db_mock, d2d=d2d_mock, adc=adc_mock)


def test_default_inspection_dict():
    adc = ADC()
    assert adc.model_dump(by_alias=True) == {
        "enabled": False,
        "model": "",
        "uploadClasses": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    }


def test_default_adc():
    adc = ADC.model_validate({})

    assert not adc.enabled
    assert adc.model == ""
    assert adc.upload_classes == [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]


def test_adc_model_validation():
    model_lists = _create_model_lists_context(adc_models=["abcde"])

    with pytest.raises(
        ValidationError, match="String should have at least 1 character"
    ):
        ADC.model_validate(
            {"enabled": True, "model": ""},
            context={
                "common": Common(job_type=JobType.TRAINABLE_D2DB),
                "model_lists": model_lists,
            },
        )

    with pytest.raises(ValidationError, match="is not in"):
        ADC.model_validate(
            {"enabled": True, "model": "test"},
            context={
                "common": Common(job_type=JobType.TRAINABLE_D2DB),
                "model_lists": model_lists,
            },
        )

    assert (
        ADC.model_validate(
            {"enabled": True, "model": "abcde"},
            context={
                "common": Common(job_type=JobType.TRAINABLE_D2DB),
                "model_lists": model_lists,
            },
        ).model
        == "abcde"
    )

    assert (
        ADC.model_validate(
            {"enabled": False, "model": "test"},
            context={
                "common": Common(job_type=JobType.TRAINABLE_D2DB),
                "model_lists": model_lists,
            },
        ).model
        == "test"
    )

    with pytest.raises(
        ValidationError, match="String should have at least 1 character"
    ):
        ADC.model_validate(
            {"enabled": True, "model": ""},
            context={
                "common": Common(job_type=JobType.TRAINABLE_D2D),
                "model_lists": model_lists,
            },
        )

    with pytest.raises(ValidationError, match="is not in"):
        ADC.model_validate(
            {"enabled": True, "model": "test"},
            context={
                "common": Common(job_type=JobType.TRAINABLE_D2D),
                "model_lists": model_lists,
            },
        )

    assert (
        ADC.model_validate(
            {"enabled": True, "model": "abcde"},
            context={
                "common": Common(job_type=JobType.TRAINABLE_D2D),
                "model_lists": model_lists,
            },
        ).model
        == "abcde"
    )

    assert (
        ADC.model_validate(
            {"enabled": False, "model": "test"},
            context={
                "common": Common(job_type=JobType.TRAINABLE_D2D),
                "model_lists": model_lists,
            },
        ).model
        == "test"
    )


def test_adc_upload_classes_validation():
    with pytest.raises(ValidationError, match="Input should be greater than 0"):
        ADC.model_validate(
            {"enabled": True, "uploadClasses": [0]},
            context={"common": Common(job_type=JobType.TRAINABLE_D2DB)},
        )

    assert ADC.model_validate(
        {"enabled": False, "uploadClasses": [0]},
        context={"common": Common(job_type=JobType.TRAINABLE_D2DB)},
    ).upload_classes == [0]

    with pytest.raises(ValidationError, match="Input should be greater than 0"):
        ADC.model_validate(
            {"enabled": True, "uploadClasses": [0]},
            context={"common": Common(job_type=JobType.TRAINABLE_D2D)},
        )

    assert ADC.model_validate(
        {"enabled": False, "uploadClasses": [0]},
        context={"common": Common(job_type=JobType.TRAINABLE_D2D)},
    ).upload_classes == [0]


def test_adc_compatibility():
    mode = None
    ensure_adc_compatibility(mode)
    assert mode is None

    mode = {}
    ensure_adc_compatibility(mode)
    assert mode == {}

    mode = {"inspection": {"detection": None}}
    ensure_adc_compatibility(mode)
    assert mode == {"inspection": {"detection": None}}

    mode = {"inspection": {"detection": {"adc": True}}}
    ensure_adc_compatibility(mode)
    assert mode == {"inspection": {"detection": {}}, "adc": {"enabled": True}}

    mode = {"inspection": {"detection": {"adcModel": "aaa"}}}
    ensure_adc_compatibility(mode)
    assert mode == {"inspection": {"detection": {}}, "adc": {"model": "aaa"}}
