def test_defect_image_success(tmp_path):
    """Defect画像取得成功テスト"""
    from zipfile import ZipFile

    from webapp.routers.datasets import defect_image

    # テスト用のディレクトリとZIPファイルを作成
    # mfov_no=1 -> 0000001, sfov_no=1 -> 001
    dataset_dir = tmp_path / "ADC" / "test_dataset" / "Sources" / "result1" / "0000001"
    dataset_dir.mkdir(parents=True)

    # ダミーPNG画像を含むZIPファイルを作成
    zip_path = dataset_dir / "001.zip"
    with ZipFile(zip_path, "w") as zf:
        # 3つのダミー画像を追加 (ファイル名: {sfov_no:03d}_{defect_no:04d}.png)
        for i in range(1, 4):
            filename = f"001_{i:04d}.png"
            zf.writestr(filename, b"fake_png_data_" + str(i).encode())

    # Settingsモック
    class DummySettings:
        @property
        def dataset_dir(self):
            return str(tmp_path)

    # 関数を直接呼び出し
    response = defect_image(
        dataset_type="ADC",
        dataset_name="test_dataset",
        result_name="result1",
        mfov_no=1,
        sfov_no=1,
        defect_no=2,
        ref_type="defect",
        settings=DummySettings(),
    )

    assert response.status_code == 200
    assert response.media_type == "image/png"
    assert response.body == b"fake_png_data_2"


def test_defect_image_file_not_found(tmp_path):
    """Defect画像取得失敗(ファイルなし)テスト"""
    from webapp.routers.datasets import defect_image

    # 空のディレクトリのみ作成
    tmp_path.mkdir(exist_ok=True)

    class DummySettings:
        @property
        def dataset_dir(self):
            return str(tmp_path)

    response = defect_image(
        dataset_type="ADC",
        dataset_name="nonexistent",
        result_name="result1",
        mfov_no=1,
        sfov_no=1,
        defect_no=1,
        ref_type="defect",
        settings=DummySettings(),
    )

    assert response.status_code == 404


def test_defect_image_invalid_defect_no(tmp_path):
    """Defect画像取得失敗(defect_no範囲外)テスト"""
    from zipfile import ZipFile

    from webapp.routers.datasets import defect_image

    # テスト用のディレクトリとZIPファイルを作成
    # mfov_no=1 -> 0000001, sfov_no=1 -> 001
    dataset_dir = tmp_path / "ADC" / "test_dataset" / "Sources" / "result1" / "0000001"
    dataset_dir.mkdir(parents=True)

    # 2つのダミー画像を含むZIPファイルを作成
    zip_path = dataset_dir / "001.zip"
    with ZipFile(zip_path, "w") as zf:
        # ファイル名: {sfov_no:03d}_{defect_no:04d}.png
        for i in range(1, 3):
            filename = f"001_{i:04d}.png"
            zf.writestr(filename, b"fake_png_data_" + str(i).encode())

    class DummySettings:
        @property
        def dataset_dir(self):
            return str(tmp_path)

    # defect_no=10を指定(範囲外) -> 404を返す
    response = defect_image(
        dataset_type="ADC",
        dataset_name="test_dataset",
        result_name="result1",
        mfov_no=1,
        sfov_no=1,
        defect_no=10,
        ref_type="defect",
        settings=DummySettings(),
    )
    assert response.status_code == 404


def test_defect_image_blob_success(tmp_path):
    """ブロブ画像取得成功テスト"""
    from zipfile import ZipFile
    from webapp.routers.datasets import defect_image

    dataset_dir = tmp_path / "ADC" / "test_dataset" / "Sources" / "result1" / "0000001"
    dataset_dir.mkdir(parents=True)

    zip_path = dataset_dir / "001.zip"
    with ZipFile(zip_path, "w") as zf:
        zf.writestr("001_0002B.png", b"fake_png_data_blob")

    class DummySettings:
        @property
        def dataset_dir(self):
            return str(tmp_path)

    response = defect_image(
        dataset_type="ADC",
        dataset_name="test_dataset",
        result_name="result1",
        mfov_no=1,
        sfov_no=1,
        defect_no=2,
        ref_type="blob",
        settings=DummySettings(),
    )

    assert response.status_code == 200
    assert response.media_type == "image/png"
    assert response.body == b"fake_png_data_blob"


def test_defect_image_ref1_success(tmp_path):
    """参照画像1取得成功テスト"""
    from zipfile import ZipFile
    from webapp.routers.datasets import defect_image

    dataset_dir = tmp_path / "ADC" / "test_dataset" / "Sources" / "result1" / "0000001"
    dataset_dir.mkdir(parents=True)

    zip_path = dataset_dir / "001.zip"
    with ZipFile(zip_path, "w") as zf:
        zf.writestr("001_0002R1.png", b"fake_png_data_ref1")

    class DummySettings:
        @property
        def dataset_dir(self):
            return str(tmp_path)

    response = defect_image(
        dataset_type="ADC",
        dataset_name="test_dataset",
        result_name="result1",
        mfov_no=1,
        sfov_no=1,
        defect_no=2,
        ref_type="ref1",
        settings=DummySettings(),
    )

    assert response.status_code == 200
    assert response.media_type == "image/png"
    assert response.body == b"fake_png_data_ref1"


def test_defect_image_ref2_success(tmp_path):
    """参照画像2取得成功テスト"""
    from zipfile import ZipFile
    from webapp.routers.datasets import defect_image

    dataset_dir = tmp_path / "ADC" / "test_dataset" / "Sources" / "result1" / "0000001"
    dataset_dir.mkdir(parents=True)

    zip_path = dataset_dir / "001.zip"
    with ZipFile(zip_path, "w") as zf:
        zf.writestr("001_0002R2.png", b"fake_png_data_ref2")

    class DummySettings:
        @property
        def dataset_dir(self):
            return str(tmp_path)

    response = defect_image(
        dataset_type="ADC",
        dataset_name="test_dataset",
        result_name="result1",
        mfov_no=1,
        sfov_no=1,
        defect_no=2,
        ref_type="ref2",
        settings=DummySettings(),
    )

    assert response.status_code == 200
    assert response.media_type == "image/png"
    assert response.body == b"fake_png_data_ref2"


def test_defect_image_invalid_ref_type(tmp_path):
    """不正なref_type指定時は404を返す"""
    from zipfile import ZipFile
    from webapp.routers.datasets import defect_image

    dataset_dir = tmp_path / "ADC" / "test_dataset" / "Sources" / "result1" / "0000001"
    dataset_dir.mkdir(parents=True)

    zip_path = dataset_dir / "001.zip"
    with ZipFile(zip_path, "w") as zf:
        zf.writestr("001_0002.png", b"fake_png_data")

    class DummySettings:
        @property
        def dataset_dir(self):
            return str(tmp_path)

    response = defect_image(
        dataset_type="ADC",
        dataset_name="test_dataset",
        result_name="result1",
        mfov_no=1,
        sfov_no=1,
        defect_no=2,
        ref_type="zzz",
        settings=DummySettings(),
    )

    assert response.status_code == 404
