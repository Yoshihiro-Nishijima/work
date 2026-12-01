import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import type { Pagination } from "~/features/job-manager-info/types";
import { SegmentationImageDataGrid } from "~/features/segmentation-image-list/components/SegmentationImageDataGrid";
import * as useSegmentationImageList from "~/features/segmentation-image-list/hooks/useSegmentationImageList";
import type { SegmentationImage } from "~/features/segmentation-image-list/types";
import {
	assertDataGridColumns,
	getColumnSort,
	getDataGridColumns,
} from "~/utils/testDataGridColumns";

/**
 * テストデータ生成（API応答形式で返却）
 * @param total - 全体のデータ件数
 * @param limit - 生成するデータの上限（通常はpageSize）
 * @returns API応答形式 { total, imageList }
 */
function generateTestDataList(
	total: number,
	limit: number,
): { total: number; imageList: SegmentationImage[] } {
	const actualCount = Math.min(total, limit);
	const datalist: SegmentationImage[] = [];
	for (let i = 1; i < actualCount + 1; i++) {
		datalist.push({
			trainingImageNo: i,
			resultNo: 1,
			areaNo: 1,
			mfovNo: 1,
			sfovNo: 1,
		});
	}
	return { total, imageList: datalist };
}

const pagination: Pagination = { page: 0, pageSize: 100000 };
const useSegmentationImageListSpy = vi.spyOn(
	useSegmentationImageList,
	"useSegmentationImageList",
);

describe("SegmentationImageDataGrid", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	describe("初期表示", () => {
		test("データが1ページで収まる場合", async () => {
			// Arrange
			const total: number = 1;
			const selectedFov: SegmentationImage = {
				trainingImageNo: 1,
				resultNo: 1,
				areaNo: 1,
				mfovNo: 1,
				sfovNo: 1,
			};
			useSegmentationImageListSpy.mockReturnValue({
				modelName: "test",
				...generateTestDataList(total, pagination.pageSize),
				pagination,
				selectedFov,
				setPagination: vi.fn(),
				setSelectedFovNo: vi.fn(),
			});

			// Act
			render(<SegmentationImageDataGrid />);

			// Assert - カラム定義と初期ソートを検証
			expect(screen.queryByRole("grid")).not.toBeNull();
			const expectedColumns = [
				{ field: "trainingImageNo", headerText: "Training Image No" },
			];
			assertDataGridColumns(screen, expectedColumns);
			const cols = getDataGridColumns(screen);
			// 初期ソートは設定されていない
			expect(getColumnSort(cols.headers, "trainingImageNo")).toBe("none");

			expect(screen.queryByText("1")).not.toBeNull();
			expect(useSegmentationImageListSpy).toHaveBeenCalledTimes(1);

			// ページング情報は[表示されているデータの範囲] of [全データ件数]
			expect(screen.queryByText("1–1 of 1")).not.toBeNull();
		});

		test("データが複数ページある場合", () => {
			// Arrange
			const total: number = 11;
			const pageSize = 10;
			const selectedFov: SegmentationImage = {
				trainingImageNo: 1,
				resultNo: 1,
				areaNo: 1,
				mfovNo: 1,
				sfovNo: 1,
			};
			useSegmentationImageListSpy.mockReturnValue({
				modelName: "test11",
				...generateTestDataList(total, pageSize),
				pagination: { page: 0, pageSize },
				selectedFov,
				setPagination: vi.fn(),
				setSelectedFovNo: vi.fn(),
			});

			// Act
			render(<SegmentationImageDataGrid />);

			// Assert
			expect(screen.queryByRole("grid")).not.toBeNull();
			const expectedColumns = [
				{ field: "trainingImageNo", headerText: "Training Image No" },
			];
			assertDataGridColumns(screen, expectedColumns);
			const cols = getDataGridColumns(screen);
			// 初期ソートは設定されていない
			expect(getColumnSort(cols.headers, "trainingImageNo")).toBe("none");

			expect(screen.queryByText("1")).not.toBeNull();
			expect(screen.queryByText("10")).not.toBeNull();
			expect(useSegmentationImageListSpy).toHaveBeenCalledTimes(1);

			// ページング情報は[表示されているデータの範囲] of [全データ件数]
			expect(screen.queryByText("1–10 of 11")).not.toBeNull();
		});
	});

	describe("行選択", () => {
		test("selectedFovがnullの場合 選択行がない", async () => {
			// Arrange
			const total: number = 2;
			const setSelectedFovNoMock = vi.fn();
			useSegmentationImageListSpy.mockReturnValue({
				modelName: "test",
				...generateTestDataList(total, pagination.pageSize),
				pagination,
				selectedFov: null as unknown as SegmentationImage,
				setPagination: vi.fn(),
				setSelectedFovNo: setSelectedFovNoMock,
			});

			// Act
			render(<SegmentationImageDataGrid />);

			// Assert
			await waitFor(() => {
				const rows = screen.getAllByRole("row");
				const selectedRows = rows.filter((row) =>
					row.classList.contains("Mui-selected"),
				);
				expect(selectedRows.length).toBe(0);
				expect(setSelectedFovNoMock).not.toHaveBeenCalled();
			});
		});

		test("selectedFovが設定されている場合 該当行が選択される", async () => {
			// Arrange
			const total: number = 3;
			const selectedFov: SegmentationImage = {
				trainingImageNo: 2,
				resultNo: 1,
				areaNo: 1,
				mfovNo: 1,
				sfovNo: 1,
			};
			useSegmentationImageListSpy.mockReturnValue({
				modelName: "test",
				...generateTestDataList(total, pagination.pageSize),
				pagination,
				selectedFov,
				setPagination: vi.fn(),
				setSelectedFovNo: vi.fn(),
			});

			// Act
			render(<SegmentationImageDataGrid />);

			// Assert
			await waitFor(() => {
				const rows = screen.getAllByRole("row");
				const selectedRows = rows.filter((row) =>
					row.classList.contains("Mui-selected"),
				);
				expect(selectedRows.length).toBe(1);
			});
		});

		test("行をクリック setSelectedFovNoが呼ばれる", async () => {
			// Arrange
			const total: number = 3;
			const setSelectedFovNoMock = vi.fn();
			useSegmentationImageListSpy.mockReturnValue({
				modelName: "test",
				...generateTestDataList(total, pagination.pageSize),
				pagination,
				selectedFov: {} as unknown as SegmentationImage,
				setPagination: vi.fn(),
				setSelectedFovNo: setSelectedFovNoMock,
			});
			render(<SegmentationImageDataGrid />);

			// Act
			const user = userEvent.setup();
			await waitFor(() => {
				expect(screen.getByText("2")).not.toBeNull();
			});
			await user.click(screen.getByText("2"));

			// Assert
			await waitFor(() => {
				expect(setSelectedFovNoMock).toHaveBeenCalledWith(2);
			});
		});
	});

	describe("onRowSelectionModelChange コールバックの分岐", () => {
		test("selectedRow.length === 0 の場合 setSelectedFovNo が呼ばれない", async () => {
			// Arrange
			const total: number = 3;
			const setSelectedFovNoMock = vi.fn();
			const selectedFov: SegmentationImage = {
				trainingImageNo: 1,
				resultNo: 1,
				areaNo: 1,
				mfovNo: 1,
				sfovNo: 1,
			};
			useSegmentationImageListSpy.mockReturnValue({
				modelName: "test",
				...generateTestDataList(total, pagination.pageSize),
				pagination,
				selectedFov,
				setPagination: vi.fn(),
				setSelectedFovNo: setSelectedFovNoMock,
			});
			render(<SegmentationImageDataGrid />);

			// Act: 背景クリックによる選択解除（length=0のケース）
			const user = userEvent.setup();
			await user.click(screen.getByRole("grid"));
			expect(setSelectedFovNoMock).not.toHaveBeenCalled();

			// Assert: 選択解除により空配列が渡されるため、setSelectedFovNoは呼ばれない
			await waitFor(() => {
				expect(setSelectedFovNoMock).not.toHaveBeenCalled();
			});
		});

		test("selectedRow.length > 0 の場合 setSelectedFovNo が呼ばれる", async () => {
			// Arrange
			const total: number = 3;
			const setSelectedFovNoMock = vi.fn();
			useSegmentationImageListSpy.mockReturnValue({
				modelName: "test",
				...generateTestDataList(total, pagination.pageSize),
				pagination,
				selectedFov: null as unknown as SegmentationImage,
				setPagination: vi.fn(),
				setSelectedFovNo: setSelectedFovNoMock,
			});
			render(<SegmentationImageDataGrid />);

			// Act: 行をクリックして選択（length=1のケース）
			const user = userEvent.setup();
			await waitFor(() => {
				expect(screen.getByText("2")).not.toBeNull();
			});
			await user.click(screen.getByText("2"));

			// Assert: 配列に1要素が含まれるため、setSelectedFovNoが呼ばれる
			await waitFor(() => {
				expect(setSelectedFovNoMock).toHaveBeenCalledWith(2);
			});
		});
	});
});
