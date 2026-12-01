import logging
from pathlib import Path
from typing import TYPE_CHECKING

import anyio
import orjson

from mbmmi.env import Settings
from mbmmi.model.path import ADCModelPath

if TYPE_CHECKING:
    from mbmmi.model.table import Model

logger = logging.getLogger(__name__)


class ModelRecord:
    """Model の record.json 定義."""

    def __init__(
        self,
        model_name: str,
        type: str,
        created_date: int,
        dataset_name: str,
        last_modified_date: int,
        status: int,
    ) -> None:
        """ModelRecord を初期化.

        Args:
            model_name: モデル名
            type: モデルタイプ
            created_date: 作成日時 (エポック秒)
            dataset_name: データセット名
            last_modified_date: 最終更新日時 (エポック秒)
            status: ステータス
        """
        self.model_name = model_name
        self.type = type
        self.created_date = created_date
        self.dataset_name = dataset_name
        self.last_modified_date = last_modified_date
        self.status = status

    @classmethod
    def from_model(cls, model: "Model") -> "ModelRecord":
        """Model から ModelRecord を生成.

        Args:
            model: Model インスタンス

        Returns:
            ModelRecord インスタンス
        """
        return cls(
            model_name=model.model_name,
            type=model.type,
            created_date=model.created_date,
            dataset_name=model.dataset_name,
            last_modified_date=model.last_modified_date,
            status=int(model.status),
        )

    def to_dict(self) -> dict[str, str | int]:
        """JSON シリアライズ用の辞書を返す.

        Returns:
            camelCase フィールド名の辞書
        """
        return {
            "modelName": self.model_name,
            "type": self.type,
            "createdDate": self.created_date,
            "datasetName": self.dataset_name,
            "lastModifiedDate": self.last_modified_date,
            "status": self.status,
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
        model_path = ADCModelPath(Path(settings.adc_model_path(self.model_name)))
        record_path = model_path.record()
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
        model_path = ADCModelPath(Path(settings.adc_model_path(self.model_name)))
        record_path = model_path.record()
        record_path_tmp = record_path.with_suffix(".json.tmp")
        await anyio.to_thread.run_sync(record_path_tmp.rename, record_path)

    async def cleanup_tmp(self, settings: Settings) -> None:
        """一時ファイルを削除.

        Two-Phase Commit パターンで使用する。
        DBロールバック時に呼び出す。

        Args:
            settings: Settings インスタンス
        """
        model_path = ADCModelPath(Path(settings.adc_model_path(self.model_name)))
        record_path = model_path.record()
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

        async def _write_json() -> None:
            json_bytes = orjson.dumps(self.to_dict(), option=orjson.OPT_INDENT_2)
            async with await anyio.open_file(record_path, "wb") as f:
                await f.write(json_bytes)

        try:
            await _write_json()
        except Exception:
            logger.exception(f"Failed to write Model record.json: {record_path}")
            raise

    @classmethod
    def read(cls, path: Path) -> "ModelRecord | None":
        """record.json から ModelRecord を読み込む.

        Args:
            path: record.json のパス

        Returns:
            ModelRecord インスタンスまたは None (読み込み失敗時)
        """
        try:
            with open(path, "rb") as f:
                data = orjson.loads(f.read())

            return cls(
                model_name=data["modelName"],
                type=data["type"],
                created_date=data["createdDate"],
                dataset_name=data["datasetName"],
                last_modified_date=data["lastModifiedDate"],
                status=data["status"],
            )
        except Exception as e:
            logger.warning(f"Failed to read Model record.json: {path}, error: {e}")
            return None
