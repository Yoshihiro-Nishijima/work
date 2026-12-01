from mbmmi.recipe.digital_abcc import DigitalABCC


def test_default_digital_abcc_dict():
    abcc = DigitalABCC()

    assert abcc.model_dump(by_alias=True) == {
        "enabled": False,
        "method": "Deep Curve Estimation",
        "percentileThreshold": 0,
        "downscalingFactor": 8,
        "contrastGain": 1.5,
        "brightnessBias": 0,
        "shadows": 0,
        "midtones": 128,
        "highlights": 255,
    }


def test_default_global_linear_correction_dict():
    abcc = DigitalABCC.model_validate({"method": "Global Linear Correction"})

    assert abcc.model_dump(by_alias=True) == {
        "enabled": False,
        "method": "Global Linear Correction",
        "percentileThreshold": 0,
        "downscalingFactor": 8,
        "contrastGain": 1.5,
        "brightnessBias": 0,
        "shadows": 0,
        "midtones": 128,
        "highlights": 255,
    }
