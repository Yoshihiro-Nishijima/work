# ruff: noqa: SLF001
"""Lock Manager のテスト

内容:
    - DirRegistry と LockManager のユニットテスト
    - ロック取得、解放、エラーハンドリングのテスト
"""

import fcntl
import os
import threading
from pathlib import Path

import pytest
from mbmmi.util.lock_manager import DirRegistry, LockManager, SharedLockManager


class TestDirRegistry:
    """DirRegistryのテストクラス"""

    def test_set_path(self):
        """ディレクトリパスを正常に追加できること"""
        # Arrange
        registry = DirRegistry()
        path1 = Path("/tmp/dir1")
        path2 = Path("/tmp/dir2")

        # Act
        registry.set_path(path1)
        registry.set_path(path2)

        # Assert
        paths = registry.get_paths()
        assert len(paths) == 2
        assert path1 in paths
        assert path2 in paths

    def test_set_path_with_none_raises_error(self):
        """Noneパスを追加するとValueErrorが発生すること"""
        # Arrange
        registry = DirRegistry()

        # Act & Assert
        with pytest.raises(
            ValueError, match="Lock target directory path cannot be None"
        ):
            registry.set_path(None)

    def test_get_paths_returns_copy(self):
        """get_pathsは内部リストのコピーを返すこと"""
        # Arrange
        registry = DirRegistry()
        path = Path("/tmp/dir1")
        registry.set_path(path)

        # Act
        paths1 = registry.get_paths()
        paths2 = registry.get_paths()

        # Assert
        assert paths1 == paths2
        assert paths1 is not paths2  # 異なるオブジェクト

    def test_clear_paths(self):
        """clear_pathsで全パスがクリアされること"""
        # Arrange
        registry = DirRegistry()
        registry.set_path(Path("/tmp/dir1"))
        registry.set_path(Path("/tmp/dir2"))

        # Act
        registry.clear_paths()

        # Assert
        paths = registry.get_paths()
        assert len(paths) == 0

    def test_thread_safety(self):
        """スレッドセーフであること(複数スレッドから同時にアクセス可能)"""
        # Arrange
        registry = DirRegistry()
        errors = []

        def add_paths(start_index):
            try:
                for i in range(10):
                    registry.set_path(Path(f"/tmp/dir{start_index}_{i}"))
            except Exception as e:
                errors.append(e)

        # Act
        threads = [threading.Thread(target=add_paths, args=(i,)) for i in range(5)]
        for t in threads:
            t.start()
        for t in threads:
            t.join()

        # Assert
        assert len(errors) == 0
        paths = registry.get_paths()
        assert len(paths) == 50  # 5スレッド * 10パス


class TestLockManager:
    """LockManagerのテストクラス"""

    def test_acquire_and_release_single_directory(self, tmp_path):
        """単一ディレクトリのロック取得と解放ができること"""
        # Arrange
        dir1 = tmp_path / "dir1"
        dir1.mkdir()
        registry = DirRegistry()
        registry.set_path(dir1)
        manager = LockManager(registry)

        # Act
        manager.acquire_nonblocking()

        # Assert
        assert len(manager._locks) == 1
        assert str(dir1) in manager._locks

        # ロック解放
        manager.release()
        assert len(manager._locks) == 0

    def test_acquire_multiple_directories(self, tmp_path):
        """複数ディレクトリのロック取得ができること"""
        # Arrange
        dir1 = tmp_path / "dir1"
        dir2 = tmp_path / "dir2"
        dir3 = tmp_path / "dir3"
        dir1.mkdir()
        dir2.mkdir()
        dir3.mkdir()

        registry = DirRegistry()
        registry.set_path(dir1)
        registry.set_path(dir2)
        registry.set_path(dir3)
        manager = LockManager(registry)

        # Act
        manager.acquire_nonblocking()

        # Assert
        assert len(manager._locks) == 3
        assert str(dir1) in manager._locks
        assert str(dir2) in manager._locks
        assert str(dir3) in manager._locks

        # ロック解放
        manager.release()
        assert len(manager._locks) == 0

    def test_acquire_nonexistent_directory_raises_error(self, tmp_path):
        """存在しないディレクトリへのロック取得でFileNotFoundErrorが発生すること"""
        # Arrange
        nonexistent_dir = tmp_path / "nonexistent"
        registry = DirRegistry()
        registry.set_path(nonexistent_dir)
        manager = LockManager(registry)

        # Act & Assert
        with pytest.raises(
            FileNotFoundError, match="Lock target directory does not exist"
        ):
            manager.acquire_nonblocking()

    def test_acquire_already_locked_directory_raises_error(self, tmp_path):
        """既にロックされているディレクトリへのロック取得でBlockingIOErrorが発生すること"""
        # Arrange
        dir1 = tmp_path / "dir1"
        dir1.mkdir()

        # 先にロックを取得
        fd = os.open(str(dir1), os.O_RDONLY)
        fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)

        try:
            registry = DirRegistry()
            registry.set_path(dir1)
            manager = LockManager(registry)

            # Act & Assert
            with pytest.raises(
                BlockingIOError, match="Failed to acquire lock on directory"
            ):
                manager.acquire_nonblocking()
        finally:
            # クリーンアップ
            fcntl.flock(fd, fcntl.LOCK_UN)
            os.close(fd)

    def test_acquire_partial_failure_rolls_back_all_locks(self, tmp_path):
        """複数ディレクトリのロック取得中に失敗した場合、既に取得したロックが解放されること"""
        # Arrange
        dir1 = tmp_path / "dir1"
        dir2 = tmp_path / "dir2"
        dir1.mkdir()
        dir2.mkdir()

        # dir2を先にロック
        fd = os.open(str(dir2), os.O_RDONLY)
        fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)

        try:
            registry = DirRegistry()
            registry.set_path(dir1)
            registry.set_path(dir2)
            manager = LockManager(registry)

            # Act & Assert
            with pytest.raises(BlockingIOError):
                manager.acquire_nonblocking()

            # ロールバックされていることを確認
            assert len(manager._locks) == 0

            # dir1のロックが解放されていることを確認
            # (他プロセスからロック取得可能)
            test_fd = os.open(str(dir1), os.O_RDONLY)
            try:
                fcntl.flock(test_fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
                fcntl.flock(test_fd, fcntl.LOCK_UN)
            finally:
                os.close(test_fd)
        finally:
            # クリーンアップ
            fcntl.flock(fd, fcntl.LOCK_UN)
            os.close(fd)

    def test_context_manager_usage(self, tmp_path):
        """コンテキストマネージャとして使用できること"""
        # Arrange
        dir1 = tmp_path / "dir1"
        dir1.mkdir()
        registry = DirRegistry()
        registry.set_path(dir1)
        manager = LockManager(registry)

        # Act
        with manager:
            # コンテキスト内でロックが取得されていることを確認
            assert len(manager._locks) == 1

        # Assert
        # コンテキスト外でロックが解放されていることを確認
        assert len(manager._locks) == 0

    def test_context_manager_releases_lock_on_exception(self, tmp_path):
        """コンテキストマネージャ内で例外が発生してもロックが解放されること"""
        # Arrange
        dir1 = tmp_path / "dir1"
        dir1.mkdir()
        registry = DirRegistry()
        registry.set_path(dir1)
        manager = LockManager(registry)

        def raise_error():
            raise RuntimeError

        # Act & Assert
        try:
            with manager:
                assert len(manager._locks) == 1
                raise_error()
        except RuntimeError:
            pass

        # ロックが解放されていることを確認
        assert len(manager._locks) == 0

    def test_release_clears_registry(self, tmp_path):
        """release()がレジストリもクリアすること"""
        # Arrange
        dir1 = tmp_path / "dir1"
        dir1.mkdir()
        registry = DirRegistry()
        registry.set_path(dir1)
        manager = LockManager(registry)

        # Act
        manager.acquire_nonblocking()
        manager.release()

        # Assert
        assert len(registry.get_paths()) == 0

    def test_release_handles_errors_gracefully(self, tmp_path):
        """release()中のエラーが無視されて継続されること"""
        # Arrange
        dir1 = tmp_path / "dir1"
        dir1.mkdir()
        registry = DirRegistry()
        registry.set_path(dir1)
        manager = LockManager(registry)
        manager.acquire_nonblocking()

        # ロック情報を壊す(無効なFDを設定)
        manager._locks[str(dir1)] = -1

        # Act & Assert
        # エラーが発生しても例外が発生しないこと
        manager.release()
        assert len(manager._locks) == 0

    def test_concurrent_lock_acquisition_from_different_managers(self, tmp_path):
        """異なるマネージャから同じディレクトリへの同時ロック取得で一方が失敗すること"""
        # Arrange
        dir1 = tmp_path / "dir1"
        dir1.mkdir()

        registry1 = DirRegistry()
        registry1.set_path(dir1)
        manager1 = LockManager(registry1)

        registry2 = DirRegistry()
        registry2.set_path(dir1)
        manager2 = LockManager(registry2)

        # Act
        manager1.acquire_nonblocking()

        # Assert
        with pytest.raises(BlockingIOError):
            manager2.acquire_nonblocking()

        # クリーンアップ
        manager1.release()

    def test_lock_acquisition_after_release(self, tmp_path):
        """ロック解放後に再度ロック取得できること"""
        # Arrange
        dir1 = tmp_path / "dir1"
        dir1.mkdir()

        registry1 = DirRegistry()
        registry1.set_path(dir1)
        manager1 = LockManager(registry1)

        registry2 = DirRegistry()
        registry2.set_path(dir1)
        manager2 = LockManager(registry2)

        # Act
        manager1.acquire_nonblocking()
        manager1.release()

        # 解放後は別マネージャから取得可能
        manager2.acquire_nonblocking()

        # Assert
        assert len(manager2._locks) == 1

        # クリーンアップ
        manager2.release()


class TestSharedLockManager:
    """SharedLockManagerのテストクラス"""

    def test_shared_lock_acquisition(self, tmp_path):
        """共有ロックを取得できること"""
        # Arrange
        dir1 = tmp_path / "dir1"
        dir1.mkdir()
        registry = DirRegistry()
        registry.set_path(dir1)
        manager = SharedLockManager(registry)

        # Act
        manager.acquire_nonblocking()

        # Assert
        assert len(manager._locks) == 1
        assert str(dir1) in manager._locks

        # クリーンアップ
        manager.release()

    def test_multiple_shared_locks_on_same_directory(self, tmp_path):
        """同じディレクトリに対して複数の共有ロックを取得できること"""
        # Arrange
        dir1 = tmp_path / "dir1"
        dir1.mkdir()

        registry1 = DirRegistry()
        registry1.set_path(dir1)
        manager1 = SharedLockManager(registry1)

        registry2 = DirRegistry()
        registry2.set_path(dir1)
        manager2 = SharedLockManager(registry2)

        registry3 = DirRegistry()
        registry3.set_path(dir1)
        manager3 = SharedLockManager(registry3)

        # Act & Assert
        # 複数の共有ロックが同時に取得できる
        manager1.acquire_nonblocking()
        assert len(manager1._locks) == 1

        manager2.acquire_nonblocking()
        assert len(manager2._locks) == 1

        manager3.acquire_nonblocking()
        assert len(manager3._locks) == 1

        # クリーンアップ
        manager1.release()
        manager2.release()
        manager3.release()

    def test_shared_lock_fails_when_exclusive_lock_held(self, tmp_path):
        """排他ロックが保持されている場合、共有ロック取得が失敗すること"""
        # Arrange
        dir1 = tmp_path / "dir1"
        dir1.mkdir()

        # 排他ロックを先に取得
        registry_ex = DirRegistry()
        registry_ex.set_path(dir1)
        manager_ex = LockManager(registry_ex)
        manager_ex.acquire_nonblocking()

        try:
            registry_sh = DirRegistry()
            registry_sh.set_path(dir1)
            manager_sh = SharedLockManager(registry_sh)

            # Act & Assert
            with pytest.raises(
                BlockingIOError, match="Failed to acquire lock on directory"
            ):
                manager_sh.acquire_nonblocking()
        finally:
            # クリーンアップ
            manager_ex.release()

    def test_exclusive_lock_fails_when_shared_lock_held(self, tmp_path):
        """共有ロックが保持されている場合、排他ロック取得が失敗すること"""
        # Arrange
        dir1 = tmp_path / "dir1"
        dir1.mkdir()

        # 共有ロックを先に取得
        registry_sh = DirRegistry()
        registry_sh.set_path(dir1)
        manager_sh = SharedLockManager(registry_sh)
        manager_sh.acquire_nonblocking()

        try:
            registry_ex = DirRegistry()
            registry_ex.set_path(dir1)
            manager_ex = LockManager(registry_ex)

            # Act & Assert
            with pytest.raises(
                BlockingIOError, match="Failed to acquire lock on directory"
            ):
                manager_ex.acquire_nonblocking()
        finally:
            # クリーンアップ
            manager_sh.release()

    def test_shared_lock_nonexistent_directory_raises_error(self, tmp_path):
        """存在しないディレクトリへの共有ロック取得でFileNotFoundErrorが発生すること"""
        # Arrange
        nonexistent_dir = tmp_path / "nonexistent"
        registry = DirRegistry()
        registry.set_path(nonexistent_dir)
        manager = SharedLockManager(registry)

        # Act & Assert
        with pytest.raises(
            FileNotFoundError, match="Lock target directory does not exist"
        ):
            manager.acquire_nonblocking()

    def test_shared_lock_context_manager(self, tmp_path):
        """共有ロックもコンテキストマネージャとして使用できること"""
        # Arrange
        dir1 = tmp_path / "dir1"
        dir1.mkdir()
        registry = DirRegistry()
        registry.set_path(dir1)
        manager = SharedLockManager(registry)

        # Act
        with manager:
            # コンテキスト内でロックが取得されていることを確認
            assert len(manager._locks) == 1

        # Assert
        # コンテキスト外でロックが解放されていることを確認
        assert len(manager._locks) == 0

    def test_shared_lock_release_allows_exclusive_lock(self, tmp_path):
        """共有ロック解放後は排他ロックを取得できること"""
        # Arrange
        dir1 = tmp_path / "dir1"
        dir1.mkdir()

        registry_sh = DirRegistry()
        registry_sh.set_path(dir1)
        manager_sh = SharedLockManager(registry_sh)

        registry_ex = DirRegistry()
        registry_ex.set_path(dir1)
        manager_ex = LockManager(registry_ex)

        # Act
        manager_sh.acquire_nonblocking()
        manager_sh.release()

        # 共有ロック解放後は排他ロック取得可能
        manager_ex.acquire_nonblocking()

        # Assert
        assert len(manager_ex._locks) == 1

        # クリーンアップ
        manager_ex.release()

    def test_lock_type_is_shared(self, tmp_path):
        """SharedLockManagerのロックタイプが共有ロック(LOCK_SH)であること"""
        # Arrange
        dir1 = tmp_path / "dir1"
        dir1.mkdir()
        registry = DirRegistry()
        registry.set_path(dir1)
        manager = SharedLockManager(registry)

        # Assert
        assert manager._lock_type == fcntl.LOCK_SH
