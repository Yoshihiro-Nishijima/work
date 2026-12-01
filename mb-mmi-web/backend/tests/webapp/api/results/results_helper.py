"""Results API テスト用の共通ヘルパー関数とクラス

このファイルはresults APIテスト用の共通機能を提供します。
conftest.pyのengineフィクスチャと組み合わせて使用します。

内容:
    - setup_results_test_client: テストクライアントのセットアップヘルパー
    - cleanup_results_test_client: テストクライアントのクリーンアップヘルパー
    - MinimalDeleteQueueService: search_results用の最小限DeleteQueueService
    - create_tool_data: ToolDataディレクトリ構造作成ヘルパー
    - create_tmp_data_dir: Result用のディレクトリ構造作成ヘルパー
    - MockIAIP: IAIPオブジェクトのモック
    - MockHostRecipe: HostRecipeオブジェクトのモック
"""

from pathlib import Path

from fastapi.testclient import TestClient
from webapp.dependencies import (
    aget_settings,
    get_abnormality_threshold_for_request,
    get_data_db,
    get_delete_queue_service,
    get_images_db,
)
from webapp.main import app


def setup_results_test_client(
    data_engine=None,
    images_engine=None,
    settings=None,
    abnormality_threshold=None,
    delete_queue_service=None,
):
    """Results APIテスト用のクライアントをセットアップする

    Args:
        data_engine: Data DBエンジン(オプション)
        images_engine: Images DBエンジン(オプション)
        settings: テスト用Settings(オプション)
        abnormality_threshold: テスト用abnormality_threshold(オプション)
        delete_queue_service: DeleteQueueServiceモック(オプション)

    Returns:
        TestClient: セットアップ済みのテストクライアント

    Note:
        cleanup_results_test_client()で必ずクリーンアップすること
    """
    if data_engine:

        def _get_test_data_db():
            with data_engine.connect() as conn:
                yield conn

        app.dependency_overrides[get_data_db] = _get_test_data_db

    if images_engine:

        def _get_test_images_db():
            with images_engine.connect() as conn:
                yield conn

        app.dependency_overrides[get_images_db] = _get_test_images_db

    if settings:
        app.dependency_overrides[aget_settings] = lambda: settings

    if abnormality_threshold is not None:
        app.dependency_overrides[get_abnormality_threshold_for_request] = (
            lambda: abnormality_threshold
        )

    if delete_queue_service:

        async def _get_test_delete_queue_service():
            return delete_queue_service

        app.dependency_overrides[get_delete_queue_service] = (
            _get_test_delete_queue_service
        )

    return TestClient(app)


def cleanup_results_test_client():
    """Results APIテストクライアントのクリーンアップ"""
    app.dependency_overrides.clear()


class DummyDeleteQueueService:
    """search_results用の最小限DeleteQueueService

    get_result_names()のみを実装した軽量版。
    delete_queue_helpers.pyのDummyDeleteQueueServiceとは異なり、
    引数なしのget_result_names()を持つ。
    """

    def __init__(self, queued_names=None):
        self._queued_names = queued_names or set()

    async def get_result_names(self):
        """削除キュー内のResult名を取得(引数なし版)"""
        return self._queued_names


def create_tool_data(data_dir: Path, name: str = "tool_name") -> Path:
    """ToolDataディレクトリ構造を作成

    Args:
        data_dir: ベースとなるdataディレクトリのパス
        name: ツール名(デフォルト: "tool_name")

    Returns:
        Path: 作成されたToolDataディレクトリのパス
    """
    tool_dir = data_dir / "Tool"
    tool_name_dir = tool_dir / name
    idp_dir = tool_name_dir.joinpath("recexec", "class", "data", "idw", "idp")
    idw_dir = idp_dir.parent

    idp_dir.mkdir(parents=True)

    (tool_name_dir / "record.json").write_text(
        '{"class":"class","idw":"idw","idp":"idp"}'
    )

    (tool_name_dir / "relative_sfov_coordinates.txt").open("w").close()

    tool_name_dir.joinpath("recexec", "mfov_location.txt").write_text(
        "ia_coodinate              : 2, 5, 5000000.0, 5100000.0, 5200000.0, 5300000.0\n"
    )

    idp_dir.with_suffix(".idp").open("w").close()

    idw_dir.with_suffix(".idw").write_text(
        "wafer_size  : 300000000\n"
        "chip_array  : 15,15\n"
        "chip_pitch  : 20000000,20000000\n"
        "map_offset  : 0,0\n"
        "map_origin  : 7,7\n"
    )

    (idp_dir / "IAIP0005").write_text(
        "ia_scan_params            : 0.0, TVx16, 1, "
        "10.0, 12.224, 10.600, 0.22, 0.19, 1, 0.985, 0.990\n"
    )

    return tool_name_dir


def create_tmp_data_dir(path: Path, target: str) -> tuple[Path, Path, Path]:
    """Result用のディレクトリ構造を作成

    Args:
        path: ベースとなるパス(通常はtmp_path)
        target: Resultターゲット名

    Returns:
        tuple[Path, Path, Path]: (data_dir, target_dir, tool_data_dir)のタプル
    """
    data_dir = path / "data"
    result_dir = data_dir / "Result"
    target_dir = result_dir / target

    target_dir.mkdir(parents=True)

    return data_dir, target_dir, create_tool_data(data_dir)


class MockIAIP:
    """IAIPオブジェクトのモック

    get_host_recipe().iaips[n]のモックとして使用
    """

    nm_per_pixel = 10.0
    scan_mode = "TVx16"
    frame = 1


class MockHostRecipe:
    """HostRecipeオブジェクトのモック

    get_host_recipe()のモックとして使用

    Args:
        iaip_id: IAIPのID(デフォルト: 5)
    """

    def __init__(self, iaip_id: int = 5):
        self.iaips = {iaip_id: MockIAIP()}
