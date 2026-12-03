"""ADDジョブプロセッサのテスト用ヘルパー関数"""


def create_test_directory_and_files(
    mock_settings,
    dataset_type: str,
    dataset_name: str,
    file_names: list[str],
):
    """テスト用のディレクトリと複数のファイルを作成するヘルパー関数

    Args:
        mock_settings: 設定のモック
        dataset_type: データセットタイプ
        dataset_name: データセット名
        file_names: ファイル名のリスト
    """
    dataset_dir = mock_settings.dataset_dir / dataset_type / dataset_name
    dataset_dir.mkdir(parents=True, exist_ok=True)
    files = []
    for file_name in file_names:
        file_path = dataset_dir / file_name
        file_path.write_text("dummy")
        files.append(file_path)
    return dataset_dir, files
