"""
ジョブ処理のユーティリティ関数

ジョブの進捗計算など、汎用的なジョブ処理ユーティリティを提供する
"""


def calculate_stage_progress(
    completed: int, total: int, weight: int, base: int = 0
) -> int:
    """
    ステージの進捗率を計算

    Args:
        completed: 完了したアイテム数
        total: 全体のアイテム数
        weight: ステージの重み (パーセント)
        base: ベース進捗率 (前のステージまでの累積)

    Returns:
        計算された進捗率 (0-100)

    Examples:
        >>> calculate_stage_progress(5, 10, 80, 10)
        50  # base 10% + (5/10 * 80%) = 50%

        >>> calculate_stage_progress(0, 0, 100)
        0  # total=0の場合はbaseを返す
    """
    if total == 0:
        return base
    return base + int((completed / total) * weight)


def calculate_1per_progress_file_count(total_files: int, weight: int) -> int:
    """
    1%の進捗率に該当するファイル数を計算

    Args:
        total_files: 全体のファイル数
        weight: ステージの重み (パーセント)

    Returns:
        進捗率1%あたりのファイル数(小数点以下は切り上げ)

    Examples:
        >>> calculate_1per_progress_file_count(100, 80)
        2  # 100ファイル / 80% = 1.25 → 切り上げで2ファイル

        >>> calculate_1per_progress_file_count(1500, 60)
        25  # 150ファイル / 60% = 25

        >>> calculate_1per_progress_file_count(0, 100)
        0  # total_files=0の場合は0を返す
    """
    if total_files == 0:
        return 0
    from math import ceil

    return ceil(total_files / weight)
