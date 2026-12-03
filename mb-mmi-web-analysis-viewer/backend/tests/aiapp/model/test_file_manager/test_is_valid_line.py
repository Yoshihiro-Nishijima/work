import logging

import pytest


class TestIsValidLine:
    """_is_valid_lineメソッドのテストクラス"""

    @pytest.mark.parametrize(
        ("line", "expected"),
        [
            # 世代指定
            ("D2D,model1,20200102030405,/path/to/D2D/model1/20200102030405", True),
            ("D2DB,model1,20200102030405,/path/to/D2D/model1/20200102030405", True),
            # モデル指定
            ("D2DB,model1,,/path/to/D2D/model1", True),
            # 存在しないTrainingType
            ("D2DD,model1,20200102030405,/path/to/D2D/model1/20200102030405", False),
            ("T-D2D,A,12345678901234,5", False),
            # 世代が不正
            ("D2DD,model1,abcd,/path/to/D2D/model1/abcd", False),
            # フォーマットが一致しない
            ("abcd", False),
            ("fugafuga,D2D,ABC,12345678901234,geregere", False),
            # スペースや「"」が含まれている
            ("D2DB, model1, 20200102030405, /path/to/D2D/model1/20200102030405", False),
            ('D2DB,"model1",20200102030405,/path/to/D2D/model1/20200102030405', False),
            ('D2DB,model1,20200102030405,"/path/to/D2D/model1/20200102030405"', False),
        ],
    )
    def test_is_valid_line(
        tmp_path,
        caplog,
        set_up_training_data_path,
        set_up_model_file_manager,
        line,
        expected,
    ):
        """_is_valid_line"""
        model_file_manager = set_up_model_file_manager
        is_valid = model_file_manager._is_valid_line(line)  # noqa: SLF001 ユニットテストのため
        assert is_valid is expected
        if not is_valid:
            assert caplog.records[0].levelno == logging.ERROR
            assert (
                caplog.records[0].message
                == f"Invalid line in deleting_target_file. line=[{line}]"
            )
