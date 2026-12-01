"""非同期専用の一時ディレクトリ作成ラッパー

非同期の ``async with`` で利用できるコンテキストマネージャを提供。
イベントループをブロックしないように ``anyio.to_thread`` で
作成・削除処理を別スレッドで実行。

使用例:

    async with TemporaryDirectory(prefix="aicli-") as tmpdir:
        # tmpdir を使用 (文字列パス)
        ...

    # ignore_cleanup_errors を使った例
    async with TemporaryDirectory(
        prefix="data-",
        ignore_cleanup_errors=True
    ) as tmpdir:
        ...

このラッパーは ``name`` 属性と非同期的な ``aclose`` ヘルパーを提供。
"""

from __future__ import annotations

import shutil
import tempfile

import anyio


class TemporaryDirectory:
    """非同期で利用できる一時ディレクトリ用のコンテキストマネージャ

    ``anyio.to_thread`` を使用して作成・削除を非同期実行し、
    イベントループをブロックしない。

    Parameters
    ----------
    prefix : str | None
        一時ディレクトリ名のプレフィックス
    dirpath : str | None
        一時ディレクトリを作成する親ディレクトリ
    ignore_cleanup_errors : bool
        True の場合、削除時のエラーを無視 (デフォルト: False)
    """

    def __init__(
        self,
        prefix: str | None = None,
        dirpath: str | None = None,
        *,
        ignore_cleanup_errors: bool = False,
    ):
        self._prefix = prefix
        self._dir = dirpath
        self._ignore_cleanup_errors = ignore_cleanup_errors
        self.name: str | None = None
        self._closed = False

    async def __aenter__(self) -> str:
        def _create_tempdir() -> str:
            return tempfile.mkdtemp(prefix=self._prefix, dir=self._dir)

        self.name = await anyio.to_thread.run_sync(_create_tempdir)
        return self.name

    async def __aexit__(self, exc_type, exc, tb) -> None:
        await self.aclose()

    async def aclose(self) -> None:
        """非同期で一時ディレクトリを削除 (内部でスレッドを使用)"""
        if self.name and not self._closed:
            self._closed = True
            try:
                await anyio.to_thread.run_sync(shutil.rmtree, self.name)
            except Exception:
                if not self._ignore_cleanup_errors:
                    raise
            finally:
                self.name = None

    def __del__(self) -> None:
        # 非同期デストラクタは使えないため、同期的にクリーンアップを試みる
        # (__del__ 内で async は使用不可)
        if self.name and not self._closed:
            try:
                shutil.rmtree(self.name, ignore_errors=self._ignore_cleanup_errors)
            except Exception:
                pass
            finally:
                self._closed = True
                self.name = None
