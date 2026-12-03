from logging import Logger, getLogger
from typing import Final

from anyio import CapacityLimiter, create_task_group, to_thread
from mbmmi.training.parameter.user import UserParameter

import aiapp.preprocessing.importer_d2db as d2db
from aiapp.parameter.engineer import EngineerParameter
from aiapp.parameter.preprocessing.d2db import (
    PreprocessorD2DB1stParameter,
    PreprocessorD2DB2ndParameter,
)
from aiapp.path import AiAppPath
from aiapp.preprocessing.result import D2DBRun1stResult

logger: Final[Logger] = getLogger(__name__)


class PreprocessorD2DB2Step:
    def __init__(
        self,
        ai_app_path: AiAppPath,
        engineer_parameter: EngineerParameter,
        user_parameter: UserParameter,
    ):
        """D2DB(2段階学習)前処理初期化

        Args:
            ai_app_path (AiAppPath): AiAppパス管理
            engineer_parameter (EngineerParameter): エンジニアパラメータ
            user_parameter (UserParameter): ユーザパラメータ
        """
        self.preprocessor = d2db.Preprocessor(
            bool(user_parameter.shading_correction),
            int(user_parameter.shading_level),
            bool(user_parameter.gauss_filter),
            int(user_parameter.gauss_filter_level),
            bool(user_parameter.dyadic),
            int(engineer_parameter.crtbrt_area),
            int(engineer_parameter.crtbrt_th),
        )
        self.capacity_limiter = engineer_parameter.capacity_limiter
        self.run_func_1st = self.preprocessor.run1st
        self.run_func_2nd = self.preprocessor.run2nd

        self.model_file_path = ai_app_path.model_file_dir()
        self.output_image_path = ai_app_path.output_image_dir()
        self.fill_image_path = ai_app_path.fill_image_dir()
        self.division_image_1st_dir = ai_app_path.division_images_1st_dir()
        self.division_image_2nd_dir = ai_app_path.division_images_2nd_dir()
        self.result_list_1st = []
        self.result_list_2nd = []

    async def run1st(
        self, param_list: list[PreprocessorD2DB1stParameter]
    ) -> list[D2DBRun1stResult]:
        """D2DB1回目学習前処理実行

        Args:
            param_list (list[PreprocessorD2DB1stParameter]): 前処理パラメータ
        Result:
            list[D2DBRun1stResult]: 前処理結果
        """
        self.result_list_1st = []
        async with create_task_group() as tg:
            [
                tg.start_soon(self.run_thread_1st, param, self.capacity_limiter)
                for param in param_list
            ]

        return self.result_list_1st

    async def run_thread_1st(
        self, param: PreprocessorD2DB1stParameter, limiter: CapacityLimiter
    ) -> None:
        """D2DB1回目前処理スレッド

        Args:
            param (PreprocessorD2DB1stParameter): 前処理パラメータ
            limiter (CapacityLimiter): スレッド数上限
        """
        async with limiter:
            result = await to_thread.run_sync(
                self.run_func_1st,
                param.sem_image_path,
                param.design_path,
                param.matching_result_path,
                param.output_image_path,
                param.fill_image_path,
                param.correction_coefficient,
                self.division_image_1st_dir,
            )
        if result.is_error:
            logger.error(result.error_message())
            return
        self.result_list_1st.append(
            D2DBRun1stResult(sem_image_path=param.sem_image_path, result=result)
        )

    async def run2nd(
        self, param_list: list[PreprocessorD2DB2ndParameter]
    ) -> list[d2db.PreprocessingResult]:
        """D2DB2回目学習前処理実行

        Args:
            param_list (list[PreprocessorD2DB2ndParameter]): 前処理パラメータ
        Result:
            list[PreprocessingResult]: 前処理結果
        """
        self.result_list_2nd = []
        async with create_task_group() as tg:
            for param in param_list:
                tg.start_soon(self.run_thread_2nd, param, self.capacity_limiter)
        return self.result_list_2nd

    async def run_thread_2nd(
        self, param: PreprocessorD2DB2ndParameter, limiter: CapacityLimiter
    ) -> None:
        """D2DB2回目前処理スレッド

        Args:
            param (PreprocessorD2DB2ndParameter): 前処理パラメータ
            limiter (CapacityLimiter): スレッド数上限
        """
        async with limiter:
            result = await to_thread.run_sync(
                self.run_func_2nd,
                param.sem_image_path,
                param.design_path,
                param.matching_result_path,
                self.model_file_path,
                param.division_image_prefix,
                self.division_image_2nd_dir,
            )
        if result.is_error:
            logger.error(result.error_message())
            return
        self.result_list_2nd.append(result)
