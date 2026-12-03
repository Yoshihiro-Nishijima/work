import pytest
from mbmmi.training.parameter.request_training import RequestTrainingParameter
from mbmmi.training.parameter.user import (
    UserParameter,
    compose_user_parameter_from_api_request,
    read_user_parameter_json,
    write_user_parameter_json,
)
from pydantic import ValidationError


@pytest.mark.anyio
async def test_read_user_parameter_json_not_null(tmp_path):
    """read_user_parameter_json 全ての項目が設定されている場合"""
    param_json = """{
        "training_type": "D2D",
        "model_name": "model_name",
        "result_name": "yyyymmdd_hhmmss_test_tool",
        "is_segmentation_training": true,
        "is_re_training": false,
        "training_count_type": "Epoch",
        "segments_training_count_type": "Iteration",
        "training_count": 1,
        "segments_training_count": 2,
        "clip_limit": 3,
        "block_size": 4,
        "sigma_color": 5,
        "sigma_space": 6,
        "ratio": 7.1,
        "number_of_segments": 8,
        "dummy_ratio": 9,
        "brightness": true,
        "blur": false,
        "zoom": true,
        "segmentation": true,
        "iteration": 10,
        "shading_correction": false,
        "shading_level": 11,
        "gauss_filter": true,
        "gauss_filter_level": 12,
        "dyadic": false
    }"""
    json_path = tmp_path / "user_param.json"
    json_path.write_text(param_json)

    result = await read_user_parameter_json(json_path)

    assert result == UserParameter(
        training_type="D2D",
        model_name="model_name",
        result_name="yyyymmdd_hhmmss_test_tool",
        is_segmentation_training=True,
        is_re_training=False,
        training_count_type="Epoch",
        segments_training_count_type="Iteration",
        training_count=1,
        segments_training_count=2,
        clip_limit=3,
        block_size=4,
        sigma_color=5,
        sigma_space=6,
        ratio=7.1,
        number_of_segments=8,
        dummy_ratio=9,
        brightness=True,
        blur=False,
        zoom=True,
        segmentation=True,
        iteration=10,
        shading_correction=False,
        shading_level=11,
        gauss_filter=True,
        gauss_filter_level=12,
        dyadic=False,
    )


@pytest.mark.anyio
async def test_read_user_parameter_json_no_training_type(tmp_path):
    """read_user_parameter_json training_typeがない場合"""
    param_json = """{
        "model_name": "model_name",
        "result_name": "yyyymmdd_hhmmss_test_tool"
    }"""
    json_path = tmp_path / "user_param.json"
    json_path.write_text(param_json)

    with pytest.raises(ValidationError):
        await read_user_parameter_json(json_path)


@pytest.mark.anyio
async def test_read_user_parameter_json_no_model_name(tmp_path):
    """read_user_parameter_json model_nameがない場合"""
    param_json = """{
        "training_type": "D2D",
        "result_name": "yyyymmdd_hhmmss_test_tool"
    }"""
    json_path = tmp_path / "user_param.json"
    json_path.write_text(param_json)

    with pytest.raises(ValidationError):
        await read_user_parameter_json(json_path)


@pytest.mark.anyio
async def test_read_user_parameter_json_no_result_name(tmp_path):
    """read_user_parameter_json result_nameがない場合"""
    param_json = """{
        "training_type": "D2D",
        "model_name": "model_name"
    }"""
    json_path = tmp_path / "user_param.json"
    json_path.write_text(param_json)

    with pytest.raises(ValidationError):
        await read_user_parameter_json(json_path)


@pytest.mark.anyio
async def test_read_user_parameter_json_d2d(tmp_path):
    """read_user_parameter_json D2Dに必要な項目のみ"""
    param_json = """{
        "training_type": "D2D",
        "model_name": "model_name",
        "result_name": "yyyymmdd_hhmmss_test_tool",
        "is_segmentation_training": true,
        "is_re_training": false,
        "training_count_type": "Epoch",
        "segments_training_count_type": "Iteration",
        "training_count": 1,
        "segments_training_count": 2,
        "clip_limit": 3,
        "block_size": 4,
        "sigma_color": 5,
        "sigma_space": 6,
        "ratio": 7.1,
        "number_of_segments": 8,
        "dummy_ratio": 9,
        "brightness": true,
        "blur": false,
        "zoom": true,
        "segmentation": true
    }"""
    json_path = tmp_path / "user_param.json"
    json_path.write_text(param_json)

    result = await read_user_parameter_json(json_path)

    assert result == UserParameter(
        training_type="D2D",
        model_name="model_name",
        result_name="yyyymmdd_hhmmss_test_tool",
        is_segmentation_training=True,
        is_re_training=False,
        training_count_type="Epoch",
        segments_training_count_type="Iteration",
        training_count=1,
        segments_training_count=2,
        clip_limit=3,
        block_size=4,
        sigma_color=5,
        sigma_space=6,
        ratio=7.1,
        number_of_segments=8,
        dummy_ratio=9,
        brightness=True,
        blur=False,
        zoom=True,
        segmentation=True,
    )


@pytest.mark.anyio
async def test_read_user_parameter_json_d2d_null(tmp_path):
    """read_user_parameter_json D2Dに必要な項目がない"""
    param_json = """{
        "training_type": "D2D",
        "model_name": "model_name",
        "result_name": "yyyymmdd_hhmmss_test_tool",
        "is_segmentation_training": true,
        "is_re_training": false,
        "training_count_type": "Epoch",
        "segments_training_count_type": "Iteration",
        "training_count": 1,
        "segments_training_count": 2,
        "clip_limit": 3,
        "block_size": 4,
        "sigma_color": 5,
        "sigma_space": 6,
        "ratio": 7.1,
        "number_of_segments": 8,
        "dummy_ratio": 9,
        "brightness": true,
        "blur": false,
        "zoom": true
    }"""
    json_path = tmp_path / "user_param.json"
    json_path.write_text(param_json)

    with pytest.raises(TypeError):
        await read_user_parameter_json(json_path)


@pytest.mark.anyio
async def test_read_user_parameter_json_d2db(tmp_path):
    """read_user_parameter_json D2DBに必要な項目のみ"""
    param_json = """{
        "training_type": "D2DB",
        "model_name": "model_name",
        "result_name": "yyyymmdd_hhmmss_test_tool",
        "is_segmentation_training": true,
        "is_re_training": false,
        "iteration": 10,
        "shading_correction": false,
        "shading_level": 11,
        "gauss_filter": true,
        "gauss_filter_level": 12,
        "dyadic": false
    }"""
    json_path = tmp_path / "user_param.json"
    json_path.write_text(param_json)

    result = await read_user_parameter_json(json_path)

    assert result == UserParameter(
        training_type="D2DB",
        model_name="model_name",
        result_name="yyyymmdd_hhmmss_test_tool",
        is_segmentation_training=True,
        is_re_training=False,
        iteration=10,
        shading_correction=False,
        shading_level=11,
        gauss_filter=True,
        gauss_filter_level=12,
        dyadic=False,
    )


@pytest.mark.anyio
async def test_read_user_parameter_json_d2db_null(tmp_path):
    """read_user_parameter_json D2Dに必要な項目がない"""
    param_json = """{
        "training_type": "D2DB",
        "model_name": "model_name",
        "result_name": "yyyymmdd_hhmmss_test_tool",
        "is_segmentation_training": true,
        "is_re_training": false,
        "iteration": 10,
        "shading_correction": false,
        "shading_level": 11,
        "gauss_filter": true,
        "gauss_filter_level": 12
    }"""
    json_path = tmp_path / "user_param.json"
    json_path.write_text(param_json)

    with pytest.raises(TypeError):
        await read_user_parameter_json(json_path)


@pytest.mark.anyio
async def test_read_user_parameter_json_no_file(tmp_path):
    """read_user_parameter_json ユーザパラメータファイルなし"""
    json_path = tmp_path / "user_param.json"

    with pytest.raises(FileNotFoundError):
        await read_user_parameter_json(json_path)


@pytest.mark.anyio
async def test_write_user_parameter_json(tmp_path):
    """write_user_parameter_json 全ての項目が設定されている場合"""

    user_parameter = UserParameter(
        training_type="D2D",
        model_name="model_name",
        result_name="yyyymmdd_hhmmss_test_tool",
        is_segmentation_training=True,
        is_re_training=False,
        training_count_type="Epoch",
        segments_training_count_type="Iteration",
        training_count=1,
        segments_training_count=2,
        clip_limit=3,
        block_size=4,
        sigma_color=5,
        sigma_space=6,
        ratio=7.1,
        number_of_segments=8,
        dummy_ratio=9,
        brightness=True,
        blur=False,
        zoom=True,
        segmentation=True,
        iteration=10,
        shading_correction=False,
        shading_level=11,
        gauss_filter=True,
        gauss_filter_level=12,
        dyadic=False,
    )

    json_path = tmp_path / "user_param.json"
    await write_user_parameter_json(user_parameter, json_path)

    # 出力結果を再読み込みして、復元できることを確認する。
    result = await read_user_parameter_json(json_path)
    assert result == user_parameter


@pytest.mark.anyio
async def test_write_user_parameter_json_d2d(tmp_path):
    """write_user_parameter_json D2Dに必要な項目が設定されている場合"""

    user_parameter = UserParameter(
        training_type="D2D",
        model_name="model_name",
        result_name="yyyymmdd_hhmmss_test_tool",
        is_segmentation_training=True,
        is_re_training=False,
        training_count_type="Epoch",
        segments_training_count_type="Iteration",
        training_count=1,
        segments_training_count=2,
        clip_limit=3,
        block_size=4,
        sigma_color=5,
        sigma_space=6,
        ratio=7.1,
        number_of_segments=8,
        dummy_ratio=9,
        brightness=True,
        blur=False,
        zoom=True,
        segmentation=True,
    )

    json_path = tmp_path / "user_param.json"
    await write_user_parameter_json(user_parameter, json_path)

    # 出力結果を再読み込みして、復元できることを確認する。
    result = await read_user_parameter_json(json_path)
    assert result == user_parameter


@pytest.mark.anyio
async def test_write_user_parameter_json_d2db(tmp_path):
    """write_user_parameter_json D2DBに必要な項目が設定されている場合"""

    user_parameter = UserParameter(
        training_type="D2DB",
        model_name="model_name",
        result_name="yyyymmdd_hhmmss_test_tool",
        is_segmentation_training=True,
        is_re_training=False,
        iteration=10,
        shading_correction=False,
        shading_level=11,
        gauss_filter=True,
        gauss_filter_level=12,
        dyadic=False,
    )

    json_path = tmp_path / "user_param.json"
    await write_user_parameter_json(user_parameter, json_path)

    # 出力結果を再読み込みして、復元できることを確認する。
    result = await read_user_parameter_json(json_path)
    assert result == user_parameter


@pytest.mark.anyio
async def test_write_user_parameter_json_error(tmp_path):
    """write_user_parameter_json ファイルオープンエラー"""
    json_path = tmp_path / "user_parameter"
    json_path.mkdir()

    user_parameter = UserParameter(
        training_type="D2D",
        model_name="model_name",
        result_name="yyyymmdd_hhmmss_test_tool",
    )

    with pytest.raises(IsADirectoryError):
        await write_user_parameter_json(user_parameter, json_path)


def test_compose_user_parameter_from_api_request_not_null():
    """compose_user_parameter_from_api_request 全ての項目が設定されている場合"""
    api_parameter = RequestTrainingParameter(
        trainingType="D2D",
        modelName="model_name",
        baseTrainingType="D2D",
        baseModelName="base_model_name",
        resultName="yyyymmdd_hhmmss_test_tool",
        isSegmentationTraining=True,
        isReTraining=True,
        trainingCountType="Epoch",
        segmentsTrainingCountType="Iteration",
        trainingCount=1,
        segmentsTrainingCount=2,
        clipLimit=3,
        blockSize=4,
        sigmaColor=5,
        sigmaSpace=6,
        ratio=7.1,
        numberOfSegments=8,
        dummyRatio=9,
        brightness=True,
        blur=False,
        zoom=True,
        segmentation=True,
        iteration=10,
        shadingCorrection=False,
        shadingLevel=11,
        gaussFilter=True,
        gaussFilterLevel=12,
        dyadic=False,
        imageIdList=[1, 2, 3, 4],
    )

    result = compose_user_parameter_from_api_request(api_parameter)

    assert result == UserParameter(
        training_type="D2D",
        model_name="model_name",
        result_name="yyyymmdd_hhmmss_test_tool",
        is_segmentation_training=True,
        is_re_training=True,
        training_count_type="Epoch",
        segments_training_count_type="Iteration",
        training_count=1,
        segments_training_count=2,
        clip_limit=3,
        block_size=4,
        sigma_color=5,
        sigma_space=6,
        ratio=7.1,
        number_of_segments=8,
        dummy_ratio=9,
        brightness=True,
        blur=False,
        zoom=True,
        segmentation=True,
        iteration=10,
        shading_correction=False,
        shading_level=11,
        gauss_filter=True,
        gauss_filter_level=12,
        dyadic=False,
    )


def test_compose_user_parameter_from_api_request_null():
    """compose_user_parameter_from_api_request 未入力項目がある場合"""
    api_parameter = RequestTrainingParameter(
        trainingType="D2D",
        modelName="model_name",
        resultName="yyyymmdd_hhmmss_test_tool",
        isSegmentationTraining=False,
    )

    result = compose_user_parameter_from_api_request(api_parameter)

    assert result == UserParameter(
        training_type="D2D",
        model_name="model_name",
        result_name="yyyymmdd_hhmmss_test_tool",
        is_segmentation_training=False,
        is_re_training=False,
    )


def test_compose_user_parameter_from_api_request_no_training_type():
    """compose_user_parameter_from_api_request training_typeがない場合"""
    api_parameter = RequestTrainingParameter(
        modelName="model_name",
        resultName="yyyymmdd_hhmmss_test_tool",
    )

    with pytest.raises(KeyError):
        compose_user_parameter_from_api_request(api_parameter)


def test_compose_user_parameter_from_api_request_no_model_name():
    """compose_user_parameter_from_api_request model_nameがない場合"""
    api_parameter = RequestTrainingParameter(
        modelName="model_name",
        resultName="yyyymmdd_hhmmss_test_tool",
    )

    with pytest.raises(KeyError):
        compose_user_parameter_from_api_request(api_parameter)


def test_compose_user_parameter_from_api_request_no_result_name():
    """compose_user_parameter_from_api_request result_nameがない場合"""
    api_parameter = RequestTrainingParameter(
        trainingType="D2D",
        modelName="model_name",
    )

    with pytest.raises(KeyError):
        compose_user_parameter_from_api_request(api_parameter)
