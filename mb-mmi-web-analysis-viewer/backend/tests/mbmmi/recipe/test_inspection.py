from unittest.mock import Mock

import pytest
from pydantic import ValidationError

from mbmmi.model.list import ModelList, ModelListsContext
from mbmmi.recipe import Common, Inspection, JobType
from mbmmi.recipe.inspection import (
    Clipping,
    DefectFilter,
    DefectGroup,
    Detection,
    RangeGrayScale,
    RangeGrayScaleDiff,
    RangeSize,
)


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


# layerバリデーション用の CommonParam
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


def test_default_detection():
    detection = Detection.model_validate({})

    assert detection.model == ""
    assert detection.threshold == 3
    assert detection.tolerance_distance == 1.0
    assert detection.positive_gain == 100
    assert detection.negative_gain == 100
    assert detection.search_area == 0
    assert detection.matching_downscale_factor == 3
    assert detection.algorithm_version == 1


def test_default_defect_group():
    defect_group = DefectGroup()

    assert defect_group.grouping is False
    assert defect_group.distance == 10


def test_default_defect_filter():
    defect_filter = DefectFilter.model_validate({})
    assert defect_filter.abnormality == 30.0
    assert defect_filter.width == RangeSize(min=0.0, max=12000.0)
    assert defect_filter.height == RangeSize(min=0.0, max=12000.0)
    assert defect_filter.grayscale == RangeGrayScale(min=0, max=255)
    assert defect_filter.grayscale_diff == RangeGrayScaleDiff(min=-255, max=255)
    assert defect_filter.layer == frozenset()


def test_defect_filter_alias():
    """grayscaleDiff と grayscale_diff、layerEnabled と layer_enabled の両方を受け付ける。"""
    # grayscaleDiff (alias) を使用
    by_alias = DefectFilter.model_validate({"grayscaleDiff": {"min": -100, "max": 100}})
    assert by_alias.grayscale_diff.min == -100
    assert by_alias.grayscale_diff.max == 100

    # grayscale_diff (フィールド名) を使用
    by_field = DefectFilter.model_validate(
        {"grayscale_diff": {"min": -100, "max": 100}}
    )
    assert by_field.grayscale_diff.min == -100
    assert by_field.grayscale_diff.max == 100

    # layerEnabled (alias) を使用
    by_alias_enable = DefectFilter.model_validate({"layerEnabled": True, "layer": [1]})
    assert by_alias_enable.layer_enabled is True

    # layer_enabled (フィールド名) を使用
    by_field_enable = DefectFilter.model_validate({"layer_enabled": True, "layer": [1]})
    assert by_field_enable.layer_enabled is True

    # 両方同時に使用
    both = DefectFilter.model_validate(
        {
            "grayscale_diff": {"min": -50, "max": 50},
            "layer_enabled": False,
        }
    )
    assert both.grayscale_diff.min == -50
    assert both.layer_enabled is False


def test_defect_filter_constructor():
    """DefectFilter のコンストラクタが正しく動作することを検証する。"""
    # キーワード引数で layer_enabled を指定
    filter1 = DefectFilter(layer_enabled=True, layer=frozenset([1, 2]))
    assert filter1.layer_enabled is True
    assert filter1.layer == frozenset([1, 2])

    # キーワード引数で layerEnabled を指定
    filter2 = DefectFilter(layerEnabled=True, layer=frozenset([3]))
    assert filter2.layer_enabled is True
    assert filter2.layer == frozenset([3])

    # grayscale_diff を指定
    filter3 = DefectFilter(grayscale_diff=RangeGrayScaleDiff(min=-100, max=100))
    assert filter3.grayscale_diff.min == -100
    assert filter3.grayscale_diff.max == 100


def test_range_classes_initialization():
    """RangeSize, RangeGrayScale, RangeGrayScaleDiff の初期化を検証する。"""
    # RangeSize
    range_size_default = RangeSize()
    assert range_size_default.min == 0.0
    assert range_size_default.max == 12000.0

    range_size_custom = RangeSize(min=10.0, max=100.0)
    assert range_size_custom.min == 10.0
    assert range_size_custom.max == 100.0

    # RangeGrayScale
    range_gray_default = RangeGrayScale()
    assert range_gray_default.min == 0
    assert range_gray_default.max == 255

    range_gray_custom = RangeGrayScale(min=10, max=200)
    assert range_gray_custom.min == 10
    assert range_gray_custom.max == 200

    # RangeGrayScaleDiff
    range_diff_default = RangeGrayScaleDiff()
    assert range_diff_default.min == -255
    assert range_diff_default.max == 255

    range_diff_custom = RangeGrayScaleDiff(min=-100, max=100)
    assert range_diff_custom.min == -100
    assert range_diff_custom.max == 100


def test_default_clipping():
    clipping = Clipping.model_validate({})

    assert clipping.fov == 1.024


def test_clipping_initialization():
    """Clipping の初期化を検証する。"""
    # デフォルト値
    clipping_default = Clipping()
    assert clipping_default.fov == 1.024

    # カスタム値
    clipping_custom = Clipping(fov=2.0)
    assert clipping_custom.fov == 2.0

    # model_validate でも動作する
    clipping_validated = Clipping.model_validate({"fov": 2.5})
    assert clipping_validated.fov == 2.5


def test_default_inspection_dict():
    inspection = Inspection()
    assert inspection.model_dump(by_alias=True) == {
        "preprocessing": {
            "brightnessContrastCorrection": False,
            "clipLimit": 2,
            "blockSize": 256,
            "blur": False,
            "sigmaColor": 8,
            "sigmaSpace": 1,
            "zoom": False,
            "zoomRatio": 1.0,
        },
        "detection": {
            "model": "",
            "threshold": 3,
            "toleranceDistance": 1.0,
            "positiveGain": 100,
            "negativeGain": 100,
            "searchArea": 0,
            "matchingDownscaleFactor": 3,
            "algorithmVersion": 1,
        },
        "defectFeatureExtraction": {"featureAngles": [0.0, 45.0, 90.0, 135.0]},
        "defectGroup": {"grouping": False, "distance": 10},
        "defectFilters": [
            {
                "abnormality": 0.0,
                "grayscale": {"max": 255, "min": 0},
                "grayscaleDiff": {"max": 255, "min": -255},
                "height": {"max": 12000.0, "min": 0.0},
                "layer": frozenset(),
                "width": {"max": 12000.0, "min": 0.0},
                "layerEnabled": False,
                "layerCoverage": 0,
                "layerOverlap": 1,
            },
        ],
        "clipping": {"fov": 1.024},
        "segSensitivity": [],
    }


def test_defect_feature_extraction_alias():
    """featureAngles と feature_angles の両方を受け付ける。"""
    feature_angles = [0.0, 45.0, 90.0, 135.0]

    by_alias = Inspection.model_validate(
        {"defectFeatureExtraction": {"featureAngles": feature_angles}}
    )
    assert by_alias.defect_feature_extraction.feature_angles == feature_angles

    by_field = Inspection.model_validate(
        {"defectFeatureExtraction": {"feature_angles": feature_angles}}
    )
    assert by_field.defect_feature_extraction.feature_angles == feature_angles


def test_defect_feature_extraction_bounds():
    """featureAngles の範囲と長さの境界を検証する。"""
    valid = [0.0, 45.0, 90.0, 135.0]
    assert (
        Inspection.model_validate(
            {"defectFeatureExtraction": {"featureAngles": valid}}
        ).defect_feature_extraction.feature_angles
        == valid
    )

    with pytest.raises(
        ValidationError, match="Input should be greater than or equal to 0"
    ):
        Inspection.model_validate(
            {"defectFeatureExtraction": {"featureAngles": [-0.1, 45.0, 90.0, 135.0]}}
        )

    with pytest.raises(ValidationError, match="less than 180"):
        Inspection.model_validate(
            {"defectFeatureExtraction": {"featureAngles": [0.0, 45.0, 90.0, 180.0]}}
        )

    with pytest.raises(ValidationError, match="at least 4"):
        Inspection.model_validate(
            {"defectFeatureExtraction": {"featureAngles": [0.0, 45.0, 90.0]}}
        )

    with pytest.raises(ValidationError, match="at most 4"):
        Inspection.model_validate(
            {
                "defectFeatureExtraction": {
                    "featureAngles": [0.0, 45.0, 90.0, 135.0, 10.0]
                }
            }
        )


def test_preprocessing_validation():
    assert Inspection.model_validate(
        {"preprocessing": {"blur": True, "sigmaSpace": 16}},
        context={"common": Common(job_type=JobType.TRAINABLE_D2D)},
    ).preprocessing == {"blur": True, "sigmaSpace": 16}

    with pytest.raises(
        ValidationError, match="Input should be less than or equal to 4"
    ):
        Inspection.model_validate(
            {"preprocessing": {"blur": True, "sigmaSpace": 16}},
            context={"common": Common(job_type=JobType.D2D)},
        )


def test_preprocessing_brightness_contrast_correction():
    assert (
        Inspection.model_validate(
            {"preprocessing": {"brightnessContrastCorrection": False, "clipLimit": 0}}
        ).preprocessing.clip_limit
        == 0
    )

    with pytest.raises(
        ValidationError, match="Input should be greater than or equal to 1"
    ):
        Inspection.model_validate(
            {"preprocessing": {"brightnessContrastCorrection": True, "clipLimit": 0}}
        )


def test_preprocessing_blur():
    assert (
        Inspection.model_validate(
            {"preprocessing": {"blur": False, "sigmaSpace": 0}}
        ).preprocessing.sigma_space
        == 0
    )

    with pytest.raises(
        ValidationError, match="Input should be greater than or equal to 1"
    ):
        Inspection.model_validate({"preprocessing": {"blur": True, "sigmaSpace": 0}})


def test_preprocessing_zoom():
    assert (
        Inspection.model_validate(
            {"preprocessing": {"zoom": False, "zoomRatio": 0}}
        ).preprocessing.zoom_ratio
        == 0
    )

    with pytest.raises(
        ValidationError, match=r"Input should be greater than or equal to 0\.1"
    ):
        Inspection.model_validate({"preprocessing": {"zoom": True, "zoomRatio": 0}})


def test_detection_search_area_validation():
    with pytest.raises(
        ValidationError, match="Input should be greater than or equal to 0"
    ):
        Inspection.model_validate(
            {"detection": {"searchArea": -1}},
            context={"common": Common(job_type=JobType.D2D)},
        )

    assert (
        Inspection.model_validate(
            {"detection": {"searchArea": -1}},
            context={"common": Common(job_type=JobType.C2C)},
        ).detection.search_area
        == -1
    )


def test_detection_search_area_bounds():
    """searchArea の境界値を検証する。"""
    assert (
        Inspection.model_validate(
            {"detection": {"searchArea": 0}},
            context={"common": Common(job_type=JobType.D2D)},
        ).detection.search_area
        == 0
    )
    assert (
        Inspection.model_validate(
            {"detection": {"searchArea": 5000}},
            context={"common": Common(job_type=JobType.D2D)},
        ).detection.search_area
        == 5000
    )

    with pytest.raises(
        ValidationError, match="Input should be greater than or equal to 0"
    ):
        Inspection.model_validate(
            {"detection": {"searchArea": -1}},
            context={"common": Common(job_type=JobType.D2D)},
        )

    with pytest.raises(
        ValidationError, match="Input should be less than or equal to 5000"
    ):
        Inspection.model_validate(
            {"detection": {"searchArea": 5001}},
            context={"common": Common(job_type=JobType.D2D)},
        )


def test_detection_threshold_bounds():
    """threshold の境界値を検証する。"""
    assert (
        Inspection.model_validate({"detection": {"threshold": 0}}).detection.threshold
        == 0
    )
    assert (
        Inspection.model_validate({"detection": {"threshold": 100}}).detection.threshold
        == 100
    )

    with pytest.raises(
        ValidationError, match="Input should be greater than or equal to 0"
    ):
        Inspection.model_validate({"detection": {"threshold": -0.1}})

    with pytest.raises(
        ValidationError, match="Input should be less than or equal to 100"
    ):
        Inspection.model_validate({"detection": {"threshold": 100.1}})


@pytest.mark.parametrize(
    "field_name, min_value, max_value, below_value, above_value",
    [
        ("threshold", 0, 100, -0.1, 100.1),
        ("toleranceDistance", 0.0, 5.0, -0.1, 5.1),
        ("positiveGain", 0, 1000, -1, 1001),
        ("negativeGain", 0, 1000, -1, 1001),
        ("matchingDownscaleFactor", 2, 6, 1, 7),
        ("algorithmVersion", 0, 1, -1, 2),
    ],
)
def test_detection_numeric_bounds(
    field_name: str,
    min_value: float,
    max_value: float,
    below_value: float,
    above_value: float,
):
    """Detection の数値フィールドの範囲を検証する。"""
    assert (
        Inspection.model_validate(
            {"detection": {field_name: min_value}}
        ).detection.model_dump(by_alias=True)[field_name]
        == min_value
    )
    assert (
        Inspection.model_validate(
            {"detection": {field_name: max_value}}
        ).detection.model_dump(by_alias=True)[field_name]
        == max_value
    )

    with pytest.raises(
        ValidationError, match="Input should be greater than or equal to"
    ):
        Inspection.model_validate({"detection": {field_name: below_value}})

    with pytest.raises(ValidationError, match="Input should be less than or equal to"):
        Inspection.model_validate({"detection": {field_name: above_value}})


def test_detection_model_validation():
    model_lists = _create_model_lists_context(
        d2d_models=["d2dmodel"], d2db_models=["d2dbmodel"]
    )

    with pytest.raises(ValidationError, match="is not in"):
        Inspection.model_validate(
            {"detection": {"model": "test"}},
            context={
                "common": Common(job_type=JobType.TRAINABLE_D2D),
                "model_lists": model_lists,
            },
        )

    assert (
        Inspection.model_validate(
            {"detection": {"model": "d2dmodel"}},
            context={
                "common": Common(job_type=JobType.TRAINABLE_D2D),
                "model_lists": model_lists,
            },
        ).detection.model
        == "d2dmodel"
    )

    with pytest.raises(ValidationError, match="is not in"):
        Inspection.model_validate(
            {"detection": {"model": "test"}},
            context={
                "common": Common(job_type=JobType.TRAINABLE_D2DB),
                "model_lists": model_lists,
            },
        )

    assert (
        Inspection.model_validate(
            {"detection": {"model": "d2dbmodel"}},
            context={
                "common": Common(job_type=JobType.TRAINABLE_D2DB),
                "model_lists": model_lists,
            },
        ).detection.model
        == "d2dbmodel"
    )

    assert (
        Inspection.model_validate(
            {"detection": {"model": "test"}},
            context={
                "common": Common(job_type=JobType.C2C),
                "model_lists": model_lists,
            },
        ).detection.model
        == "test"
    )

    # model_lists の指定がない場合はチェックしない
    assert (
        Inspection.model_validate(
            {"detection": {"model": "test"}},
            context={
                "common": Common(job_type=JobType.TRAINABLE_D2DB),
            },
        ).detection.model
        == "test"
    )


def test_seg_sensitivity_validation():
    with pytest.raises(
        ValidationError, match="Input should be greater than or equal to 0"
    ):
        Inspection(seg_sensitivity=[-0.1])

    with pytest.raises(
        ValidationError, match="Input should be less than or equal to 100"
    ):
        Inspection(seg_sensitivity=[100.1])


def test_seg_sensitivity_bounds():
    """segSensitivity の境界値と長さを検証する。"""
    assert Inspection(seg_sensitivity=[0]).seg_sensitivity == [0]
    assert Inspection(seg_sensitivity=[100]).seg_sensitivity == [100]

    max_length_values = [0.0] * 10
    assert (
        Inspection(seg_sensitivity=max_length_values).seg_sensitivity
        == max_length_values
    )

    # edge case: 最大長を超えるとValidationError
    with pytest.raises(ValidationError, match="at most 10"):
        Inspection(seg_sensitivity=[0.0] * 11)


def test_clipping_fov_bounds():
    """fov の境界値を検証する。"""
    assert Clipping.model_validate({"fov": 0.135}).fov == 0.135
    assert Clipping.model_validate({"fov": 3}).fov == 3

    with pytest.raises(
        ValidationError, match="Input should be greater than or equal to 0.135"
    ):
        Clipping.model_validate({"fov": 0.134})

    with pytest.raises(
        ValidationError, match="Input should be less than or equal to 3"
    ):
        Clipping.model_validate({"fov": 3.001})


def test_defect_filter_layer_validation():
    model_lists = _create_model_lists_context(
        d2d_models=["d2dmodel"], d2db_models=["d2dbmodel"]
    )

    # Importedではない
    try:
        DefectFilter.model_validate(
            {
                "abnormality": 0.0,
                "grayscale": {"max": 255, "min": 0},
                "grayscaleDiff": {"max": 255, "min": -255},
                "height": {"max": 12000.0, "min": 0.0},
                "layer": [],
                "width": {"max": 12000.0, "min": 0.0},
                "layerEnabled": False,
                "layerCoverage": 0,
                "layerOverlap": 1,
            },
            context={
                "common": Common.model_validate(
                    {
                        "jobType": "Matching",
                        "design": {
                            "enabled": True,
                            "designType": "Custom",
                            "designData": "ABC",
                        },
                    }
                ),
                "model_lists": model_lists,
            },
        )
    except ValidationError as e:
        pytest.fail(f"Unexpected exception {e.json()}")

    # enable=Falseの場合はLayer不一致でも検証しない
    try:
        DefectFilter.model_validate(
            {
                "abnormality": 0.0,
                "grayscale": {"max": 255, "min": 0},
                "grayscaleDiff": {"max": 255, "min": -255},
                "height": {"max": 12000.0, "min": 0.0},
                "layer": [5],
                "width": {"max": 12000.0, "min": 0.0},
                "layerEnabled": False,
                "layerCoverage": 0,
                "layerOverlap": 1,
            },
            context={
                "common": VALID_COMMON_MODEL,
                "model_lists": model_lists,
            },
        )
    except ValidationError as e:
        pytest.fail(f"Unexpected exception {e.json()}")

    # enable=Trueではない
    try:
        DefectFilter.model_validate(
            {
                "abnormality": 0.0,
                "grayscale": {"max": 255, "min": 0},
                "grayscaleDiff": {"max": 255, "min": -255},
                "height": {"max": 12000.0, "min": 0.0},
                "layer": [],
                "width": {"max": 12000.0, "min": 0.0},
                "layerEnabled": False,
                "layerCoverage": 0,
                "layerOverlap": 1,
            },
            context={
                "common": Common.model_validate(
                    {
                        "jobType": "Matching",
                        "design": {
                            "enabled": False,
                            "designType": "Imported",
                            "designData": "ABC",
                        },
                    }
                ),
                "model_lists": model_lists,
            },
        )
    except ValidationError as e:
        pytest.fail(f"Unexpected exception {e.json()}")

    # Layer 未指定
    try:
        DefectFilter.model_validate(
            {
                "abnormality": 0.0,
                "grayscale": {"max": 255, "min": 0},
                "grayscaleDiff": {"max": 255, "min": -255},
                "height": {"max": 12000.0, "min": 0.0},
                "layer": [],
                "width": {"max": 12000.0, "min": 0.0},
                "layerEnabled": False,
                "layerCoverage": 0,
                "layerOverlap": 1,
            },
            context={
                "common": VALID_COMMON_MODEL,
                "model_lists": model_lists,
            },
        )
    except ValidationError as e:
        pytest.fail(f"Unexpected exception {e.json()}")

    # Layer 指定がDesignLayerに含まれている
    try:
        DefectFilter.model_validate(
            {
                "abnormality": 0.0,
                "grayscale": {"max": 255, "min": 0},
                "grayscaleDiff": {"max": 255, "min": -255},
                "height": {"max": 12000.0, "min": 0.0},
                "layer": [1],
                "width": {"max": 12000.0, "min": 0.0},
                "layerEnabled": True,
                "layerCoverage": 0,
                "layerOverlap": 1,
            },
            context={
                "common": VALID_COMMON_MODEL,
                "model_lists": model_lists,
            },
        )
    except ValidationError as e:
        pytest.fail(f"Unexpected exception {e.json()}")

    # Layer 指定がDesignLayerに含まれていない
    with pytest.raises(
        ValidationError,
        match="The specified Layer is not found in the Design layerIDs.",
    ):
        DefectFilter.model_validate(
            {
                "abnormality": 0.0,
                "grayscale": {"max": 255, "min": 0},
                "grayscaleDiff": {"max": 255, "min": -255},
                "height": {"max": 12000.0, "min": 0.0},
                "layer": [5],
                "width": {"max": 12000.0, "min": 0.0},
                "layerEnabled": True,
                "layerCoverage": 0,
                "layerOverlap": 1,
            },
            context={
                "common": VALID_COMMON_MODEL,
                "model_lists": model_lists,
            },
        )


def test_defect_filter_layer_enabled_and_empty_layer():
    """layer_enabled=True かつ layer が空の場合"""
    try:
        DefectFilter.model_validate(
            {
                "abnormality": 0.0,
                "layer": [],
                "layerEnabled": True,
            },
            context={
                "common": VALID_COMMON_MODEL,
            },
        )
    except ValidationError as e:
        pytest.fail(f"Unexpected exception {e.json()}")
