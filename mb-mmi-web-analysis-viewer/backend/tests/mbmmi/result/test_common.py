import os

import pyarrow as pa
import pytest
from mbmmi.result.common import get_image_id_list_from_arrow_file


def create_test_arrow_file(dir_path):
    # TODO 実際に使用する形式に合わせる必要あり
    arr = pa.array([2, 4, 5])

    schema = pa.schema([pa.field("imageId", arr.type)])

    with pa.OSFile(os.path.join(dir_path, "targets.arrow"), "wb") as sink:
        with pa.ipc.new_file(sink, schema=schema) as writer:
            batch = pa.record_batch([arr], schema=schema)
            writer.write(batch)


def test_get_image_id_list_from_arrow_file(tmp_path):
    create_test_arrow_file(tmp_path)

    image_id_list = get_image_id_list_from_arrow_file(
        os.path.join(tmp_path, "targets.arrow")
    )

    assert image_id_list == [2, 4, 5]


def test_get_image_id_list_from_arrow_file_not_found(tmp_path):
    with pytest.raises(FileNotFoundError):
        get_image_id_list_from_arrow_file(os.path.join(tmp_path, "targets.arrow"))


def test_get_image_id_list_from_arrow_file_invalid_format(tmp_path):
    with open(os.path.join(tmp_path, "targets.arrow"), "w") as writer:
        writer.write("abcd")
    with pytest.raises(pa.lib.ArrowInvalid):
        get_image_id_list_from_arrow_file(os.path.join(tmp_path, "targets.arrow"))
