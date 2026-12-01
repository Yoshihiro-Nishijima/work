import { DataGridPro, type GridColDef } from "@mui/x-data-grid-pro";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import { DefectDataGridToolBar } from "~/features/defect-list/components/DefectDataGridToolBar";
import * as useDefect from "~/features/defect-list/hooks/useDefect";
import * as useDefectListView from "~/features/defect-list/hooks/useDefectListView";

const sortButtonSpy = vi.fn();

vi.mock("~/components/elements/DataGrid/SortButton", () => ({
	SortButton: (props: {
		columns: GridColDef[];
		sort: unknown[];
		setSort: (sort: unknown[]) => void;
	}): JSX.Element => {
		sortButtonSpy(props);
		return (
			<button
				type="button"
				data-testid="sort-button"
				onClick={() => {
					props.setSort([{ field: "defectId", direction: "desc" }]);
				}}
			>
				Sort Button
			</button>
		);
	},
}));
const setDefectListView = vi.fn();

describe("DefectDataGridToolBar", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("描画確認", () => {
		// Arrange 準備
		const columns: GridColDef[] = [{ field: "defectId", headerName: "ID" }];
		const setSort = vi.fn();
		const useDefectListViewSpy = vi.spyOn(
			useDefectListView,
			"useDefectListView",
		);
		useDefectListViewSpy.mockReturnValue({
			setDefectListView,
			defectListView: "list",
		});
		vi.spyOn(useDefect, "useDefect").mockReturnValue({
			sort: [],
			setSort,
		} as unknown as ReturnType<typeof useDefect.useDefect>);

		// Act 実行
		render(
			<DataGridPro
				columns={[]}
				rows={[]}
				slots={{
					toolbar: () => DefectDataGridToolBar(columns),
				}}
			/>,
		);

		// Assert 検証
		// ビュー切替ボタン
		const toggleButtons = screen.getAllByRole("button");
		expect(
			toggleButtons.some((btn) => btn.getAttribute("value") === "list"),
		).toBeTruthy();
		expect(
			toggleButtons.some(
				(btn) => btn.getAttribute("value") === "thumbnailList",
			),
		).toBeTruthy();
		expect(
			toggleButtons.some((btn) => btn.getAttribute("value") === "thumbnail"),
		).toBeTruthy();
		// Columns/Filter/SortByボタン
		expect(screen.queryByLabelText(/columns/i)).not.toBeNull();
		expect(screen.queryByLabelText(/filter/i)).not.toBeNull();
		expect(screen.queryByTestId("sort-button")).not.toBeNull();
		expect(sortButtonSpy).toHaveBeenCalledWith({
			columns,
			sort: [],
			setSort,
		});
	});

	test("View切替ボタンクリック操作(handleChange)", async () => {
		// Arrange 準備
		const columns: GridColDef[] = [{ field: "defectId", headerName: "ID" }];
		const setSort = vi.fn();
		const useDefectListViewSpy = vi.spyOn(
			useDefectListView,
			"useDefectListView",
		);
		useDefectListViewSpy.mockReturnValue({
			setDefectListView,
			defectListView: "list",
		});
		vi.spyOn(useDefect, "useDefect").mockReturnValue({
			sort: [],
			setSort,
		} as unknown as ReturnType<typeof useDefect.useDefect>);

		// Act 実行
		render(
			<DataGridPro
				columns={[]}
				rows={[]}
				slots={{
					toolbar: () => DefectDataGridToolBar(columns),
				}}
			/>,
		);

		const user = userEvent.setup();
		vi.resetAllMocks();

		//初期list選択のため、thumbailList,thumbnailに切り替わることを確認
		await user.click(screen.getByTestId("SplitscreenIcon"));
		expect(setDefectListView).toBeCalledWith("thumbnailList");

		await user.click(screen.getByTestId("GridViewIcon"));
		expect(setDefectListView).toBeCalledWith("thumbnail");
	});

	test("thumbnailが表示されている場合 COLUMNSボタンが表示されない", () => {
		// Arrange 準備
		const columns: GridColDef[] = [{ field: "defectId", headerName: "ID" }];
		const setSort = vi.fn();
		const useDefectListViewSpy = vi.spyOn(
			useDefectListView,
			"useDefectListView",
		);
		useDefectListViewSpy.mockReturnValue({
			setDefectListView,
			defectListView: "thumbnail",
		});
		vi.spyOn(useDefect, "useDefect").mockReturnValue({
			sort: [],
			setSort,
		} as unknown as ReturnType<typeof useDefect.useDefect>);

		// Act 実行
		render(
			<DataGridPro
				columns={[]}
				rows={[]}
				slots={{ toolbar: () => DefectDataGridToolBar(columns) }}
			/>,
		);

		// Assert 検証
		expect(screen.queryByLabelText(/columns/i)).toBeNull();
		expect(screen.queryByLabelText(/filter/i)).not.toBeNull();
		expect(screen.queryByTestId("sort-button")).not.toBeNull();
	});
});
