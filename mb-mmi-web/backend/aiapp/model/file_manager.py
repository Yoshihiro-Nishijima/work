import os
import re
from datetime import datetime
from pathlib import Path

import anyio
from anyio import Lock

import aiapp.model.cli_log as cli_log
import aiapp.model.table as table
from aiapp.cli.command_status import CommandStatus
from aiapp.model.deleted_model_list import DeletedModelList, GenerationItem, TargetList
from aiapp.model.path import (
    TrainingDataPath,
    get_generation_info_from_path,
    get_model_info_from_path,
)
from aiapp.path import AiAppPath
from aiapp.webapp.logging import logger
from mbmmi.db import create_engine_readwrite
from mbmmi.db.query import FilterItem, FilterModel, SearchModel, SortItem
from mbmmi.training.path import TrainingModelPath
from mbmmi.util.async_shutils import makedirs, readline, readlines, remove_tree, write
from mbmmi.util.utils import make_datetime_directory


class ModelFileManager:
    def __init__(self, training_data_path: TrainingDataPath):
        """モデルファイルマネージャ初期化

        Args:
            training_data_path (ModelPath): トレーニングデータパス
        """
        self.training_data_path = training_data_path
        self.lock = Lock()
        self.conn = create_engine_readwrite(
            training_data_path.model_db_path()
        ).connect()

    def __del__(self):
        """モデルファイルマネージャ終了処理"""
        if not self.conn.closed:
            self.conn.close()

    def _is_valid_line(self, line: str) -> bool:
        """削除中モデルリストファイルの行が正常フォーマットであるか確認する

        Args:
            line (str): 削除中モデルリストファイルの行

        Returns:
            bool: 正常フォーマットならばTrue
        """
        # 正常フォーマット: {training_type},{model_name},{generation},{path}
        is_valid = re.match(
            # training_type: "D2D" もしくは "D2DB"
            r"(D2D|D2DB),"
            # model_name: (空白と「"」)以外の文字列
            r'[^\s"]+,'
            # generation: 数字14文字 もしくは 空文字
            r"(\d{14}|),"
            # path: (空白と「"」)以外の文字列
            r'[^\s"]+$',
            line,
        )
        if not is_valid:
            logger.error(
                f"Invalid line in deleting_target_file. line=[{line.replace('\n', '')}]"
            )
        return bool(is_valid)

    async def _remove_first_line_from_deleting_target_file(self):
        """削除中モデルリストファイルから先頭行を取り除く

        先頭行がフォーマット異常の場合に使用する
        """
        async with self.lock:
            target_file = Path(self.training_data_path.deleting_target_file_path())
            try:
                old_lines = await readlines(target_file)
            except FileNotFoundError:
                return

            if not old_lines:
                return

            new_lines = old_lines[1:]
            await write(target_file, "".join(new_lines))

    async def _get_deleting_target_from_file(self) -> str:
        """削除中モデルリストファイルから削除対象パスを取得する

        Returns:
            str: 削除対象パス、該当なければ""
        """
        async with self.lock:
            target_file = Path(self.training_data_path.deleting_target_file_path())
            try:
                line = (await readline(target_file)).replace("\n", "")
            except FileNotFoundError:
                return ""

            if not line:
                return ""

            if not self._is_valid_line(line):
                raise TypeError(line)

            return line.split(",")[3]

    async def _get_deleting_target_all_from_file(self) -> list[str]:
        """削除中モデルリストファイルから削除対象パスをすべて取得する

        Returns:
            list[str]: 削除対象パスのリスト、該当なければ[]
        """
        async with self.lock:
            target_file = Path(self.training_data_path.deleting_target_file_path())
            try:
                lines = await readlines(target_file)
            except FileNotFoundError:
                return []

            return [
                line.replace("\n", "").split(",")[3]
                for line in lines
                if self._is_valid_line(line)
            ]

    async def _add_deleting_target_to_file(
        self, training_type: str, model_name: str, generation: str, target_path: str
    ):
        """削除中モデルリストファイルに削除対象パスを追加する

        Args:
            target_path (str): 削除対象パス
        """
        async with self.lock:
            target_file = Path(self.training_data_path.deleting_target_file_path())
            # 追記モードの実装
            try:
                existing_content = await readlines(target_file)
            except FileNotFoundError:
                existing_content = []

            existing_content.append(
                f"{training_type},{model_name},{generation},{target_path}\n"
            )
            await write(target_file, "".join(existing_content))

    async def _remove_deleting_target_from_file(self, target_path: str):
        """削除中モデルリストファイルから削除対象パスを削除する

        Args:
            target_path (str): 削除対象パス
        """
        async with self.lock:
            target_file = Path(self.training_data_path.deleting_target_file_path())
            try:
                old_lines = await readlines(target_file)
            except FileNotFoundError:
                return

            new_lines = [
                line
                for line in old_lines
                if not line.replace("\n", "").endswith(target_path)
            ]
            await write(target_file, "".join(new_lines))

    def _is_valid_dir(self, dir_entry: os.DirEntry[str], depth: int) -> bool:
        """トレーニングタイプ/モデルディレクトリとして有効か判定する

        Args:
            dir_entry (os.DirEntry[str]): ディレクトリ
        Returns:
            bool: 有効なディレクトリならばTrue
        """
        if not dir_entry.is_dir(follow_symlinks=False):
            return False
        if depth == 3 and dir_entry.name not in ["D2D", "D2DB"]:
            logger.error(f"Directory[{dir_entry.path}] is invalid training type.")
            return False
        return True

    def _is_valid_generation_dir(self, dir_entry: os.DirEntry[str]) -> bool:
        """世代ディレクトリ名として有効か判定する

        ディレクトリ名をYYYYMMDDHHMMSS形式の日時とみなし、有効な日時に変換できるならば、
        有効な世代ディレクトリ名である。

        Args:
            dir_entry (os.DirEntry[str]): 世代ディレクトリ
        Returns:
            bool: 有効な世代ディレクトリならばTrue、そうでないならばFalse
        """
        if not dir_entry.is_dir(follow_symlinks=False):
            return False
        try:
            datetime.strptime(dir_entry.name, "%Y%m%d%H%M%S")
        except ValueError:
            logger.error(f"Directory[{dir_entry.path}] is invalid model.")
            return False
        return True

    async def _get_dirs(self, root: str, depth: int) -> list[str]:
        """正常なモデルディレクトリの一覧を取得する

        Args:
            root (str): ルートディレクトリ
            depth (int): 取得対象深さ
                root=/tmp/Model,
                取得対象=/tmp/Model/training_type/model_name/generation ならば、
                depth = 3
        Returns:
            list[str]: 正常なモデルディレクトリの一覧。
                       以下の条件を満たす場合、正常なモデルディレクトリとする。
                       training_type: "D2D もしくは "D2DB"
                                      シンボリックリンクでないこと
                       model_name: シンボリックリンクでないこと
                       generation: 正当な日付に変換できること
                                   シンボリックリンクでないこと
        """

        def _scan_valid_dirs(path: str, filter_func) -> list[str]:
            """ディレクトリをスキャンしてフィルタリングを実行（スレッドセーフ）"""
            try:
                with os.scandir(path) as items:
                    return [item.path for item in items if filter_func(item)]
            except (FileNotFoundError, PermissionError):
                logger.error(f"{path} is not accessible.")
                return []

        if depth > 1:
            dir_list: list[str] = []
            valid_paths = await anyio.to_thread.run_sync(
                _scan_valid_dirs, root, lambda item: self._is_valid_dir(item, depth)
            )
            for path in valid_paths:
                dir_list += await self._get_dirs(path, depth - 1)
            return dir_list

        return await anyio.to_thread.run_sync(
            _scan_valid_dirs, root, self._is_valid_generation_dir
        )

    async def upsert_latest_link(self, latest_generation_path: str):
        """latestシンボリックリンクを作成・更新する

        latestが存在しない場合は作成する。
        latestが最新へのリンクでない場合は更新する。

        Args:
            latest_generation_path (str): 最新世代のパス
        """
        model_path = Path(latest_generation_path).parent
        latest_link_path = anyio.Path(model_path / "latest")
        try:
            current_target = await latest_link_path.readlink()
            if str(current_target) == latest_generation_path:
                return
            # 既存のリンクを更新
            latest_link_tmp_path = anyio.Path(model_path / "latest_tmp")
            await latest_link_tmp_path.symlink_to(latest_generation_path)
            await latest_link_path.unlink()
            await latest_link_tmp_path.rename(latest_link_path)
        except (OSError, FileNotFoundError):
            # リンクが存在しない場合は新規作成
            await latest_link_path.symlink_to(latest_generation_path)

    async def _add_model_to_db(self, generation_dir: str):
        """モデルを登録する(add_all_generations用内部関数)

        Args:
            generation_dir (str): 世代ディレクトリ
        """
        try:
            await table.add_model(self.conn, generation_dir, True)
        except Exception:
            logger.exception(f"Add model failed. generation_dir=[{generation_dir}]")

    async def add_all_generations(self):
        """全モデル・世代を登録する

        DBに登録する。
        削除中モデルリストファイルに登録されている世代は登録しない。
        """
        deleting_list = await self._get_deleting_target_all_from_file()
        generation_dir_list = await self._get_dirs(
            self.training_data_path.model_dir(), 3
        )
        for generation_dir in generation_dir_list:
            if not any(
                generation_dir.startswith(deleting_path)
                for deleting_path in deleting_list
            ):
                await self._add_model_to_db(generation_dir)

    async def get_deleting_model_all_from_file(self) -> list[str]:
        """削除中モデルリストファイルから削除対象モデルをすべて取得する

        Returns:
            list[str]: 削除対象モデルのリスト、該当なければ[]
        """
        async with self.lock:
            target_file = Path(self.training_data_path.deleting_target_file_path())
            try:
                lines = await readlines(target_file)
            except FileNotFoundError:
                return []

            return [
                item[1]
                for item in [line.replace("\n", "").split(",") for line in lines]
                if item[2] == ""
            ]

    async def register_deleting_model(self, model_path: str):
        """指定のモデルを削除登録する

        Args:
            model_path (str): モデルパス
        """
        (training_type, model_name) = get_model_info_from_path(model_path)
        await self._add_deleting_target_to_file(
            training_type, model_name, "", model_path
        )

        table.delete_model(self.conn, model_name)

        latest_link = Path(model_path) / "latest"
        await anyio.Path(latest_link).unlink(missing_ok=True)

    async def register_deleting_generation(self, generation_path: str):
        """指定の世代を削除登録する

        Args:
            generation_path (str): 世代パス
        """
        (training_type, model_name, generation_name, model_path, __) = (
            get_generation_info_from_path(generation_path)
        )
        await self._add_deleting_target_to_file(
            training_type, model_name, generation_name, generation_path
        )

        table.delete_generation(self.conn, model_name, generation_name)

        model = table.get_generations(
            self.conn,
            SearchModel(
                start=0,
                limit=1,
                filter=FilterModel(
                    items=[
                        FilterItem(field="modelName", operator="=", value=model_name)
                    ]
                ),
                sort=[SortItem(field="executionDate", direction="desc")],
            ),
        )
        if model.total == 0:
            latest_link = Path(model_path) / "latest"
            await anyio.Path(latest_link).unlink(missing_ok=True)
        else:
            await self.upsert_latest_link(model.trainings[0].dir_path)

    async def register_deleting_targets(
        self, target_list: TargetList
    ) -> DeletedModelList:
        """モデル・世代を削除登録する

        Args:
            target_list(TargetList): 削除対象モデル・世代のリスト

        Returns:
            DeletedModelList: 削除したモデルと、ロックのため削除しなかったモデルのリスト
        """
        (
            deletable_models,
            deletable_generations,
            locked_model_result,
            locked_generation_result,
        ) = table.get_deletable_models(self.conn, target_list.items)
        training_model_path = TrainingModelPath(self.training_data_path.model_dir())
        for target in deletable_models:
            await self.register_deleting_model(
                str(training_model_path.model_dir(target["type"], target["modelName"]))
            )
        for target in deletable_generations:
            await self.register_deleting_generation(
                str(
                    training_model_path.generation_dir(
                        target["type"], target["modelName"], target["generationName"]
                    )
                )
            )

        deleted_model_list = TargetList(
            items=[
                GenerationItem(
                    modelName=target["modelName"],
                    generationName=target["generationName"],
                )
                for target in deletable_models + deletable_generations
            ]
        )

        locked_model_list = TargetList(
            items=[
                GenerationItem(
                    modelName=target["modelName"],
                    generationName=target["generationName"],
                )
                for target in locked_model_result + locked_generation_result
            ]
        )

        result = DeletedModelList(
            deleted=deleted_model_list,
            locked=locked_model_list,
        )

        return result

    async def delete_generation_dir(self) -> bool:
        """削除中モデルリストファイルに登録されたモデルをファイル削除する

        Returns:
            bool: 削除対象がなければFalse, あればTrue
        """
        try:
            deleting_target_path = await self._get_deleting_target_from_file()
            if deleting_target_path == "":
                return False
        except TypeError:
            await self._remove_first_line_from_deleting_target_file()
            return True

        try:
            await remove_tree(Path(deleting_target_path))
            logger.info(f"[{deleting_target_path}] deleted.")
        except FileNotFoundError:
            logger.info(f"[{deleting_target_path}] not deleted because not exists.")

        await self._remove_deleting_target_from_file(deleting_target_path)
        return True

    async def make_generation_dir(
        self, training_type: str, model_name: str, base_date: datetime
    ) -> str:
        """世代ディレクトリ作成

        Args:
            training_type (str): トレーニングタイプ
            model_name (str): モデル名
            root_dir (str): ルートディレクトリ
            base_date (datetime): 基準日時、基準日時のディレクトリが作成済みならば
                                n秒後のディレクトリを作成する(最大4秒)

        Returns:
            tuple[str,str]: (世代ディレクトリの日時
                                (YYYYMMDDHHMMSS),
                             作成した世代ディレクトリのパス
                                (/(parent)/YYYYMMDDHHMMSS))
        """
        parent = TrainingModelPath(self.training_data_path.model_dir()).model_dir(
            training_type, model_name
        )
        return await anyio.to_thread.run_sync(
            make_datetime_directory, parent, base_date
        )

    async def set_to_processing(
        self, model_name: str, generation_name: str, execution_date: datetime
    ):
        """モデルを実行中に更新する

        Args:
            model_name (str): モデル名
            model_name (str): モデル名
            generation_name (str): 世代名
            execution_date (int): 開始時間
        """
        table.set_model_to_processing(
            self.conn, model_name, generation_name, int(execution_date.timestamp())
        )

    async def set_to_finished(
        self, model_name: str, generation_name: str, work_dir: str
    ):
        """指定のモデルを正常終了に更新する

        Args:
            model_name (str): モデル名
            generation_name (str): 世代名
            work_dir (str): 作業ディレクトリ
        """
        _, process_time, __, ___ = await cli_log.read_cli_log(
            AiAppPath(work_dir).cli_log_path()
        )
        table.set_model_to_finished(
            self.conn, model_name, generation_name, process_time
        )

    async def set_to_error(
        self,
        model_name: str,
        generation_name: str,
        work_dir: str,
        execution_date: datetime | None = None,
    ):
        """指定のモデルを異常終了に更新する

        Args:
            model_name (str): モデル名
            generation_name (str): 世代名
            work_dir (str): 作業ディレクトリ
            execution_date (datetime | None): 実行日時
        """
        _, process_time, message, __ = await cli_log.read_cli_log(
            AiAppPath(work_dir).cli_log_path()
        )
        table.set_model_to_error(
            self.conn,
            model_name,
            generation_name,
            process_time,
            message,
            execution_date.timestamp() if execution_date else None,
        )

    async def set_to_cancel(self, model_name: str, generation_name: str, work_dir: str):
        """指定のモデルをキャンセルに更新する

        Args:
            model_name (str): モデル名
            generation_name (str): 世代名
            work_dir (str): 作業ディレクトリ
        """
        ai_app_path = AiAppPath(work_dir)
        log_dir = Path(ai_app_path.log_dir())
        log_path = Path(ai_app_path.cli_log_path())

        try:
            _, process_time, message, __ = await cli_log.read_cli_log(log_path)
        except FileNotFoundError:
            # ログファイルが存在しない場合は新規作成
            await makedirs(log_dir)
            await write(
                log_path,
                f"[{datetime.now().strftime('%Y-%m-%d %H:%M:%S,000')}]"
                " INFO Training CLI canceled before running."
                f" status=[{CommandStatus.INTERRUPTION_BY_USER}]\n",
            )
            process_time = 0
            message = cli_log.ERROR_STATE_TABLE[CommandStatus.INTERRUPTION_BY_USER][
                "message"
            ]

        table.set_model_to_cancel(
            self.conn, model_name, generation_name, process_time, message
        )
