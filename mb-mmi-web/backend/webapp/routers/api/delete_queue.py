from typing import TypedDict

import orjson
from fastapi import APIRouter, Response, status
from fastapi.responses import ORJSONResponse
from pydantic import BaseModel, ValidationError
from sqlalchemy import Connection, select
from sqlalchemy import delete as sql_delete

from mbmmi.db.query import SearchModel
from mbmmi.delete_queue.delete_file_manager import (
    move_result_trash,
    move_tooldata_trash,
    restore_result_trash,
    restore_tooldata_trash,
)
from mbmmi.delete_queue.queue_manager import (
    DeleteProgressRecord,
    DeleteQueueService,
)
from mbmmi.result import Result
from mbmmi.tool_data.table import TOOLData
from mbmmi.util.queue_manager import DeleteJobOutcome, JobStatus, RetryJobOutcome
from webapp.dependencies import (
    DataDBDep,
    DeleteQueueServiceDep,
    SettingsDep,
)
from webapp.logging import logger

DeleteProgressPage = TypedDict(
    "DeleteProgressPage", {"total": int, "results": list[DeleteProgressRecord]}
)


router = APIRouter()


async def _restore_trash_paths(
    settings: SettingsDep, trash_paths: list[str], is_result: bool
) -> None:
    """削除用ディレクトリへの移動に失敗した場合のロールバックを実行する。

    Args:
        settings (SettingsDep): 設定(復元コマンドに利用)
        trash_paths (list[Path]): 削除ディレクトリパス一覧
        is_result (bool): Resultの場合True、ToolDataの場合False
    """
    for path in trash_paths:
        if is_result:
            process = await restore_result_trash(settings, path)
        else:
            process = await restore_tooldata_trash(settings, path)
        if process.returncode != 0:
            logger.error(
                "Restore from trash failed for %s: %s",
                path,
                process.stderr,
            )


async def _rollback_failed_files(
    settings: SettingsDep,
    failed_results: list[dict],
    failed_tooldatas: list[dict],
) -> None:
    """キュー追加に失敗したファイルを元に戻す。

    Args:
        settings (SettingsDep): 設定(パス生成に利用)
        failed_results (list[dict]): 失敗した Result の辞書リスト
        failed_tooldatas (list[dict]): 失敗した ToolData の辞書リスト

    """
    for td in failed_tooldatas:
        await _restore_trash_paths(
            settings, [settings.tool_data_trash_path(td["name"]).__fspath__()], False
        )

    for r in failed_results:
        await _restore_trash_paths(
            settings, [settings.result_trash_path(r["name"]).__fspath__()], True
        )

    return


def _delete_from_db(
    conn: Connection,
    success_results: list[dict],
    success_tooldatas: list[dict],
) -> ORJSONResponse | None:
    """DBから削除を実行する。

    Args:
        conn (Connection): data.db接続
        success_results (list[dict]): 削除する Result の辞書リスト
        success_tooldatas (list[dict]): 削除する ToolData の辞書リスト

    Returns:
        ORJSONResponse | None: エラー時は ORJSONResponse、成功時は None
    """
    try:
        for td in success_tooldatas:
            conn.execute(sql_delete(TOOLData).where(TOOLData.name == td["name"]))
            logger.info("Delete ToolData(DB). %s", td["name"])
        for result in success_results:
            conn.execute(sql_delete(Result).where(Result.name == result["name"]))
            logger.info("Delete Result(DB). %s", result["name"])
        conn.commit()
    except Exception as e:
        logger.exception(
            "Failed to access the recipe information DB.",
        )
        return ORJSONResponse(
            {"error": f"Failed to access the recipe information DB. {e!s}"},
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )
    return None


class DeleteQueueNames(BaseModel):
    """削除キュー追加リクエストモデル"""

    result_names: list[str] | None = None
    tooldata_names: list[str] | None = None


class Names(BaseModel):
    """名前リストリクエストモデル"""

    names: list[str]


def _fetch_and_validate_targets(
    conn: Connection,
    tool_data_names: list[str],
    result_names: list[str],
) -> tuple[list[dict], list[dict]] | ORJSONResponse:
    """削除対象をDBから取得してバリデーション.

    Args:
        conn: data.db接続
        tool_data_names: 削除対象ToolData名リスト
        result_names: 削除対象Result名リスト

    Returns:
        成功時: (tool_datas, results) のタプル
        失敗時: ORJSONResponse
    """
    tool_datas: list[dict] = []
    results: list[dict] = []

    # 削除対象ToolData取得
    if tool_data_names:
        tool_datas = list(
            conn.execute(select(TOOLData).where(TOOLData.name.in_(tool_data_names)))
            .mappings()
            .all()
        )
        # 該当 ToolData 無し
        if not tool_datas:
            return ORJSONResponse(
                {"error": f"TOOLDatas '{tool_data_names}' not found"},
                status_code=status.HTTP_404_NOT_FOUND,
            )

        # ロック中が含まれているか確認
        if any(td["isLocked"] >= 1 for td in tool_datas):
            return ORJSONResponse(
                {
                    "error": (
                        "Failed to delete the ToolData data. \r\n"
                        "Please confirm the  ToolData data is not locked."
                    )
                },
                status_code=status.HTTP_423_LOCKED,
            )

        # ToolDataに紐づくResult取得
        results = list(
            conn.execute(select(Result).where(Result.tool_data.in_(tool_data_names)))
            .mappings()
            .all()
        )

    # 削除対象Result取得(重複を避けるためToolData削除分は除外)
    if result_names:
        additional_results = list(
            conn.execute(
                select(Result).where(
                    Result.name.in_(result_names),
                    Result.tool_data.not_in(tool_data_names)
                    if tool_data_names
                    else True,
                )
            )
            .mappings()
            .all()
        )
        results.extend(additional_results)

    if not results:
        # 該当 Result 無し
        return ORJSONResponse(
            {"error": f"Results '{result_names}' not found"},
            status_code=status.HTTP_404_NOT_FOUND,
        )

    # ロック中が含まれているか確認
    if any(result["isLocked"] >= 1 for result in results):
        return ORJSONResponse(
            {
                "error": (
                    "Failed to delete the Result data. \r\n"
                    "Please confirm the Result data is not locked."
                )
            },
            status_code=status.HTTP_423_LOCKED,
        )

    return tool_datas, results


async def _move_to_trash(
    settings: SettingsDep,
    tool_datas: list[dict],
    results: list[dict],
) -> None | ORJSONResponse:
    """削除用フォルダへファイル移動.

    Args:
        settings: 設定(パス生成に利用)
        tool_datas: ToolDataリスト
        results: Resultリスト

    Returns:
        成功時: None
        失敗時: ORJSONResponse
    """
    # ロールバック用ファイル移動履歴(Trashパスリスト)
    result_trashs: list[str] = []
    tooldata_trashs: list[str] = []

    try:
        for td in tool_datas:
            src = settings.tool_data_path(td["name"]).__fspath__()
            process = await move_tooldata_trash(settings, src)
            if process.returncode != 0:
                # 失敗時はこれまでに移動したファイルをロールバック
                if tooldata_trashs:
                    await _restore_trash_paths(settings, tooldata_trashs, False)
                logger.error(
                    "Move to trash failed for ToolData %s: %s",
                    td["name"],
                    process.stderr,
                )
                if process.returncode == 3:
                    # 排他ロック失敗
                    return ORJSONResponse(
                        {"error": "Data is in use. \r\nPlease try again later."},
                        status_code=status.HTTP_409_CONFLICT,
                    )
                return ORJSONResponse(
                    {"error": f"Failed to move ToolData '{td['name']}' to trash."},
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                )
            tooldata_trashs.append(
                settings.tool_data_trash_path(td["name"]).__fspath__()
            )

        for result in results:
            src = settings.result_path(result["name"]).__fspath__()
            process = await move_result_trash(settings, src)
            if process.returncode != 0:
                # 失敗時はこれまでに移動したファイルをロールバック
                if tooldata_trashs:
                    await _restore_trash_paths(settings, tooldata_trashs, False)
                if result_trashs:
                    await _restore_trash_paths(settings, result_trashs, True)
                logger.error(
                    "Move to trash failed for Result %s: %s",
                    result["name"],
                    process.stderr,
                )
                if process.returncode == 3:
                    # 排他ロック失敗
                    return ORJSONResponse(
                        {"error": "Data is in use. \r\nPlease try again later."},
                        status_code=status.HTTP_409_CONFLICT,
                    )
                return ORJSONResponse(
                    {"error": f"Failed to move Result '{result['name']}' to trash."},
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                )
            result_trashs.append(
                settings.result_trash_path(result["name"]).__fspath__()
            )

    except Exception as e:
        # ファイル移動失敗時はロールバック
        if tooldata_trashs:
            await _restore_trash_paths(settings, tooldata_trashs, False)
        if result_trashs:
            await _restore_trash_paths(settings, result_trashs, True)

        logger.exception(f"Failed to move files to trash: {type(e)} {e!s}")
        return ORJSONResponse(
            {"error": f"Failed to move files to trash: {e!s}"},
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


@router.post(
    "",
    summary="Add Delete Queue",
    responses={
        201: {"description": "削除キュー追加成功(一部失敗含む)"},
        401: {"description": "セッション不正"},
        404: {"description": "該当データなし"},
        423: {"description": "ロック中"},
        409: {"description": "排他ロック中"},
    },
)
async def add(
    req_param: DeleteQueueNames,
    conn: DataDBDep,
    dq: DeleteQueueServiceDep,
    settings: SettingsDep,
) -> ORJSONResponse:
    """削除キュー追加.

    Args:
        req_param: 削除キュー追加対象 Results/ToolData 名リスト
        conn: data.db接続DI
        dq: 削除キューマネージャDI
        settings: 設定DI

    Returns:
        ORJSONResponse:
            - 201: 追加成功(部分成功含む)。ボディは {"error": "<失敗名カンマ区切り>"},
                失敗がなければ空文字。
            - 4xx/5xx: 追加不可。ボディは {"error": "<メッセージ>"}.
    """
    result_names = req_param.result_names or []
    tool_data_names = req_param.tooldata_names or []

    try:
        # 最後のResultのToolData取得
        last_result_tooldatas = await _get_last_result_tooldata(result_names, conn, dq)
        tool_data_names.extend(last_result_tooldatas)

        # 削除対象をDBから取得してバリデーション
        targets = _fetch_and_validate_targets(conn, tool_data_names, result_names)
        if isinstance(targets, ORJSONResponse):
            return targets
        tool_datas, results = targets

        # コマンド呼び出しで対象ディレクトリを削除用ディレクトリに移動(排他ロック付き)
        move_result = await _move_to_trash(settings, tool_datas, results)
        if isinstance(move_result, ORJSONResponse):
            return move_result

        # 削除キュー追加(DeleteQueueService に委譲)
        # valkeyに追加する都合上ロールバックできないので
        # 途中で失敗しても最後まで進める
        fail_names = await dq.add(results, tool_datas)

        # レシピDBから削除
        success_results = [r for r in results if r["name"] not in fail_names]
        success_tooldatas = [td for td in tool_datas if td["name"] not in fail_names]
        error_response = _delete_from_db(conn, success_results, success_tooldatas)
        if error_response is not None:
            return error_response

        # キュー追加失敗したファイルの移動を元に戻す
        if fail_names:
            failed_results = [r for r in results if r["name"] in fail_names]
            failed_tooldatas = [td for td in tool_datas if td["name"] in fail_names]
            await _rollback_failed_files(settings, failed_results, failed_tooldatas)

        return ORJSONResponse(
            {"error": ",".join(fail_names)},
            status_code=status.HTTP_201_CREATED,
        )
    except FileNotFoundError as e:
        # ディレクトリが存在しない
        logger.warning(f"Directory not found: {e!s}")
        return ORJSONResponse(
            {"error": f"Target directory not found: {e!s}"},
            status_code=status.HTTP_404_NOT_FOUND,
        )
    except ValidationError as e:
        return ORJSONResponse(
            content=orjson.loads(
                e.json(include_context=False, include_url=False, include_input=False)
            ),
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        )
    except Exception as e:
        logger.exception(f"{type(e)} {e!s}")
        return ORJSONResponse(
            {"error": f"Failed to add delete queue '{result_names}': {e!s}"},
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


@router.post(
    "/search",
    summary="Search Delete Queue",
    response_model=DeleteProgressPage,
    responses={
        200: {"description": "削除キュー一覧取得成功"},
        400: {"description": "検索条件不正"},
        401: {"description": "セッション不正"},
    },
)
async def search(
    model: SearchModel,
    dq: DeleteQueueServiceDep,
    conn: DataDBDep,
):
    """削除キュー一覧取得

    Args:
        model (SearchModel): 検索条件(filter,start,limit)
        dq (DeleteQueueService): 削除キューマネージャDI
        conn (Connection): data.db接続DI

    Returns:
        (DeleteProgressPage): 削除キュー進捗情報リスト
    """
    # 削除キュー一覧取得(登録順=list_jobsソート順)
    results: list[DeleteProgressRecord] = await dq.search(model)

    # 各レコードにrestorableプロパティを追加
    for record in results:
        record["restorable"] = await _check_restorable(record, dq, conn)

    return ORJSONResponse({"total": len(results), "results": results})


@router.delete(
    "/{name}",
    summary="Delete Delete Queue",
    responses={
        200: {"description": "削除成功"},
        401: {"description": "セッション不正"},
        409: {"description": "Resultの無いToolDataまたはToolDataの無いResultの場合"},
        423: {"description": "実行中、失敗状態でキャンセル不可"},
    },
)
async def delete(
    name: str,
    dq: DeleteQueueServiceDep,
    conn: DataDBDep,
    settings: SettingsDep,
):
    """削除キュー削除
    - フロントエンド側では「リストア」機能に対応しているのでメッセージもそれに寄せる

    Args:
        name (str): Result/ToolData名
        dq (DeleteQueueService): 削除キューマネージャDI
        conn (Connection): data.db接続DI
        settings (SettingsDep): 設定DI

    Returns:
        ORJSONResponse: 正常時は空. エラー時はエラー内容.
    """
    try:
        is_result = await dq.is_result(name)
        if is_result:
            # Result削除
            outcome, _ = await dq.delete_result(name, conn, settings)
        else:
            # ToolData削除
            outcome = await dq.delete_tooldata(name, conn, settings)

        if outcome == DeleteJobOutcome.DELETED:
            # 削除成功: 200
            return Response()

        if outcome == DeleteJobOutcome.NOT_FOUND:
            # 既に処理済: 423
            return ORJSONResponse(
                {"error": ("Data has been restored.")},
                status_code=status.HTTP_423_LOCKED,
            )

        if outcome == DeleteJobOutcome.INCONSISTENT:
            # 関連ToolData/Resultがない場合はエラー応答
            target = "Result" if is_result else "Tool"
            related = "Tool" if is_result else "Result"
            return ORJSONResponse(
                {
                    "error": (
                        f"The restore failed because the {related} Data associated \r\n"
                        f"with the target {target} Data has been deleted."
                    )
                },
                status_code=status.HTTP_409_CONFLICT,
            )
        if outcome == DeleteJobOutcome.INVALID_STATE:
            # 削除待ち状態ではないため削除不可
            return ORJSONResponse(
                {
                    "error": (
                        "This data cannot be restored. \r\n"
                        "Please confirm the data is not in deleting or delete failed state."
                    )
                },
                status_code=status.HTTP_423_LOCKED,
            )
        if outcome == DeleteJobOutcome.FILE_FAILED:
            # ファイル操作失敗
            return ORJSONResponse(
                {"error": ("Failed to access the data.")},
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
        if outcome == DeleteJobOutcome.DB_FAILED:
            # DBレコード復元失敗
            return ORJSONResponse(
                {"error": ("Failed to access the recipe information DB.")},
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        # 想定外 (理論上到達しない)
        return ORJSONResponse(
            {"error": f"Unexpected outcome delete queue '{name}': {outcome}"},
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )
    except Exception as e:
        logger.exception(f"Failed to restore '{name}': {type(e).__name__}: {e!s}")
        return ORJSONResponse(
            {"error": f"Failed to restore '{name}': {e!s}"},
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


@router.post(
    "/last-result-tooldata",
    summary="Get ToolData include Last Result.",
    response_model=list[str],
    responses={
        200: {"description": "取得成功(該当がない場合も)"},
        401: {"description": "セッション不正"},
    },
)
async def get_last_result_tooldata(
    req_param: Names, conn: DataDBDep, dq: DeleteQueueServiceDep
):
    """最終Resultが含まれているToolData取得

    Args:
        req_param (DeleteQueueNames): 削除キュー追加対象 Results 名リスト
        conn (DataDBDep): data.db接続DI
        dq (DeleteQueueService): 削除キューマネージャDI

    Returns:
        ORJSONResponse: ToolData名リスト. 該当がない場合は空リスト
    """
    names = req_param.names
    last_tooldata: list[str] = await _get_last_result_tooldata(names or [], conn, dq)
    return ORJSONResponse(last_tooldata, status_code=status.HTTP_200_OK)


async def _check_restorable(
    record: DeleteProgressRecord,
    dq: DeleteQueueService,
    conn: Connection,
) -> bool:
    """削除キューレコードがリストア可能かチェック

    Args:
        record (DeleteProgressRecord): 削除キュー進捗レコード
        dq (DeleteQueueService): 削除キューマネージャ
        conn (Connection): data.db接続

    Returns:
        bool: リストア可能な場合True
    """
    if record["deleteStatus"] != JobStatus.QUEUED:
        # キュー状態以外はリストア不可
        return False

    # Resultかどうか判定(nameフィールドの有無で判断)
    is_result = "name" in record and record["name"] is not None
    tool_data_name = record.get("toolData")
    if is_result:
        # (1) Resultの場合
        # 関連ToolDataを取得
        if not tool_data_name:
            return False

        # 関連ToolDataのdeleteStatusがQueueかチェック
        tooldata_job = await dq.get_job(tool_data_name)
        if tooldata_job and tooldata_job.status == JobStatus.QUEUED:
            return True

        # 関連ToolDataがDBに存在するかチェック
        tooldata_exists = conn.execute(
            select(TOOLData).where(TOOLData.name == tool_data_name)
        ).first()
        if tooldata_exists:
            return True

        return False
    else:
        # (2) ToolDataの場合
        if not tool_data_name:
            return False

        # このToolDataに紐づく削除キュー内のResultを確認
        queued_result_names = await dq.get_result_names(tool_data_name)
        if queued_result_names:
            # 削除キュー内に関連Resultが存在する
            return True

        return False


async def _get_last_result_tooldata(
    result_names: list[str], conn: Connection, dq: DeleteQueueService
) -> list[str]:
    """最終Resultが含まれているToolData取得

    Args:
        result_names (list[str]): Results 名リスト
        conn (Connection): data.db接続
        dq (DeleteQueueService): 削除キューマネージャ

    Returns:
        list[str]: ToolData名リスト. 該当がない場合は空リスト
    """
    last_tooldata: list[str] = []

    # 指定ResultのToolData取得
    tool_data_list: list[str] = (
        conn.execute(
            select(Result.tool_data)
            .where(Result.name.in_(result_names))
            .group_by(Result.tool_data)
        )
        .scalars()
        .all()
    )
    # 各ToolData毎に指定された以外のResultNameを取得
    for tool_data in tool_data_list:
        remain_result_name: list[str] = (
            conn.execute(
                select(Result.name).where(
                    Result.tool_data == tool_data, Result.name.not_in(result_names)
                )
            )
            .scalars()
            .all()
        )
        if len(remain_result_name) == 0:
            # 最終Result
            last_tooldata.append(tool_data)
            continue

        # これらのResultNameが削除キューにないかチェック
        # 削除キューに含まれているResultNameを取得
        queued_names = await dq.get_result_names(tool_data)
        if len(queued_names) == 0:
            # 削除キューに含まれていないので最終Resultではない
            continue

        if all(r in queued_names for r in remain_result_name):
            # 全て削除キューに含まれているので最終Result
            last_tooldata.append(tool_data)
    return last_tooldata


@router.post(
    "/{name}/retry",
    summary="Retry Delete Queue.",
    responses={
        200: {"description": "リトライ成功(削除キュー追加)"},
        401: {"description": "セッション不正"},
        404: {"description": "該当なし"},
        423: {"description": "失敗状態以外でリトライ不可"},
    },
)
async def retry(name: str, dq: DeleteQueueServiceDep):
    """削除リトライ

    Args:
        name (str): Result/ToolData名
        dq (DeleteQueueService): 削除キューマネージャDI
    """
    outcome = await dq.retry(name)
    if outcome == RetryJobOutcome.NOT_FOUND:
        return Response(status_code=status.HTTP_404_NOT_FOUND)
    if outcome == RetryJobOutcome.INVALID_STATE:
        return Response(status_code=status.HTTP_423_LOCKED)
    return Response()
