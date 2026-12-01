"""test_tableテスト用の共通ヘルパー関数"""

# テストデータ用のJSON定数
user_param_json = """{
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


def generate_dummy_model_json_iter(count: int):
    """user_param.json と record.json と image_id_list.jsonの
    ダミー(N回分)を生成するヘルパー関数

    Args:
        count: 生成するダミーデータのセット数

    Returns:
        ダミーJSONデータのイテレータ
    """
    return iter(
        [
            user_param_json,
            '{"jobType":"Trainable D2D", "recipe":"ev-5-T-D2D"}',
            '{"image_id_list":[1,2,5,25]}',
        ]
        * count
    )
