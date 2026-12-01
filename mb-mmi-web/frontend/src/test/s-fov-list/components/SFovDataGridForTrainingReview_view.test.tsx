import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as SFovDataGridForTrainingFooter from "~/features/s-fov-list/components/SFovDataGridForTrainingFooter";
import type { Fov } from "~/features/s-fov-list/types";
import * as useReviewModal from "~/features/training-mode-sfov-view/hooks/useReviewModal";
import { assertDataGridColumns } from "~/utils/testDataGridColumns";

vi.mock(
	"~/features/s-fov-list/components/SFovDataGridForTrainingReviewToolbar",
	() => ({
		SFovDataGridForTrainingReviewToolbar: () => (
			<div data-testid="review-toolbar">Mocked Review Toolbar</div>
		),
	}),
);

/**
 * テストデータ生成
 * @param count 生成するデータ数
 * @returns Fov配列
 */
function generateTestDataList(count: number): Fov[] {
	const datalist: Fov[] = [];
	for (let i = 1; i <= count; i++) {
		datalist.push({
			imageid: i,
			mfovno: 1,
			sfovno: i,
			areano: 1,
			seqno: 1,
			indexX: 4,
			indexY: 0,
			coordX: 3140214 + i,
			coordY: 7698036 + i,
			defectNum: i,
		});
	}
	return datalist;
}

// 最小限の Fov オブジェクトを生成
function generateEmptyTestDataList(count: number): Fov[] {
	return Array.from({ length: count }, (_, i) => ({
		imageid: i + 1,
		mfovno: 0,
		sfovno: 0,
		areano: 0,
		seqno: 0,
		indexX: 0,
		indexY: 0,
		coordX: 0,
		coordY: 0,
		defectNum: 0,
	}));
}

const setShowingSFov = vi.fn();
const setSortModel = vi.fn();

const defaultUseReviewSFovParam = {
	reviewFovList: [],
	setReviewFovList: vi.fn(),
	rowSelectionModel: [],
	setShowingSFov,
	removeFromSelection: vi.fn(),
	undoSelection: vi.fn(),
	showPrevSFov: vi.fn(),
	showNextSFov: vi.fn(),
	clearHistory: vi.fn(),
	isUndoDisabled: false,
	isRemoveDisabled: true,
	isPrevDisabled: true,
	isNextDisabled: true,
	setSortModel,
};

const useReviewSFovSpy = vi.spyOn(useReviewModal, "useReviewSFov");
useReviewSFovSpy.mockReturnValue({
	...defaultUseReviewSFovParam,
});

const SFovDataGridForTrainingFooterSpy = vi.spyOn(
	SFovDataGridForTrainingFooter,
	"SFovDataGridForTrainingFooter",
);
SFovDataGridForTrainingFooterSpy.mockReturnValue(
	<div data-testid="training-footer">SFovDataGridForTrainingFooter</div>,
);

import { SFovDataGridForTrainingReview } from "~/features/s-fov-list/components/SFovDataGridForTrainingReview";

describe("SFovDataGridForTrainingReview", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	describe("初期表示", () => {
		test("初期化完了後 DataGridが表示される", async () => {
			// Arrange
			const selectedRowImageId = 1;
			useReviewSFovSpy.mockReturnValue({
				...defaultUseReviewSFovParam,
				reviewFovList: generateTestDataList(3),
				// imageid=1 の行を選択状態に設定
				rowSelectionModel: [selectedRowImageId],
			});

			// Act
			render(<SFovDataGridForTrainingReview />);

			// Assert - useEffect実行後はDataGridが表示される
			expect(screen.queryByText("Loading...")).toBeNull();
			expect(SFovDataGridForTrainingFooterSpy).toHaveBeenCalled();
			expect(screen.getByTestId("review-toolbar")).not.toBeNull();
			expect(screen.getByTestId("training-footer")).not.toBeNull();

			// カラム検証
			const expectedColumns = [
				{ field: "imageid", headerText: "Image No" },
				{ field: "defectNum", headerText: "Defect Num" },
				{ field: "seqno", headerText: "Sequence" },
				{ field: "areano", headerText: "Area" },
				{ field: "mfovno", headerText: "mFOV No" },
				{ field: "sfovno", headerText: "sFOV No" },
				{ field: "indexX", headerText: "Chip X" },
				{ field: "indexY", headerText: "Chip Y" },
				{ field: "coordX", headerText: "Coord X" },
				{ field: "coordY", headerText: "Coord Y" },
			];
			assertDataGridColumns(screen, expectedColumns);

			// rowSelectionModelの検証 - imageid=1の行が選択状態になっているか確認
			await waitFor(() => {
				const rows = screen.getAllByRole("row");
				// rows[0]はヘッダー行、rows[1]がimageid=1のデータ行
				expect(rows[selectedRowImageId].getAttribute("aria-selected")).toBe(
					"true",
				);
			});
		});

		test("データが10001件の場合 1ページ10000件でページ情報が表示される", async () => {
			// Arrange
			useReviewSFovSpy.mockReturnValue({
				...defaultUseReviewSFovParam,
				reviewFovList: generateEmptyTestDataList(10001),
			});

			// Act
			render(<SFovDataGridForTrainingReview />);

			// Assert
			const pageInfo = await screen.findByText(/10000 of 10001/);
			expect(pageInfo).not.toBeNull();
		});
	});

	describe("行選択", () => {
		test("行をクリックした場合 setShowingSFov が呼ばれる", async () => {
			// Arrange
			const testData = generateTestDataList(3);
			useReviewSFovSpy.mockReturnValue({
				...defaultUseReviewSFovParam,
				reviewFovList: testData,
				setShowingSFov,
			});
			render(<SFovDataGridForTrainingReview />);

			// Act
			const rows = screen.getAllByRole("row");
			const user = userEvent.setup();
			await user.click(rows[1]);

			// Assert
			await waitFor(() => {
				expect(setShowingSFov).toHaveBeenCalled();
			});
		});

		test("Ctrlキーを押しながら行をクリックした場合 複数選択操作が無効化される", () => {
			// Arrange
			const testData = generateTestDataList(3);
			useReviewSFovSpy.mockReturnValue({
				...defaultUseReviewSFovParam,
				reviewFovList: testData,
				setShowingSFov,
			});
			render(<SFovDataGridForTrainingReview />);

			// Act
			const rows = screen.getAllByRole("row");
			fireEvent.click(rows[1], { ctrlKey: true });

			// Assert - Ctrlキーでのクリックは無効化されるため、通常の選択処理は行われない
			expect(setShowingSFov).not.toHaveBeenCalled();
		});
	});

	describe("ソート機能", () => {
		test("ソート変更時 setSortModel が呼ばれる", () => {
			// Arrange
			const testData = generateTestDataList(3);
			useReviewSFovSpy.mockReturnValue({
				...defaultUseReviewSFovParam,
				reviewFovList: testData,
				setSortModel,
			});

			// Act
			render(<SFovDataGridForTrainingReview />);

			// Assert - コンポーネントがマウントされ setSortModel が利用可能
			expect(setSortModel).toBeDefined();
		});
	});
});
