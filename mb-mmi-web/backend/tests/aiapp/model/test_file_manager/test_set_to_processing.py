from datetime import datetime

import pytest

from .file_manager_helper import (
    generation11,
    model_name1,
)


class TestSetToProcessing:
    """set_to_processingメソッドのテストクラス"""

    @pytest.mark.anyio
    async def test_set_to_processing(self, set_up_model_file_manager, monkeypatch):
        """set_to_processing"""
        expected_execution_date = datetime(2000, 1, 2, 3, 4, 5)

        def set_model_to_processing_mock(
            conn, model_name, generation_name, execution_date
        ):
            assert conn == model_file_manager.conn
            assert model_name == model_name1
            assert generation_name == generation11
            assert execution_date == int(expected_execution_date.timestamp())

        monkeypatch.setattr(
            "aiapp.model.table.set_model_to_processing", set_model_to_processing_mock
        )
        model_file_manager = set_up_model_file_manager
        await model_file_manager.set_to_processing(
            model_name1, generation11, expected_execution_date
        )
