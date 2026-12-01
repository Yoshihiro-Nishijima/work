from dataclasses import asdict
from pathlib import PurePath

from pydantic.dataclasses import dataclass

from mbmmi.training.parameter.request_training import RequestTrainingParameter
from mbmmi.util.async_shutils import read_json, write_json


@dataclass(frozen=True)
class ImageIdList:
    result_name: str
    image_id_list: list[int]


async def read_image_id_list_json(path: PurePath) -> ImageIdList:
    """非同期でimage_id_list.jsonファイルを読み込む

    Args:
        path (PurePath): image_id_list.jsonのパス
    Returns:
        ImageIdList: 画像IDリスト
    """
    data = await read_json(path)
    dict_data = dict(data)
    dict_data["image_id_list"].sort()
    return ImageIdList(**dict_data)


async def write_image_id_list_json(data: ImageIdList, path: PurePath) -> None:
    """image_id_list.jsonファイルを書き込む

    Args:
        param (ImageIdList): 画像IDリスト
        path (PurePath): image_id_list.jsonのパス
    """
    dict_data = asdict(data)
    dict_data["image_id_list"].sort()
    await write_json(path, dict_data)


def compose_image_id_list_from_api_request(
    param: RequestTrainingParameter, image_id_list: list[int]
) -> ImageIdList:
    """Training実行API リクエストから画像IDリストを作成する

    Args:
        param (RequestTrainingParameter): Training実行API リクエストのパラメータ
        image_id_list (list[int]): 画像IDリスト
    Returns:
        ImageIdList: 画像IDリスト
    """
    return ImageIdList(
        result_name=param["resultName"],
        image_id_list=sorted(image_id_list),
    )
