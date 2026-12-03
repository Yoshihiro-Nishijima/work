import logging
from pathlib import Path
from typing import TYPE_CHECKING

import anyio
import orjson

from mbmmi.dataset.path import DatasetPath
from mbmmi.env import Settings

if TYPE_CHECKING:
    from mbmmi.dataset.table import Dataset

logger = logging.getLogger(__name__)


class DatasetRecord:
    """Dataset の record.json 定義."""

    def __init__(
        self,
        dataset_name: str,
        dataset_type: str,
        created_date: int,
        last_modified_date: int,
    ) -> None:
        """DatasetRecord を初期化.

        Args:
            dataset_name: データセット名
            dataset_type: データセットタイプ
            created_date: 作成日時 (エポック秒)
            last_modified_date: 最終更新日時 (エポック秒)
        """
        self.dataset_name = dataset_name
        self.dataset_type = dataset_type
        self.created_date = created_date
        self.last_modified_date = last_modified_date

    @classmethod
    def from_dataset(cls, dataset: "Dataset") -> "DatasetRecord":
        """Dataset から DatasetRecord を生成.

        Args:
            dataset: Dataset インスタンス

        Returns:
            DatasetRecord インスタンス
        """
        return cls(
            dataset_name=dataset.dataset_name,
            dataset_type=dataset.dataset_type,
            created_date=dataset.created_date,
            last_modified_date=dataset.last_modified_date,
        )

    def to_dict(self) -> dict[str, str | int]:
        """JSON シリアライズ用の辞書を返す.

        Returns:
            camelCase フィールド名の辞書
        """
        return {
            "datasetName": self.dataset_name,
            "datasetType": self.dataset_type,
            "createdDate": self.created_date,
            "lastModifiedDate": self.last_modified_date,
        }

    async def write_tmp(self, settings: Settings) -> Path:
        """一時 record.json ファイルに書き込む.

        Two-Phase Commit パターンで使用する。
        DBコミット後に promote() で正式なファイルに昇格させる。

        Args:
            settings: Settings インスタンス

        Returns:
            作成した一時ファイルのパス
        """
        dataset_path = DatasetPath(
            settings.dataset_dir,
            self.dataset_type,
            self.dataset_name,
        )
        record_path = dataset_path.record()
        record_path_tmp = record_path.with_suffix(".json.tmp")
        await self._write_to_path(record_path_tmp)
        return record_path_tmp

    async def finalize_tmp(self, settings: Settings) -> None:
        """一時ファイルを正式な record.json に昇格.

        Two-Phase Commit パターンで使用する。
        DBコミット成功後に呼び出す。

        Args:
            settings: Settings インスタンス
        """
        dataset_path = DatasetPath(
            settings.dataset_dir,
            self.dataset_type,
            self.dataset_name,
        )
        record_path = dataset_path.record()
        record_path_tmp = record_path.with_suffix(".json.tmp")
        await anyio.to_thread.run_sync(record_path_tmp.rename, record_path)

    async def cleanup_tmp(self, settings: Settings) -> None:
        """一時ファイルを削除.

        Two-Phase Commit パターンで使用する。
        DBロールバック時に呼び出す。

        Args:
            settings: Settings インスタンス
        """
        dataset_path = DatasetPath(
            settings.dataset_dir,
            self.dataset_type,
            self.dataset_name,
        )
        record_path = dataset_path.record()
        record_path_tmp = record_path.with_suffix(".json.tmp")
        await anyio.to_thread.run_sync(lambda: record_path_tmp.unlink(missing_ok=True))

    async def _write_to_path(self, record_path: Path) -> None:
        """指定されたパスに record.json を書き込む.

        内部メソッド。

        Args:
            record_path: 書き込み先のパス
        """
        # ディレクトリが存在しない場合は作成
        await anyio.to_thread.run_sync(
            lambda: record_path.parent.mkdir(parents=True, exist_ok=True)
        )

        try:
            json_bytes = orjson.dumps(self.to_dict(), option=orjson.OPT_INDENT_2)
            async with await anyio.open_file(record_path, "wb") as f:
                await f.write(json_bytes)
        except Exception:
            logger.exception(f"Failed to write Dataset record.json: {record_path}")
            raise

    @classmethod
    def read(cls, path: Path) -> "DatasetRecord | None":
        """record.json から DatasetRecord を読み込む.

        Args:
            path: record.json のパス

        Returns:
            DatasetRecord インスタンスまたは None (読み込み失敗時)
        """
        try:
            with open(path, "rb") as f:
                data = orjson.loads(f.read())

            return cls(
                dataset_name=data["datasetName"],
                dataset_type=data["datasetType"],
                created_date=data["createdDate"],
                last_modified_date=data["lastModifiedDate"],
            )
        except Exception as e:
            logger.warning(f"Failed to read Dataset record.json: {path}, error: {e}")
            return None
