"""mbmmi.util.async_tempdir のユニットテスト"""

import os
from pathlib import Path
from unittest.mock import patch

import pytest
from mbmmi.util.async_tempdir import TemporaryDirectory


class TestTemporaryDirectoryAsync:
    """非同期コンテキストマネージャのテスト"""

    @pytest.mark.anyio
    async def test_async_context_manager_creates_and_removes_directory(self):
        """非同期コンテキストで一時ディレクトリが作成・削除されること"""
        temp_path = None
        async with TemporaryDirectory(prefix="test-async-") as tmpdir:
            temp_path = tmpdir
            assert isinstance(tmpdir, str)
            assert os.path.exists(tmpdir)
            assert os.path.isdir(tmpdir)
            assert "test-async-" in tmpdir

        # コンテキスト抜けた後は削除されている
        assert temp_path is not None
        assert not os.path.exists(temp_path)

    @pytest.mark.anyio
    async def test_async_context_with_file_creation(self):
        """非同期コンテキストでファイル作成・削除が正常に動作すること"""
        temp_path = None
        async with TemporaryDirectory(prefix="test-async-file-") as tmpdir:
            temp_path = tmpdir
            test_file = Path(tmpdir) / "async_test.txt"
            test_file.write_text("async test content")
            assert test_file.exists()

        assert temp_path is not None
        assert not os.path.exists(temp_path)

    @pytest.mark.anyio
    async def test_async_cleanup_after_exception(self):
        """非同期コンテキストで例外発生時も一時ディレクトリが削除されること"""
        temp_path = None
        with pytest.raises(ValueError, match="Test"):  # noqa: PT012
            async with TemporaryDirectory(prefix="test-async-exc-") as tmpdir:
                temp_path = tmpdir
                assert os.path.exists(tmpdir)
                msg = "Test"
                raise ValueError(msg)

        assert temp_path is not None
        assert not os.path.exists(temp_path)

    @pytest.mark.anyio
    async def test_async_manual_aclose(self):
        """aclose メソッドの直接呼び出しが動作すること"""
        tmpdir_obj = TemporaryDirectory(prefix="test-async-manual-")
        tmpdir = await tmpdir_obj.__aenter__()
        assert os.path.exists(tmpdir)

        await tmpdir_obj.aclose()
        assert not os.path.exists(tmpdir)
        assert tmpdir_obj.name is None

    @pytest.mark.anyio
    async def test_async_multiple_aclose_calls(self):
        """aclose を複数回呼んでもエラーにならないこと"""
        tmpdir_obj = TemporaryDirectory(prefix="test-async-multi-")
        tmpdir = await tmpdir_obj.__aenter__()
        assert os.path.exists(tmpdir)

        await tmpdir_obj.aclose()
        await tmpdir_obj.aclose()  # 2回目の呼び出し
        await tmpdir_obj.aclose()  # 3回目の呼び出し

        # エラーにならず、name がクリアされている
        assert tmpdir_obj.name is None


class TestIgnoreCleanupErrors:
    """ignore_cleanup_errors パラメータのテスト"""

    @pytest.mark.anyio
    async def test_cleanup_error_raises_by_default(self):
        """デフォルトでは削除エラーが発生すること"""
        tmpdir_obj = TemporaryDirectory(prefix="test-err-")
        tmpdir = await tmpdir_obj.__aenter__()
        assert os.path.exists(tmpdir)

        # shutil.rmtree がエラーを出すようにモック
        with (
            patch(
                "mbmmi.util.async_tempdir.shutil.rmtree",
                side_effect=OSError("Mock error"),
            ),
            pytest.raises(OSError, match="Mock error"),
        ):
            await tmpdir_obj.aclose()

    @pytest.mark.anyio
    async def test_ignore_cleanup_errors_suppresses_exception(self):
        """ignore_cleanup_errors=True でエラーが無視されること"""
        tmpdir_obj = TemporaryDirectory(
            prefix="test-ignore-", ignore_cleanup_errors=True
        )
        tmpdir = await tmpdir_obj.__aenter__()
        assert os.path.exists(tmpdir)

        # shutil.rmtree がエラーを出すようにモック
        with patch(
            "mbmmi.util.async_tempdir.shutil.rmtree", side_effect=OSError("Mock error")
        ):
            # エラーが発生しないこと
            await tmpdir_obj.aclose()

        # name はクリアされている
        assert tmpdir_obj.name is None

    @pytest.mark.anyio
    async def test_ignore_cleanup_errors_in_context_manager(self):
        """コンテキストマネージャでも ignore_cleanup_errors が機能すること"""
        temp_path = None

        # モックを使って削除エラーをシミュレート
        with patch(
            "mbmmi.util.async_tempdir.shutil.rmtree",
            side_effect=OSError("Simulated cleanup error"),
        ):
            # ignore_cleanup_errors=True の場合、エラーが無視される
            async with TemporaryDirectory(
                prefix="test-ctx-ignore-", ignore_cleanup_errors=True
            ) as tmpdir:
                temp_path = tmpdir
                assert os.path.exists(tmpdir)

        # エラーなくコンテキストを抜けられる
        assert temp_path is not None


class TestTemporaryDirectoryEdgeCases:
    """エッジケースのテスト"""

    @pytest.mark.anyio
    async def test_custom_dirpath(self, tmp_path):
        """dirpath 引数が正しく機能すること"""
        custom_dir = tmp_path / "custom"
        custom_dir.mkdir()

        async with TemporaryDirectory(
            prefix="test-", dirpath=str(custom_dir)
        ) as tmpdir:
            # カスタムディレクトリ内に作成されている
            assert tmpdir.startswith(str(custom_dir))
            assert os.path.exists(tmpdir)

        assert not os.path.exists(tmpdir)

    @pytest.mark.anyio
    async def test_name_attribute_async(self):
        """name 属性が正しく設定・クリアされること"""
        tmpdir_obj = TemporaryDirectory(prefix="test-name-async-")
        assert tmpdir_obj.name is None

        tmpdir = await tmpdir_obj.__aenter__()
        assert tmpdir_obj.name == tmpdir
        assert tmpdir_obj.name is not None

        await tmpdir_obj.__aexit__(None, None, None)
        assert tmpdir_obj.name is None
