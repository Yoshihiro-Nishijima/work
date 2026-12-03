import { DataGridPro, type GridColDef } from "@mui/x-data-grid-pro";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import { ADCDataGridToolbar } from "~/features/adc-annotation/components/ADCDataGridToolbar";
import * as useDatasetDefectHook from "~/features/adc-annotation/hooks/useDatasetDefect";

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
					props.setSort([{ field: "abnormality", direction: "desc" }]);
				}}
			>
				Sort Button
			</button>
		);
	},
}));

describe("ADCDataGridToolbar", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		sortButtonSpy.mockClear();
		vi.restoreAllMocks();
	});

	test("描画確認", () => {
		// Arrange 準備
		const columns: GridColDef[] = [
			{ field: "abnormality", headerName: "Abnormality" },
		];
		const setSort = vi.fn();
		vi.spyOn(useDatasetDefectHook, "useDatasetDefect").mockReturnValue({
			sort: [],
			setSort,
		} as unknown as ReturnType<typeof useDatasetDefectHook.useDatasetDefect>);

		// Act 実行
		render(
			<DataGridPro
				columns={[]}
				rows={[]}
				slots={{
					toolbar: () => ADCDataGridToolbar(columns),
				}}
			/>,
		);

		// Assert 検証
		expect(screen.queryByLabelText(/columns/i)).not.toBeNull();
		expect(screen.queryByLabelText(/filter/i)).not.toBeNull();
		expect(screen.queryByTestId("sort-button")).not.toBeNull();
		expect(sortButtonSpy).toHaveBeenCalledWith({
			columns,
			sort: [],
			setSort,
		});
	});

	test("Sort ボタンで setSort が呼ばれる", async () => {
		// Arrange 準備
		const columns: GridColDef[] = [
			{ field: "abnormality", headerName: "Abnormality" },
		];
		const setSort = vi.fn();
		vi.spyOn(useDatasetDefectHook, "useDatasetDefect").mockReturnValue({
			sort: [],
			setSort,
		} as unknown as ReturnType<typeof useDatasetDefectHook.useDatasetDefect>);

		// Act 実行
		render(
			<DataGridPro
				columns={[]}
				rows={[]}
				slots={{
					toolbar: () => ADCDataGridToolbar(columns),
				}}
			/>,
		);
		const user = userEvent.setup();
		await user.click(screen.getByTestId("sort-button"));

		// Assert 検証
		expect(setSort).toHaveBeenCalledWith([
			{ field: "abnormality", direction: "desc" },
		]);
	});
});
