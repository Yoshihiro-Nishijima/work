from logging import Logger, getLogger
from typing import Final

from anyio import CapacityLimiter, create_task_group, to_thread
from mbmmi.training.parameter.user import UserParameter

import aiapp.preprocessing.importer_d2db as d2db
from aiapp.parameter.engineer import EngineerParameter
from aiapp.parameter.preprocessing.d2db import (
    PreprocessorD2DB1stParameter,
)
from aiapp.preprocessing.result import D2DBRun1stResult

logger: Final[Logger] = getLogger(__name__)


class PreprocessorD2DB:
    def __init__(
        self,
        engineer_parameter: EngineerParameter,
        user_parameter: UserParameter,
    ):
        """D2DB前処理初期化

        Args:
            engineer_parameter (EngineerParameter): エンジニアパラメータ
            user_parameter (UserParameter): ユーザパラメータ
        """
        self.preprocessor = d2db.Preprocessor(
            bool(user_parameter.shading_correction),
            int(user_parameter.shading_level),
            bool(user_parameter.gauss_filter),
            int(user_parameter.gauss_filter_level),
            bool(user_parameter.dyadic),
        )
        self.capacity_limiter = engineer_parameter.capacity_limiter
        self.run_func = self.preprocessor.run1st

        self.result_list = []

    async def run(
        self, param_list: list[PreprocessorD2DB1stParameter]
    ) -> list[D2DBRun1stResult]:
        """D2DB前処理実行

        Args:
            param_list (list[PreprocessorD2DBParameter]): 前処理パラメータ
        Result:
            list[D2DBRun1stResult]: 前処理結果
        """
        self.result_list = []
        async with create_task_group() as tg:
            [
                tg.start_soon(self.run_thread, param, self.capacity_limiter)
                for param in param_list
            ]

        return self.result_list

    async def run_thread(
        self, param: PreprocessorD2DB1stParameter, limiter: CapacityLimiter
    ) -> None:
        """D2DB前処理スレッド

        Args:
            param (PreprocessorD2DParameter): 前処理パラメータ
            limiter (CapacityLimiter): スレッド数上限
        """
        async with limiter:
            result = await to_thread.run_sync(
                self.run_func,
                param.sem_image_path,
                param.design_path,
                param.matching_result_path,
                param.output_image_path,
                param.fill_image_path,
                param.correction_coefficient,
            )
        if result.is_error:
            logger.error(result.error_message())
            return
        self.result_list.append(
            D2DBRun1stResult(sem_image_path=param.sem_image_path, result=result)
        )
