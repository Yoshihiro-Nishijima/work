import mbmmi.training.parameter


class ProcessMock:
    def __init__(self):
        self.returncode = None


class ModelFileManagerMock:
    def __init__(self):
        self.add_generation_called = False
        self.set_to_processing_called = False
        self.set_to_error_called = False
        self.set_to_finished_called = False
        self.upsert_latest_link_called = False

    async def add_generation(self, work_dir):
        assert str(work_dir) == "/work/dir1"
        self.add_generation_called = True

    async def set_to_processing(self, model_name, generation_name, submit_date):
        assert model_name == "model1"
        assert generation_name == "20000102030405"
        self.set_to_processing_called = True

    async def set_to_error(
        self, model_name, generation_name, work_dir, execution_date=None
    ):
        assert model_name == "model1"
        assert generation_name == "20000102030405"
        assert str(work_dir) == "/work/dir1"
        self.set_to_error_called = True

    async def set_to_finished(self, model_name, generation_name, work_dir):
        assert model_name == "model1"
        assert generation_name == "20000102030405"
        assert str(work_dir) == "/work/dir1"
        self.set_to_finished_called = True

    async def upsert_latest_link(self, work_dir):
        assert str(work_dir) == "/work/dir1"
        self.upsert_latest_link_called = True


async def read_image_id_list_json_mock(_):
    return mbmmi.training.parameter.image_id_list.ImageIdList(
        result_name="result_1", image_id_list=[1, 2, 3, 4, 5, 6]
    )
