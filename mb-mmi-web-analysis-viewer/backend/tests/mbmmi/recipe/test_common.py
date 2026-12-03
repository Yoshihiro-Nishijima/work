from types import NoneType

import pytest
from mbmmi.recipe import Common, Design, JobType
from mbmmi.recipe.design.imported import LayerOrder
from pydantic import ValidationError


def test_default_common():
    common = Common()

    assert common.fileid == "MB-MMI-Common"
    assert common.version == 1
    assert common.revision == 1
    assert common.job_type == JobType.CAMERA
    assert common.num_defects == 100
    assert common.output_design_based_defect_coords is False
    assert common.design.model_dump_json() == Design().model_dump_json()


def test_default_camera():
    common = Common.model_validate({"jobType": JobType.CAMERA})

    assert common.fileid == "MB-MMI-Common"
    assert common.version == 1
    assert common.revision == 1
    assert common.job_type == JobType.CAMERA
    assert common.num_defects == 100
    assert common.output_design_based_defect_coords is False
    assert common.design.model_dump_json() == Design().model_dump_json()


def test_default_trainable_d2db():
    common = Common.model_validate({"jobType": JobType.TRAINABLE_D2DB})

    assert common.fileid == "MB-MMI-Common"
    assert common.version == 1
    assert common.revision == 1
    assert common.job_type == JobType.TRAINABLE_D2DB
    assert common.num_defects == 100
    assert common.output_design_based_defect_coords is False
    assert common.design.model_dump_json() == Design().model_dump_json()


def test_default_trainable_d2d():
    common = Common.model_validate({"jobType": JobType.TRAINABLE_D2D})

    assert common.fileid == "MB-MMI-Common"
    assert common.version == 1
    assert common.revision == 1
    assert common.job_type == JobType.TRAINABLE_D2D
    assert common.num_defects == 100
    assert common.output_design_based_defect_coords is False
    assert common.design.model_dump_json() == Design().model_dump_json()


def test_default_d2d():
    common = Common.model_validate({"jobType": JobType.D2D})

    assert common.fileid == "MB-MMI-Common"
    assert common.version == 1
    assert common.revision == 1
    assert common.job_type == JobType.D2D
    assert common.num_defects == 100
    assert common.output_design_based_defect_coords is False
    assert common.design.model_dump_json() == Design().model_dump_json()


def test_default_c2c():
    common = Common.model_validate({"jobType": JobType.C2C})

    assert common.fileid == "MB-MMI-Common"
    assert common.version == 1
    assert common.revision == 1
    assert common.job_type == JobType.C2C
    assert common.num_defects == 100
    assert common.output_design_based_defect_coords is False
    assert common.design.model_dump_json() == Design().model_dump_json()


def test_overwrite_version_and_revision():
    common = Common.model_validate(
        {"version": 2000, "revision": 5000, "jobType": JobType.CAMERA}
    )

    assert common.version == 1
    assert common.revision == 1


@pytest.mark.parametrize("job_type", ["Trainable D2DB", "Trainable D2D", "D2D", "C2C"])
def test_num_defects_validation(job_type):
    with pytest.raises(ValidationError):
        Common.model_validate({"jobType": job_type, "numDefects": 0})


@pytest.mark.parametrize("job_type", ["Matching", "Camera"])
def test_skip_num_defects_validation(job_type):
    try:
        Common.model_validate({"jobType": job_type, "numDefects": 0})
    except ValidationError as e:
        pytest.fail(f"Unexpected exception {e}")


@pytest.mark.parametrize(
    ("job_type", "enabled"),
    [
        ("Matching", True),
        ("Matching", False),
        ("Trainable D2DB", True),
        ("Trainable D2DB", False),
        ("Trainable D2D", True),
        ("D2D", True),
        ("C2C", True),
    ],
)
def test_design_validation(job_type, enabled):
    with pytest.raises(ValidationError):
        Common.model_validate(
            {
                "jobType": job_type,
                "design": {
                    "enabled": enabled,
                    "designType": "Imported",
                    "designData": "",
                },
            }
        )


@pytest.mark.parametrize(
    ("job_type", "enabled"),
    [
        ("Camera", True),
        ("Camera", False),
        ("Trainable D2D", False),
        ("D2D", False),
        ("C2C", False),
    ],
)
def test_skip_design_validation(job_type, enabled):
    try:
        Common.model_validate(
            {
                "jobType": job_type,
                "design": {
                    "enabled": enabled,
                    "designType": "Imported",
                    "designData": "",
                },
            }
        )
    except ValidationError as e:
        pytest.fail(f"Unexpected exception {e}")


@pytest.mark.parametrize(
    ("job_type", "enabled", "expected"),
    [
        ("Camera", True, NoneType),
        ("Camera", False, NoneType),
        ("Matching", True, LayerOrder),
        ("Matching", False, LayerOrder),
        ("Trainable D2DB", True, LayerOrder),
        ("Trainable D2DB", False, LayerOrder),
        ("Trainable D2D", True, LayerOrder),
        ("Trainable D2D", False, NoneType),
        ("D2D", True, LayerOrder),
        ("D2D", False, NoneType),
        ("C2C", True, LayerOrder),
        ("C2C", False, NoneType),
    ],
)
def test_design_layer_order_when_design_type_is_imported(job_type, enabled, expected):
    common = Common.model_validate(
        {
            "jobType": job_type,
            "design": {
                "enabled": enabled,
                "designType": "Imported",
                "designData": "A",
            },
        }
    )

    assert isinstance(common.design_layer_order(), expected)


@pytest.mark.parametrize(
    ("job_type", "enabled"),
    [
        ("Camera", True),
        ("Camera", False),
        ("Matching", True),
        ("Matching", False),
        ("Trainable D2DB", True),
        ("Trainable D2DB", False),
        ("Trainable D2D", True),
        ("Trainable D2D", False),
        ("D2D", True),
        ("D2D", False),
        ("C2C", True),
        ("C2C", False),
    ],
)
def test_design_layer_order_when_design_type_is_custom(job_type, enabled):
    common = Common.model_validate(
        {
            "jobType": job_type,
            "design": {
                "enabled": enabled,
                "designType": "Custom",
                "designData": "design",
            },
        }
    )

    assert common.design_layer_order() is None


def test_upload_disabled():
    try:
        upload_servers = ["test-1", "test-2", "test-3"]
        common_data = {
            "jobType": "Camera",
            "version": 88,
            "revision": 99,
            "upload": [
                {
                    "enabled": False,
                    "server": "test-" + upload_servers[0],
                    "defect_images": False,
                    "um_marker": False,
                },
                {
                    "enabled": False,
                    "server": "",
                    "defect_images": False,
                    "um_marker": False,
                },
            ],
        }
        common = Common.model_validate(
            common_data,
            context={"upload_servers": upload_servers},
        )
        assert common is not None
    except ValidationError as e:
        pytest.fail(f"Unexpected exception {e.json()}")


def test_upload_enabled():
    try:
        upload_servers = ["test-1", "test-2", "test-3"]
        common_data = {
            "jobType": "Camera",
            "version": 88,
            "revision": 99,
            "upload": [
                {
                    "enabled": True,
                    "server": upload_servers[0],
                    "defect_images": False,
                    "um_marker": False,
                },
                {
                    "enabled": True,
                    "server": upload_servers[2],
                    "defect_images": False,
                    "um_marker": False,
                },
            ],
        }
        common = Common.model_validate(
            common_data,
            context={"upload_servers": upload_servers},
        )
        assert common is not None
    except ValidationError as e:
        pytest.fail(f"Unexpected exception {e.json()}")


def test_upload_empty_server():
    upload_servers = ["test-1", "test-2", "test-3"]
    common_data = {
        "jobType": "Camera",
        "version": 88,
        "revision": 99,
        "upload": [
            {
                "enabled": True,
                "server": "",
                "defect_images": False,
                "um_marker": False,
            },
            {
                "enabled": True,
                "server": upload_servers[2],
                "defect_images": False,
                "um_marker": False,
            },
        ],
    }
    with pytest.raises(ValidationError):
        Common.model_validate(
            common_data,
            context={"upload_servers": upload_servers},
        )


def test_upload_invalid_server():
    upload_servers = ["test-1", "test-2", "test-3"]
    common_data = {
        "jobType": "Camera",
        "version": 88,
        "revision": 99,
        "upload": [
            {
                "enabled": True,
                "server": "test-" + upload_servers[0],
                "defect_images": False,
                "um_marker": False,
            },
            {
                "enabled": True,
                "server": upload_servers[2],
                "defect_images": False,
                "um_marker": False,
            },
        ],
    }
    with pytest.raises(ValidationError):
        Common.model_validate(
            common_data,
            context={"upload_servers": upload_servers},
        )
