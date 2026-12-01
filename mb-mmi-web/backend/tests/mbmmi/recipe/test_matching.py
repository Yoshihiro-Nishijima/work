import pytest
from mbmmi.recipe import DesignMatching
from mbmmi.recipe.common import Common
from mbmmi.recipe.matching import AlignmentMode, LayerType, MatchingMethod
from pydantic import ValidationError

VALID_COMMON_MODEL = Common.model_validate(
    {
        "jobType": "Matching",
        "design": {
            "enabled": True,
            "designType": "Imported",
            "designData": "ABC",
            "designLayer": [
                {
                    "layerID": 1,
                    "type": "Target",
                    "tone": "Clear",
                    "process": "Normal",
                    "layers": [
                        {
                            "layerNo": 12,
                            "dataType": 0,
                            "filterDilationX": 0,
                            "filterDilationY": 0,
                        }
                    ],
                }
            ],
        },
    }
)


def test_default_design_matching():
    mat = DesignMatching()

    assert mat.layer_type == LayerType.ALL
    assert mat.search_area == 96
    assert mat.matching_area == "Original"
    assert mat.matching_method == MatchingMethod.GRAD_DL
    assert mat.erosion_mitigation == "Off"
    assert mat.alignment_mode == AlignmentMode.AUTO
    assert mat.reduction_ratio == "1/1"


def test_imitation():
    mat = DesignMatching.model_validate(
        {"matchingMethod": MatchingMethod.IMITATION, "layerType": LayerType.ALL},
        context={"common": VALID_COMMON_MODEL},
    )

    assert mat.layer_type == LayerType.ALL
    assert mat.search_area == 96
    assert mat.matching_area == "Original"
    assert mat.matching_method == MatchingMethod.IMITATION
    assert mat.erosion_mitigation == "Off"
    assert mat.alignment_mode == AlignmentMode.AUTO
    assert mat.reduction_ratio == "1/1"


def test_default_design_matching_dict():
    mat = DesignMatching()

    assert mat.model_dump(by_alias=True) == {
        "layerType": LayerType.ALL,
        "searchArea": 96,
        "matchingArea": "Original",
        "matchingMethod": "Grad-DL",
        "alignmentMode": AlignmentMode.AUTO,
        "reductionRatio": "1/1",
        "erosionMitigation": "Off",
    }


def test_layer_type_custom_design_type():
    matching = {
        "layerType": "All",
        "searchArea": 96,
        "matchingArea": "Original",
        "matchingMethod": "Unique Plane",
    }
    common_model = Common.model_validate(
        {
            "jobType": "Matching",
            "design": {
                "enabled": True,
                "designType": "Custom",
                "designData": "ABC",
            },
        },
    )
    try:
        DesignMatching.model_validate(
            matching,
            context={"common": common_model},
        )
    except ValidationError as e:
        pytest.fail(f"Unexpected exception {e.json()}")


def test_layer_type_no_common():
    matching = {
        "layerType": "All",
        "searchArea": 96,
        "matchingArea": "Original",
        "matchingMethod": "Unique Plane",
    }
    try:
        DesignMatching.model_validate(
            matching,
            context={"hoge": {}},
        )
    except ValidationError as e:
        pytest.fail(f"Unexpected exception {e.json()}")


def test_layer_type_all():
    matching = {
        "layerType": "All",
        "searchArea": 96,
        "matchingArea": "Original",
        "matchingMethod": "Unique Plane",
    }
    try:
        DesignMatching.model_validate(
            matching,
            context={"common": VALID_COMMON_MODEL},
        )
    except ValidationError as e:
        pytest.fail(f"Unexpected exception {e.json()}")


def test_layer_type_valid():
    matching = {
        "layerType": "Target",
        "searchArea": 96,
        "matchingArea": "Original",
        "matchingMethod": "Unique Plane",
    }
    common_model = Common.model_validate(
        {
            "jobType": "Matching",
            "design": {
                "enabled": True,
                "designType": "Imported",
                "designData": "ABC",
                "designLayer": [
                    {
                        "layerID": 1,
                        "type": "Target",
                        "tone": "Clear",
                        "process": "Normal",
                        "layers": [
                            {
                                "layerNo": 12,
                                "dataType": 0,
                                "filterDilationX": 0,
                                "filterDilationY": 0,
                            }
                        ],
                    },
                    {
                        "layerID": 2,
                        "type": "Lower",
                        "tone": "Clear",
                        "process": "Normal",
                        "layers": [
                            {
                                "layerNo": 13,
                                "dataType": 0,
                                "filterDilationX": 0,
                                "filterDilationY": 0,
                            }
                        ],
                    },
                ],
            },
        }
    )
    try:
        DesignMatching.model_validate(
            matching,
            context={"common": common_model},
        )
    except ValidationError as e:
        pytest.fail(f"Unexpected exception {e.json()}")


def test_layer_type_invalid_type():
    matching = {
        "layerType": "Target",
        "searchArea": 96,
        "matchingArea": "Original",
        "matchingMethod": "Unique Plane",
    }
    common_model = Common.model_validate(
        {
            "jobType": "Matching",
            "design": {
                "enabled": True,
                "designType": "Imported",
                "designData": "ABC",
                "designLayer": [
                    {
                        "layerID": 1,
                        "type": "Lower",
                        "tone": "Clear",
                        "process": "Normal",
                        "layers": [
                            {
                                "layerNo": 1,
                                "dataType": 0,
                                "filterDilationX": 0,
                                "filterDilationY": 0,
                            }
                        ],
                    },
                    {
                        "layerID": 2,
                        "type": "Lower2",
                        "tone": "Clear",
                        "process": "Normal",
                        "layers": [
                            {
                                "layerNo": 12,
                                "dataType": 0,
                                "filterDilationX": 0,
                                "filterDilationY": 0,
                            }
                        ],
                    },
                ],
            },
        }
    )

    with pytest.raises(ValidationError):
        DesignMatching.model_validate(
            matching,
            context={"common": common_model},
        )


def test_layer_type_enabled_false():
    matching = {
        "layerType": "Target",
        "searchArea": 96,
        "matchingArea": "Original",
        "matchingMethod": "Unique Plane",
    }
    common_model = Common.model_validate(
        {
            "jobType": "Matching",
            "design": {
                "enabled": False,
                "designType": "Imported",
                "designData": "ABC",
                "designLayer": [
                    {
                        "layerID": 1,
                        "type": "Lower",
                        "tone": "Clear",
                        "process": "Normal",
                        "layers": [
                            {
                                "layerNo": 1,
                                "dataType": 0,
                                "filterDilationX": 0,
                                "filterDilationY": 0,
                            }
                        ],
                    },
                    {
                        "layerID": 2,
                        "type": "Lower2",
                        "tone": "Clear",
                        "process": "Normal",
                        "layers": [
                            {
                                "layerNo": 12,
                                "dataType": 0,
                                "filterDilationX": 0,
                                "filterDilationY": 0,
                            }
                        ],
                    },
                ],
            },
        }
    )

    try:
        DesignMatching.model_validate(
            matching,
            context={"common": common_model},
        )
    except ValidationError as e:
        pytest.fail(f"Unexpected exception {e.json()}")
