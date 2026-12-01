"""ジョブユーティリティのテスト"""

from mbmmi.util.job_utils import (
    calculate_1per_progress_file_count,
    calculate_stage_progress,
)


class TestCalculateStageProgress:
    """calculate_stage_progress関数のテスト"""

    def test_basic_calculation(self):
        """基本的な進捗計算"""
        # 10個中5個完了、重み80%、ベース10%
        result = calculate_stage_progress(5, 10, 80, 10)
        assert result == 50  # 10 + (5/10 * 80) = 50

    def test_zero_base(self):
        """ベース進捗率が0の場合"""
        result = calculate_stage_progress(3, 10, 100, 0)
        assert result == 30  # 0 + (3/10 * 100) = 30

    def test_all_completed(self):
        """すべて完了した場合"""
        result = calculate_stage_progress(10, 10, 80, 10)
        assert result == 90  # 10 + (10/10 * 80) = 90

    def test_none_completed(self):
        """何も完了していない場合"""
        result = calculate_stage_progress(0, 10, 80, 10)
        assert result == 10  # 10 + (0/10 * 80) = 10

    def test_zero_total(self):
        """総数が0の場合 (ベース値を返す)"""
        result = calculate_stage_progress(0, 0, 100, 50)
        assert result == 50

    def test_zero_total_zero_base(self):
        """総数もベースも0の場合"""
        result = calculate_stage_progress(0, 0, 100, 0)
        assert result == 0

    def test_multiple_stages(self):
        """複数ステージのシミュレーション"""
        # ステージ1: VALIDATION (重み20%)
        progress_stage1 = calculate_stage_progress(10, 10, 20, 0)
        assert progress_stage1 == 20

        # ステージ2: IMPORT (重み80%)
        progress_stage2_half = calculate_stage_progress(5, 10, 80, 20)
        assert progress_stage2_half == 60  # 20 + (5/10 * 80) = 60

        progress_stage2_complete = calculate_stage_progress(10, 10, 80, 20)
        assert progress_stage2_complete == 100  # 20 + (10/10 * 80) = 100

    def test_single_item(self):
        """単一アイテムの処理"""
        result_incomplete = calculate_stage_progress(0, 1, 100, 0)
        assert result_incomplete == 0

        result_complete = calculate_stage_progress(1, 1, 100, 0)
        assert result_complete == 100

    def test_fractional_progress_rounds_down(self):
        """小数点以下は切り捨てられる"""
        # 1/3 * 100 = 33.333... -> 33
        result = calculate_stage_progress(1, 3, 100, 0)
        assert result == 33

        # 2/3 * 100 = 66.666... -> 66
        result = calculate_stage_progress(2, 3, 100, 0)
        assert result == 66

    def test_large_numbers(self):
        """大きな数での計算"""
        result = calculate_stage_progress(5000, 10000, 80, 10)
        assert result == 50  # 10 + (5000/10000 * 80) = 50

    def test_edge_case_weight_zero(self):
        """重みが0の場合"""
        result = calculate_stage_progress(5, 10, 0, 50)
        assert result == 50  # 50 + (5/10 * 0) = 50

    def test_edge_case_weight_100(self):
        """重みが100%の場合"""
        result = calculate_stage_progress(5, 10, 100, 0)
        assert result == 50  # 0 + (5/10 * 100) = 50


class TestCalculate1PerProgressFileCount:
    """calculate_1per_progress_file_count 関数のテスト"""

    def test_example_100_files_weight_80(self):
        """例: 100ファイル、重み80% → 切り上げで2"""
        assert calculate_1per_progress_file_count(100, 80) == 2

    def test_example_1500_files_weight_60(self):
        """例: 1500ファイル、重み60% → 25"""
        assert calculate_1per_progress_file_count(1500, 60) == 25

    def test_example_1200_files_weight_80(self):
        """例: 1200ファイル、重み80% → 15"""
        assert calculate_1per_progress_file_count(1200, 80) == 15

    def test_zero_total_files(self):
        """総ファイル数が0の場合は0"""
        assert calculate_1per_progress_file_count(0, 100) == 0

    def test_small_numbers_round_up(self):
        """切り上げの確認: 1/80 → 0.0125 → 切り上げで1"""
        assert calculate_1per_progress_file_count(1, 80) == 1
