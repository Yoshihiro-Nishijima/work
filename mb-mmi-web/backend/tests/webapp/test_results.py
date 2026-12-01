"""Tests for results.py image endpoints"""

from zipfile import ZipFile


def test_defect_thumbnail_from_zip_success(tmp_path):
    """defect thumbnail取得成功テスト (ZIP内のファイルから取得)"""
    from webapp.routers.results import defect_thumbnail

    # テスト用のディレクトリとZIPファイルを作成
    # mfov_no=1, sfov_no=1
    result_dir = tmp_path / "result1"
    clipped_dir = result_dir / "Defect" / "0000001"
    clipped_dir.mkdir(parents=True)

    # ダミーPNG画像を含むZIPファイルを作成
    zip_path = clipped_dir / "001.zip"
    with ZipFile(zip_path, "w") as zf:
        # ファイル名: {sfov_no:03d}_{defect_no:04d}.png
        for i in range(1, 4):
            filename = f"001_{i:04d}.png"
            zf.writestr(filename, b"fake_png_data_" + str(i).encode())

    # ResultPathモック
    class DummyResultPath:
        def clipped_defect_images_archive(self, mfov_no, sfov_no):
            return zip_path

        def defect_thumbnail(self, mfov_no, sfov_no, defect_no):
            # フォールバック用 (このテストでは呼ばれない)
            return clipped_dir / f"{sfov_no:03d}_{defect_no:04d}.png"

    # 関数を直接呼び出し
    response = defect_thumbnail(
        mfov_no=1,
        sfov_no=1,
        defect_no=2,
        result_path=DummyResultPath(),
    )

    assert response.status_code == 200
    assert response.media_type == "image/png"
    assert response.body == b"fake_png_data_2"


def test_defect_thumbnail_file_not_in_zip_fallback(tmp_path):
    """defect thumbnail取得 (ZIPにファイルがない→通常ファイルにフォールバック)"""
    from webapp.routers.results import defect_thumbnail

    # テスト用のディレクトリとZIPファイルを作成
    result_dir = tmp_path / "result1"
    clipped_dir = result_dir / "Defect" / "0000001"
    clipped_dir.mkdir(parents=True)

    # ZIPファイルを作成 (対象ファイルは含まない)
    zip_path = clipped_dir / "001.zip"
    with ZipFile(zip_path, "w") as zf:
        # defect_no=1,2のみ作成
        for i in range(1, 3):
            filename = f"001_{i:04d}.png"
            zf.writestr(filename, b"fake_png_data_" + str(i).encode())

    # フォールバック用の通常ファイルを作成
    fallback_file = clipped_dir / "001_0010.png"
    fallback_file.write_bytes(b"fallback_png_data")

    # ResultPathモック
    class DummyResultPath:
        def clipped_defect_images_archive(self, mfov_no, sfov_no):
            return zip_path

        def defect_thumbnail(self, mfov_no, sfov_no, defect_no):
            return fallback_file

    # defect_no=10を指定 (ZIPにはない→フォールバック)
    response = defect_thumbnail(
        mfov_no=1,
        sfov_no=1,
        defect_no=10,
        result_path=DummyResultPath(),
    )

    # FileResponseが返される
    assert hasattr(response, "path")
    assert response.path == fallback_file


def test_defect_thumbnail_zip_not_found_fallback(tmp_path):
    """defect thumbnail取得 (ZIPファイル自体がない→通常ファイルにフォールバック)"""
    from webapp.routers.results import defect_thumbnail

    # テスト用のディレクトリを作成 (ZIPファイルは作らない)
    result_dir = tmp_path / "result1"
    clipped_dir = result_dir / "Defect" / "0000001"
    clipped_dir.mkdir(parents=True)

    # フォールバック用の通常ファイルを作成
    fallback_file = clipped_dir / "001_0001.png"
    fallback_file.write_bytes(b"fallback_png_data")

    # ResultPathモック
    class DummyResultPath:
        def clipped_defect_images_archive(self, mfov_no, sfov_no):
            # 存在しないZIPファイルのパス
            return clipped_dir / "001.zip"

        def defect_thumbnail(self, mfov_no, sfov_no, defect_no):
            return fallback_file

    # ZIPがないのでフォールバック
    response = defect_thumbnail(
        mfov_no=1,
        sfov_no=1,
        defect_no=1,
        result_path=DummyResultPath(),
    )

    # FileResponseが返される
    assert hasattr(response, "path")
    assert response.path == fallback_file


def test_defect_thumbnail_zip_close(tmp_path):
    """defect thumbnail取得後にZIPファイルが正しくクローズされることを確認"""
    from webapp.routers.results import defect_thumbnail

    # テスト用のディレクトリとZIPファイルを作成
    result_dir = tmp_path / "result1"
    clipped_dir = result_dir / "Defect" / "0000001"
    clipped_dir.mkdir(parents=True)

    zip_path = clipped_dir / "001.zip"
    with ZipFile(zip_path, "w") as zf:
        filename = "001_0001.png"
        zf.writestr(filename, b"fake_png_data")

    class DummyResultPath:
        def clipped_defect_images_archive(self, mfov_no, sfov_no):
            return zip_path

        def defect_thumbnail(self, mfov_no, sfov_no, defect_no):
            return clipped_dir / f"{sfov_no:03d}_{defect_no:04d}.png"

    # 関数呼び出し
    response = defect_thumbnail(
        mfov_no=1,
        sfov_no=1,
        defect_no=1,
        result_path=DummyResultPath(),
    )

    assert response.status_code == 200

    # ZIPファイルが正しくクローズされていることを確認 (再度開ける)
    with ZipFile(zip_path, "r") as zf:
        assert "001_0001.png" in zf.namelist()
