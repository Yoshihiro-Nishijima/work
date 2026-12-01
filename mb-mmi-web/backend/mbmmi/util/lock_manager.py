import fcntl
import os
import threading
from pathlib import Path

# TODO 排他ロックは別途提供のコマンド呼び出しで行う形になる
# コマンドが提供され次第修正する


class DirRegistry:
    """ロックディレクトリパスを管理するレジストリ.

    スレッドセーフな実装でロック対象のディレクトリパスを管理する。
    """

    def __init__(self):
        self._paths: list[Path] = []
        self._mtx = threading.Lock()

    def set_path(self, path: Path) -> None:
        """ロック対象のディレクトリパスを追加.

        Args:
            path: ロック対象のディレクトリパス

        Raises:
            ValueError: パスがNoneの場合
        """
        if path is None:
            msg = "Lock target directory path cannot be None"
            raise ValueError(msg)

        with self._mtx:
            self._paths.append(path)

    def get_paths(self) -> list[Path]:
        """登録されている全てのディレクトリパスを取得.

        Returns:
            登録されているディレクトリパスのリスト
        """
        with self._mtx:
            return self._paths.copy()

    def clear_paths(self) -> None:
        """登録されている全てのディレクトリパスをクリア."""
        with self._mtx:
            self._paths.clear()


class LockManager:
    """複数ディレクトリのロックを管理するマネージャ.

    非ブロッキングでロックを取得し、ロック失敗時は即座に例外を発生させる。
    コンテキストマネージャとして使用可能で、ロックの自動解放をサポートする。

    特徴:
        - 非ブロッキングでロックを取得 (ロック失敗で即例外)
        - 対象ディレクトリがない場合は例外
        - ファイルディスクリプタ (FD) をキャッシュして再利用
        - スレッドセーフ
        - ロック取得の原子性を保証 (途中で失敗した場合はロールバック)

    Example:
        >>> registry = DirRegistry()
        >>> registry.set_path(Path("/tmp/dir1"))
        >>> with LockManager(registry) as lock:
        ...     # ロックされた状態で処理を実行
        ...     pass

    Note:
        共有ロックを利用する場合は ``SharedLockManager`` を使用する。
    """

    def __init__(self, registry: DirRegistry, lock_type: int = fcntl.LOCK_EX):
        self._registry = registry
        self._locks: dict[str, int] = {}
        self._mtx = threading.Lock()
        self._lock_type = lock_type

    def acquire_nonblocking(self) -> None:
        """ロック取得 (非ブロッキング).

        レジストリに登録された全ディレクトリをopenしてロックを取得する。
        FDをキャッシュし、一つでもロックが取得できなければ例外を発生させる。
        途中でロック取得に失敗した場合は、既に取得したロックを全て解放する。

        Raises:
            FileNotFoundError: 対象ディレクトリが存在しない
            BlockingIOError: ロック取得失敗 (既に他のプロセスがロックを保持している)
        """
        with self._mtx:
            acquired_locks: dict[str, int] = {}
            try:
                for path in self._registry.get_paths():
                    if not path.exists():
                        msg = f"Lock target directory does not exist: {path}"
                        raise FileNotFoundError(msg)  # noqa: TRY301

                    fd = os.open(str(path), os.O_RDONLY)
                    acquired_locks[str(path)] = fd
                    try:
                        # 非ブロッキングでロック(排他/共有)
                        fcntl.flock(fd, self._lock_type | fcntl.LOCK_NB)
                    except BlockingIOError as e:
                        # ロック失敗時はFDを閉じて例外を再発生
                        os.close(fd)
                        del acquired_locks[str(path)]
                        msg = f"Failed to acquire lock on directory: {path}"
                        raise BlockingIOError(msg) from e

                # 全てのロック取得に成功したらキャッシュに保存
                self._locks = acquired_locks
            except Exception:
                # ロック取得に失敗した場合は既に取得したロックを全て解放
                for _path_str, fd in acquired_locks.items():
                    try:
                        fcntl.flock(fd, fcntl.LOCK_UN)
                        os.close(fd)
                    except Exception:
                        # ロック解放時のエラーは無視
                        pass
                raise

    def release(self) -> None:
        """ロック解除.

        レジストリに登録された全ディレクトリのロックを解除し、
        ファイルディスクリプタを閉じる。
        """
        with self._mtx:
            for _path_str, fd in self._locks.items():
                try:
                    # ロック解除
                    fcntl.flock(fd, fcntl.LOCK_UN)
                    # FD を閉じる
                    os.close(fd)
                except Exception:
                    # ロック解放時のエラーは無視して継続
                    pass
            # ロック情報をクリア
            self._locks.clear()
            # レジストリをクリア
            self._registry.clear_paths()

    def __enter__(self):
        """コンテキストマネージャのエントリポイント.

        Returns:
            self: LockManagerインスタンス
        """
        self.acquire_nonblocking()
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        """コンテキストマネージャのエグジットポイント.

        Args:
            exc_type: 例外の型
            exc_val: 例外の値
            exc_tb: トレースバック

        Returns:
            None: 例外を再発生させる
        """
        self.release()
        return None


class SharedLockManager(LockManager):
    """共有ロックを管理するマネージャ.

    ``LockManager`` の共有ロック版。非ブロッキングの共有ロックを取得する。
    使い方は ``LockManager`` と同様で、対象ディレクトリを ``DirRegistry`` に
    登録した上で利用する。
    """

    def __init__(self, registry: DirRegistry):
        super().__init__(registry, lock_type=fcntl.LOCK_SH)
