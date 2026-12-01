import pytest
from mbmmi.recipe.common import Common, JobType
from mbmmi.recipe.upload import Upload
from pydantic import ValidationError


def test_upload_defaults():
    upload = Upload.model_validate({"server": "srv"})

    assert upload.enabled is False
    assert upload.server == "srv"
    assert upload.defect_images is False
    assert upload.um_marker is False


def test_default_upload():
    common = Common()
    assert common.upload == []


def test_too_many_uploads():
    with pytest.raises(
        ValidationError, match=".*List should have at most 2 items after validation.*"
    ):
        Common.model_validate(
            {
                "jobType": JobType.CAMERA,
                "upload": [{"server": "1"}, {"server": "2"}, {"server": "3"}],
            }
        )


def test_invalid_upload_options():
    with pytest.raises(
        ValidationError,
        match='.*"umMarker" cannot be True when "defectImage" is False.*',
    ):
        Common.model_validate(
            {
                "jobType": JobType.CAMERA,
                "upload": [
                    {
                        "enabled": True,
                        "server": "aaa",
                        "defectImage": False,
                        "umMarker": True,
                    }
                ],
            }
        )
