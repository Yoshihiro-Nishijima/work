import pyarrow as pa


def get_image_id_list_from_arrow_file(arrow_file_path: str) -> list[int]:
    """指定のarrowファイルからimageIdのリストを取得する
    Args:
        arrow_file_path(str): arrowファイルパス

    Returns:
        list[int]: imageIdリスト
    """
    # TODO 実際に使用する形式に合わせる必要あり
    image_id_list = []
    with pa.memory_map(arrow_file_path, "r") as source:
        arrays = pa.ipc.open_file(source).read_all()
        image_id_list = [value.as_py() for value in arrays[0]]
    return image_id_list
