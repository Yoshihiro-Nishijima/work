from collections.abc import Collection
from functools import cached_property
from os import PathLike, scandir, stat
from threading import Lock

import polars as pl


class ModelList:
    def __init__(self, model_dir: str | bytes | PathLike[str] | PathLike[bytes]):
        self._dir = model_dir
        self._names = pl.Series(dtype=pl.Utf8)
        self._last_mtime = 0
        self._lock = Lock()

    def search(self, pattern: str | None = None, *, case_insensitive=True) -> pl.Series:
        names = self._scandir()

        return (
            names.filter(
                names.str.contains_any(
                    [pattern], ascii_case_insensitive=case_insensitive
                )
            )
            if pattern
            else names
        )

    def _scandir(self) -> pl.Series:
        try:
            mtime = stat(self._dir, follow_symlinks=False).st_mtime_ns
        except FileNotFoundError:
            return pl.Series(dtype=pl.Utf8)

        if mtime != self._last_mtime:
            try:
                with scandir(self._dir) as it:
                    names = (
                        pl.Series(
                            [
                                entry.name
                                for entry in it
                                if not entry.name.startswith(".")
                                if entry.is_dir(follow_symlinks=False)
                            ],
                            dtype=pl.Utf8,
                        )
                        .sort(in_place=True)
                        .shrink_to_fit(in_place=True)
                    )
            except FileNotFoundError:
                names = pl.Series(dtype=pl.Utf8)

            with self._lock:
                if self._last_mtime < mtime:
                    self._last_mtime = mtime
                    self._names = names

        return self._names


class ModelListsContext:
    """遅延評価とインスタンスレベルキャッシングを備えたモデルリスト

    Pydanticバリデーションのcontextに渡して、モデル名の検証を行う。
    @cached_propertyによりモデルスキャンを最初のアクセス時まで遅延させ、
    未使用のモデルタイプについては不要なファイルシステムスキャンを回避する。

    Usage:
        model_lists = ModelListsContext(d2db=..., d2d=..., adc=...)
        Mode.model_validate(data, context={"model_lists": model_lists})

    Note:
        各プロパティ(adc, d2d, d2db)は、アクセス時にのみスキャンされ、
        インスタンスのライフタイム中キャッシュされる。
    """

    def __init__(
        self,
        d2db: ModelList,
        d2d: ModelList,
        adc: ModelList,
    ) -> None:
        self._d2db = d2db
        self._d2d = d2d
        self._adc = adc

    @cached_property
    def adc(self) -> Collection[str]:
        """ADCモデルリストを遅延評価してキャッシュする"""
        return frozenset(self._adc.search())

    @cached_property
    def d2d(self) -> Collection[str]:
        """D2Dモデルリストを遅延評価してキャッシュする"""
        return frozenset(self._d2d.search())

    @cached_property
    def d2db(self) -> Collection[str]:
        """D2DBモデルリストを遅延評価してキャッシュする"""
        return frozenset(self._d2db.search())
