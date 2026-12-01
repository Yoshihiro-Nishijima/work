from os import PathLike, fspath
from os.path import expanduser
from pathlib import Path, PurePath
from typing import Annotated, overload

from pydantic import DirectoryPath, Field, PlainValidator
from pydantic_settings import BaseSettings, SettingsConfigDict

from mbmmi.config._utils import validate_directory
from mbmmi.training.path import TrainingModelPath

from .config import ConfigPath
from .model import D2DModelPath
from .result import ResultPath
from .tool_data import TOOLDataPath


class _ValkeySettings(BaseSettings):
    """Valkey接続設定(.env の VALKEY_* を読み込む)."""

    model_config = SettingsConfigDict(
        env_file=Path(__file__).parents[1] / ".env",
        env_prefix="VALKEY_",
        extra="ignore",
    )

    host: str = "localhost"
    port: int = 6379


def _load_valkey_config() -> dict[str, str | int]:
    valkey_settings = _ValkeySettings()
    return {"host": valkey_settings.host, "port": valkey_settings.port}


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=Path(__file__).parents[1] / ".env", env_prefix="MMI_", extra="ignore"
    )

    bin_dir: Annotated[DirectoryPath, PlainValidator(validate_directory)] = Field(
        default_factory=lambda: "~/mb/bin"
    )
    config_dir: Annotated[DirectoryPath, PlainValidator(validate_directory)] = Field(
        default_factory=lambda: "~/mb/config"
    )
    data_dir: Annotated[DirectoryPath, PlainValidator(validate_directory)] = Field(
        default_factory=lambda: "~/mmi/data"
    )
    log_dir: Annotated[DirectoryPath, PlainValidator(validate_directory)] = Field(
        default_factory=lambda: "~/mb/log"
    )
    master_dir: Annotated[DirectoryPath, PlainValidator(validate_directory)] = Field(
        default_factory=lambda: "~/mb/master"
    )
    run_dir: Annotated[DirectoryPath, PlainValidator(validate_directory)] = Field(
        default_factory=lambda: "/run/mmi"
    )
    tmp_dir: Annotated[DirectoryPath, PlainValidator(validate_directory)] = Field(
        default_factory=lambda: ("~/mb/tmp")
    )
    engine_dir: Annotated[DirectoryPath, PlainValidator(validate_directory)] = Field(
        default_factory=lambda: "~/mb/engine"
    )

    training_data_dir: Annotated[DirectoryPath, PlainValidator(validate_directory)] = (
        Field(default_factory=lambda: "~/mmi/ai_training/data")
    )

    training_api_origin: str = Field(default="http://127.0.0.1:8090")

    analysis_viewer_snapshot_idle_ttl_sec: int = Field(default=21600, ge=1)
    analysis_viewer_snapshot_cleanup_interval_sec: int = Field(default=900, ge=1)

    valkey_config: dict[str, str | int] = Field(default_factory=_load_valkey_config)

    @classmethod
    def load_valkey_config(cls) -> dict[str, str | int]:
        return _load_valkey_config()

    @property
    def mmi_command(self) -> str:
        return fspath(self.bin_dir / "mb-mmi")

    @property
    def reupload_bin(self) -> str:
        return fspath(self.bin_dir / "re-upload")

    @property
    def mmi_data_command(self) -> str:
        """データファイル操作コマンド
        - mb-mmi-data move $1 $2
          - $1: Tool/Resultデータディレクトリフルパス
          - $2: tool-data/result-data
          - $1のディレクトリを Trashディレクトリに移動. 移動処理中は排他ロック.
        - mb-mmi-data restore $1 $2
          - $1: Tool/Result Trashディレクトリフルパス
          - $2: tool-data/result-data
          - $1のディレクトリをデータディレクトリに移動. 移動処理中は排他ロック.
        - mb-mmi-data delete $1
          - $1: ディレクトリフルパス
          - $1のディレクトリを削除
        - コマンドの返り値
          - 正常終了:0
          - エラーで異常終了:1、標準エラーにエラーメッセージを出力する
          - フォルダの排他ロック失敗:3、標準エラーにエラーメッセージを出力する

        Returns:
             str: コマンドパス
        """
        return fspath(self.bin_dir / "mb-mmi-data")

    @property
    def trainadc_engine(self) -> str:
        return fspath(self.engine_dir / "train-adc")

    @property
    def cephfs_hdd(self) -> str:
        return expanduser("~/mmi/cephfs")

    def to_cephfs_hdd(self, path: str | PathLike[str]) -> PurePath:
        try:
            return self.cephfs_hdd / PurePath(path).relative_to(self.data_dir)
        except ValueError:
            return PurePath(path)

    @property
    def result_dir(self) -> str:
        return fspath(self.data_dir / "Result")

    @property
    def tool_dir(self):
        return fspath(self.data_dir / "Tool")

    @property
    def dataset_dir(self):
        return fspath(self.data_dir / "Dataset")

    @property
    def training_model_dir(self) -> str:
        return fspath(self.training_data_dir / "Model")

    def config_path(self):
        return ConfigPath(self.config_dir)

    def d2db_model_path(self, name: str | None = None) -> Path:
        return (
            self.data_dir.joinpath("Model", "D2DB", name)
            if name is not None
            else self.data_dir.joinpath("Model", "D2DB")
        )

    @overload
    def d2d_model_path(self) -> Path: ...
    @overload
    def d2d_model_path(self, name: str) -> D2DModelPath: ...

    def d2d_model_path(self, name: str | None = None):
        return (
            D2DModelPath(self.data_dir.joinpath("Model", "D2D", name))
            if name is not None
            else self.data_dir.joinpath("Model", "D2D")
        )

    def adc_model_path(self, name: str | None = None) -> Path:
        return (
            self.data_dir.joinpath("Model", "ADC", name)
            if name is not None
            else self.data_dir.joinpath("Model", "ADC")
        )

    def result_path(self, name: str):
        return ResultPath(Path(self.result_dir).joinpath(name))

    def result_trash_path(self, name: str):
        return ResultPath(Path(self.result_dir).joinpath("trash", name))

    def tool_data_path(self, name: str):
        return TOOLDataPath(Path(self.tool_dir).joinpath(name))

    def tool_data_trash_path(self, name: str):
        return TOOLDataPath(Path(self.tool_dir).joinpath("trash", name))

    def training_model_path(self):
        return TrainingModelPath(self.training_model_dir)

    def tmp_training_model_path(self):
        return TrainingModelPath(self.tmp_training_model_dir)

    @property
    def tmp_path(self):
        return fspath(self.tmp_dir)

    @property
    def data_db(self):
        return self.run_dir / "data.db"

    @property
    def design_db(self):
        return self.run_dir / "design.db"

    @property
    def user_db(self):
        return self.master_dir / "user.db"

    @property
    def model_db(self):
        return self.master_dir / "model.db"

    @property
    def dataset_db(self):
        return self.master_dir / "dataset.db"

    @property
    def job_list(self):
        return self.run_dir / "job-list.json"

    @property
    def storage_usage(self):
        return self.run_dir / "storage.json"

    @property
    def no_auth_clients(self):
        return [
            # 学習GUI
            "192.168.254.199",
        ]


_settings: Settings


def init_settings() -> None:
    global _settings
    _settings = Settings()


def get_settings() -> Settings:
    return _settings


async def aget_settings() -> Settings:
    return _settings
