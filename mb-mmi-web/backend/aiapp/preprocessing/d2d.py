from logging import Logger, getLogger
from typing import Final

from anyio import CapacityLimiter, create_task_group, to_thread
from mbmmi.training.parameter.user import UserParameter

import aiapp.preprocessing.importer_d2d as d2d
from aiapp.parameter.engineer import EngineerParameter
from aiapp.parameter.preprocessing.d2d import PreprocessorD2DParameter

logger: Final[Logger] = getLogger(__name__)


class PreprocessorD2D:
    def __init__(
        self,
        engineer_parameter: EngineerParameter,
        user_parameter: UserParameter,
    ):
        """D2D前処理初期化

        Args:
            engineer_parameter (EngineerParameter): エンジニアパラメータ
            user_parameter (UserParameter): ユーザパラメータ
        """
        self.preprocessor = d2d.Preprocessor(
            bool(user_parameter.brightness),
            bool(user_parameter.blur),
            bool(user_parameter.zoom),
            int(user_parameter.clip_limit),
            int(user_parameter.block_size),
            int(user_parameter.sigma_color),
            int(user_parameter.sigma_space),
            float(user_parameter.ratio),
        )
        self.capacity_limiter = engineer_parameter.capacity_limiter
        self.run_func = self.preprocessor.run

        self.result_list = []

    async def run(
        self, param_list: list[PreprocessorD2DParameter]
    ) -> list[d2d.PreprocessingResult]:
        """D2D前処理実行

        Args:
            param_list (list[PreprocessorD2DParameter]): 前処理パラメータ
        Result:
            list[PreprocessingResult]: 前処理結果
        """
        self.result_list = []
        async with create_task_group() as tg:
            [
                tg.start_soon(self.run_thread, param, self.capacity_limiter)
                for param in param_list
            ]

        return self.result_list

    async def run_thread(
        self, param: PreprocessorD2DParameter, limiter: CapacityLimiter
    ) -> None:
        """D2D前処理スレッド

        Args:
            param (PreprocessorD2DParameter): 前処理パラメータ
            limiter (CapacityLimiter): スレッド数上限
        """
        async with limiter:
            result = await to_thread.run_sync(
                self.run_func,
                param.sem_image_path,
                param.output_image_path,
            )
        if result.is_error:
            logger.error(result.error_message())
            return
        self.result_list.append(result)
