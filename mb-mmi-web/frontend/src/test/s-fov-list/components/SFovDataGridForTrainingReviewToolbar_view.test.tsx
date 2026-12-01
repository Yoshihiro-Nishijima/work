import { DataGridPro } from "@mui/x-data-grid-pro";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import { SFovDataGridForTrainingReviewToolbar } from "~/features/s-fov-list/components/SFovDataGridForTrainingReviewToolbar";
import * as useReviewSFov from "~/features/training-mode-sfov-view/hooks/useReviewModal";

const useReviewSFovSpy = vi.spyOn(useReviewSFov, "useReviewSFov");
const defaultUseReviewSFovParam = {
	reviewFovList: [],
	setReviewFovList: vi.fn(),
	rowSelectionModel: [1],
	setShowingSFov: vi.fn(),
	removeFromSelection: vi.fn(),
	undoSelection: vi.fn(),
	showPrevSFov: vi.fn(),
	showNextSFov: vi.fn(),
	clearHistory: vi.fn(),
	isUndoDisabled: false,
	isRemoveDisabled: false,
	isPrevDisabled: false,
	isNextDisabled: false,
	setSortModel: vi.fn(),
};

describe("SFovDataGridForTrainingReviewToolbar", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	describe("初期表示", () => {
		test("isUndoDisabled:false isRemoveDisabled:false の場合 Undo と Remove が有効になる", () => {
			// Arrange
			useReviewSFovSpy.mockReturnValue(defaultUseReviewSFovParam);

			// Act
			render(
				<DataGridPro
					slots={{ toolbar: SFovDataGridForTrainingReviewToolbar }}
					columns={[]}
					rows={[]}
				/>,
			);

			// Assert
			const undoButton = screen.getByRole("button", { name: "Undo" });
			const removeButton = screen.getByRole("button", { name: "Remove" });
			expect((undoButton as HTMLButtonElement).disabled).toBe(false);
			expect((removeButton as HTMLButtonElement).disabled).toBe(false);
		});

		test("isUndoDisabled:true isRemoveDisabled:false の場合 Undo が無効で Remove が有効になる", () => {
			// Arrange
			useReviewSFovSpy.mockReturnValue({
				...defaultUseReviewSFovParam,
				isUndoDisabled: true,
			});

			// Act
			render(
				<DataGridPro
					slots={{ toolbar: SFovDataGridForTrainingReviewToolbar }}
					columns={[]}
					rows={[]}
				/>,
			);

			// Assert
			const undoButton = screen.getByRole("button", { name: "Undo" });
			const removeButton = screen.getByRole("button", { name: "Remove" });
			expect((undoButton as HTMLButtonElement).disabled).toBe(true);
			expect((removeButton as HTMLButtonElement).disabled).toBe(false);
		});

		test("isUndoDisabled:false isRemoveDisabled:true の場合 Undo が有効で Remove が無効になる", () => {
			// Arrange
			useReviewSFovSpy.mockReturnValue({
				...defaultUseReviewSFovParam,
				isRemoveDisabled: true,
			});

			// Act
			render(
				<DataGridPro
					slots={{ toolbar: SFovDataGridForTrainingReviewToolbar }}
					columns={[]}
					rows={[]}
				/>,
			);

			// Assert
			const undoButton = screen.getByRole("button", { name: "Undo" });
			const removeButton = screen.getByRole("button", { name: "Remove" });
			expect((undoButton as HTMLButtonElement).disabled).toBe(false);
			expect((removeButton as HTMLButtonElement).disabled).toBe(true);
		});

		test("isUndoDisabled:true isRemoveDisabled:true の場合 Undo と Remove が無効になる", () => {
			// Arrange
			useReviewSFovSpy.mockReturnValue({
				...defaultUseReviewSFovParam,
				isUndoDisabled: true,
				isRemoveDisabled: true,
			});

			// Act
			render(
				<DataGridPro
					slots={{ toolbar: SFovDataGridForTrainingReviewToolbar }}
					columns={[]}
					rows={[]}
				/>,
			);

			// Assert
			const undoButton = screen.getByRole("button", { name: "Undo" });
			const removeButton = screen.getByRole("button", { name: "Remove" });
			expect((undoButton as HTMLButtonElement).disabled).toBe(true);
			expect((removeButton as HTMLButtonElement).disabled).toBe(true);
		});
	});

	describe("ボタン操作", () => {
		test("Undoボタン押下 undoSelectionが呼ばれる", async () => {
			// Arrange
			const undoSelectionFn = vi.fn();
			useReviewSFovSpy.mockReturnValue({
				...defaultUseReviewSFovParam,
				undoSelection: undoSelectionFn,
			});
			render(
				<DataGridPro
					slots={{ toolbar: SFovDataGridForTrainingReviewToolbar }}
					columns={[]}
					rows={[]}
				/>,
			);

			// Act
			const user = userEvent.setup();
			await user.click(screen.getByText("Undo"));

			// Assert
			expect(undoSelectionFn).toHaveBeenCalled();
		});

		test("Removeボタン押下 removeFromSelectionが呼ばれる", async () => {
			// Arrange
			const removeFromSelectionFn = vi.fn();
			useReviewSFovSpy.mockReturnValue({
				...defaultUseReviewSFovParam,
				removeFromSelection: removeFromSelectionFn,
			});
			render(
				<DataGridPro
					slots={{ toolbar: SFovDataGridForTrainingReviewToolbar }}
					columns={[]}
					rows={[]}
				/>,
			);

			// Act
			const user = userEvent.setup();
			await user.click(screen.getByText("Remove"));

			// Assert
			expect(removeFromSelectionFn).toHaveBeenCalled();
		});
	});
});
