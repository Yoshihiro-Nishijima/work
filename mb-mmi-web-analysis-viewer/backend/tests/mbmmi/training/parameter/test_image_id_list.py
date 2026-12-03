import pytest
from mbmmi.training.parameter.image_id_list import (
    ImageIdList,
    compose_image_id_list_from_api_request,
    read_image_id_list_json,
    write_image_id_list_json,
)
from mbmmi.training.parameter.request_training import RequestTrainingParameter
from pydantic import ValidationError


@pytest.mark.anyio
async def test_read_image_id_list_json(tmp_path):
    """read_image_id_list_json"""
    param_json = """{
        "result_name": "yyyymmdd_hhmmss_test_tool",
        "image_id_list": [9, 2, 3]
    }"""
    json_path = tmp_path / "image_id_list.json"
    json_path.write_text(param_json)

    result = await read_image_id_list_json(json_path)

    assert result == ImageIdList(
        result_name="yyyymmdd_hhmmss_test_tool", image_id_list=[2, 3, 9]
    )


@pytest.mark.anyio
async def test_read_image_id_list_json_no_training_type(tmp_path):
    """read_image_id_list_json result_nameがない場合"""
    param_json = """{
        "image_id_list": [2, 3, 9]
    }"""
    json_path = tmp_path / "image_id_list.json"
    json_path.write_text(param_json)

    with pytest.raises(ValidationError):
        await read_image_id_list_json(json_path)


@pytest.mark.anyio
async def test_read_image_id_list_json_no_image_id_list(tmp_path):
    """read_image_id_list_json image_id_listがない場合"""
    param_json = """{
        "result_name": "yyyymmdd_hhmmss_test_tool"
    }"""
    json_path = tmp_path / "image_id_list.json"
    json_path.write_text(param_json)

    with pytest.raises(KeyError):
        await read_image_id_list_json(json_path)


@pytest.mark.anyio
async def test_read_image_id_list_json_no_file(tmp_path):
    """read_image_id_list_json 画像IDリストファイルなし"""
    json_path = tmp_path / "image_id_list.json"

    with pytest.raises(FileNotFoundError):
        await read_image_id_list_json(json_path)


@pytest.mark.anyio
async def test_write_image_id_list_json(tmp_path):
    """write_image_id_list_json"""

    image_id_list = ImageIdList(
        result_name="yyyymmdd_hhmmss_test_tool", image_id_list=[9, 2, 3]
    )

    expected_image_id_list = ImageIdList(
        result_name="yyyymmdd_hhmmss_test_tool", image_id_list=[2, 3, 9]
    )

    json_path = tmp_path / "image_id_list.json"
    await write_image_id_list_json(image_id_list, json_path)

    # 出力結果を再読み込みして、復元できることを確認する。
    result = await read_image_id_list_json(json_path)
    assert result == expected_image_id_list


@pytest.mark.anyio
async def test_write_image_id_list_json_error(tmp_path):
    """write_image_id_list_json ファイルオープンエラー"""
    json_path = tmp_path / "image_id_list"
    json_path.mkdir()

    image_id_list = ImageIdList(
        result_name="yyyymmdd_hhmmss_test_tool", image_id_list=[2, 3, 9]
    )

    with pytest.raises(IsADirectoryError):
        await write_image_id_list_json(image_id_list, json_path)


def test_compose_image_id_list_from_api_request():
    """compose_image_id_list_from_api_request"""
    api_parameter = RequestTrainingParameter(
        resultName="yyyymmdd_hhmmss_test_tool",
        imageIdList=[1, 2, 3, 4],
    )
    image_id_list = [8, 2, 5]
    expected_image_id_list = [2, 5, 8]

    result = compose_image_id_list_from_api_request(api_parameter, image_id_list)

    assert result == ImageIdList(
        result_name="yyyymmdd_hhmmss_test_tool", image_id_list=expected_image_id_list
    )


def test_compose_image_id_list_from_api_request_no_result_name():
    """compose_image_id_list_from_api_request  resultNameがない場合"""
    api_parameter = RequestTrainingParameter(
        imageIdList=[1, 2, 3, 4],
    )
    image_id_list = [2, 8, 5]

    with pytest.raises(KeyError):
        compose_image_id_list_from_api_request(api_parameter, image_id_list)
