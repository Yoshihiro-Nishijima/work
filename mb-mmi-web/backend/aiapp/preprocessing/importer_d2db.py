# ruff: noqa: F401 未使用の(本番|モック)importを削除しないため

from aiapp.config import IS_MOCKED_PREPROCESSING

if IS_MOCKED_PREPROCESSING:
    from aiapp.preprocessing.mock.d2db import PreprocessingResult, Preprocessor
else:
    from aiapp.mb_lib._preprocessing._ail.d2db import (  # type: ignore 外部ライブラリのため
        PreprocessingResult,
        Preprocessor,
    )
