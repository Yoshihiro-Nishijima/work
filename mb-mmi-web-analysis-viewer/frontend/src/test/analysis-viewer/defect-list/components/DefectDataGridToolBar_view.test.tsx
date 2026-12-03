import {
	DataGridPro,
	type GridColDef,
	type GridFilterModel,
	GridLogicOperator,
} from "@mui/x-data-grid-pro";
import {
	cleanup,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useMemo, useState } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";

const {
	addHistogramMock,
	useAnalysisDefectMock,
	useAnalysisDefectListViewMock,
} = vi.hoisted(() => ({
	addHistogramMock: vi.fn(),
	useAnalysisDefectMock: vi.fn(),
	useAnalysisDefectListViewMock: vi.fn(),
}));

vi.mock("~/features/analysis-viewer/defect-list/hooks/useDefect", () => ({
	useAnalysisDefect: useAnalysisDefectMock,
}));

vi.mock(
	"~/features/analysis-viewer/defect-histogram/hooks/useDefectHistogram",
	() => ({
		useAnalysisDefectHistogram: () => ({
			addHistogram: addHistogramMock,
		}),
	}),
);

vi.mock(
	"~/features/analysis-viewer/defect-list/hooks/useDefectListView",
	() => ({
		useAnalysisDefectListView: useAnalysisDefectListViewMock,
	}),
);

vi.mock("~/components/elements/DataGrid/SortButton", () => ({
	SortButton: () => null,
}));

import { ANALYSIS_VIEWER_FILTER_PANEL_CONTAINER_ID } from "~/features/analysis-viewer/core/layouts/analysisViewerLayout";
import { useAnalysisDefectHistogramFilterOperators } from "~/features/analysis-viewer/defect-histogram/hooks/useDefectHistogramFilterOperators";
import { DefectDataGridToolBar } from "~/features/analysis-viewer/defect-list/components/DefectDataGridToolBar";

const fieldHeaderNames = { width: "Width" };
const rows = [{ id: 1, name: "defect-a", width: 50 }];

const TestGrid = ({
	onFilterModelChange,
	initialFilterModel,
}: {
	onFilterModelChange: (model: GridFilterModel) => void;
	initialFilterModel?: GridFilterModel;
}): JSX.Element => {
	const [filterModel, setFilterModel] = useState<GridFilterModel>(
		initialFilterModel ?? { items: [] },
	);
	const { defectHistogramFilterOperators } =
		useAnalysisDefectHistogramFilterOperators(fieldHeaderNames);
	const columns = useMemo<GridColDef[]>(
		() => [
			{ field: "name", headerName: "Name", type: "string", width: 180 },
			{
				field: "width",
				headerName: "Width",
				type: "number",
				width: 100,
				filterOperators: defectHistogramFilterOperators,
			},
		],
		[defectHistogramFilterOperators],
	);

	const handleFilterModelChange = (model: GridFilterModel): void => {
		setFilterModel(model);
		onFilterModelChange(model);
	};

	return (
		<>
			<div id={ANALYSIS_VIEWER_FILTER_PANEL_CONTAINER_ID} />
			<DataGridPro
				columns={columns}
				rows={rows}
				filterModel={filterModel}
				onFilterModelChange={handleFilterModelChange}
				slots={{
					toolbar: () => DefectDataGridToolBar(columns),
				}}
			/>
		</>
	);
};

describe("DefectDataGridToolBar Portal filter panel", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("Grid Context内のfilter panelを外部hostに表示し、unmount時に破棄する", async () => {
		useAnalysisDefectMock.mockReturnValue({
			sort: [],
			setSort: vi.fn(),
		});
		useAnalysisDefectListViewMock.mockReturnValue({
			defectListView: "list",
			setDefectListView: vi.fn(),
		});
		const onFilterModelChange = vi.fn();
		const user = userEvent.setup();

		const { unmount } = render(
			<TestGrid onFilterModelChange={onFilterModelChange} />,
		);

		const host = document.getElementById(
			ANALYSIS_VIEWER_FILTER_PANEL_CONTAINER_ID,
		);
		if (host == null) {
			throw new Error("Filter panel host was not rendered");
		}
		await waitFor(() => {
			expect(
				within(host).getByRole("button", {
					name: /add filter/i,
				}),
			).not.toBeNull();
		});
		expect(screen.queryByRole("button", { name: /show filters/i })).toBeNull();

		const previousItemCount =
			onFilterModelChange.mock.calls.at(-1)?.[0].items.length ?? 0;
		await user.click(
			within(host).getByRole("button", {
				name: /add filter/i,
			}),
		);
		await waitFor(() => {
			expect(onFilterModelChange).toHaveBeenCalled();
			expect(
				onFilterModelChange.mock.calls.at(-1)?.[0].items.length,
			).toBeGreaterThan(previousItemCount);
		});
		const columnSelectors = within(host).getAllByRole("combobox", {
			name: /columns/i,
		});
		const columnSelector = columnSelectors.at(-1);
		if (columnSelector == null) {
			throw new Error("Filter column selector was not rendered");
		}
		await user.selectOptions(columnSelector, "width");

		const operatorSelectors = within(host).getAllByRole("combobox", {
			name: /operator/i,
		});
		const operatorSelector = operatorSelectors.at(-1);
		if (operatorSelector == null) {
			throw new Error("Filter operator selector was not rendered");
		}
		await user.selectOptions(operatorSelector, ">");

		const valueInputs =
			await within(host).findAllByPlaceholderText("Filter value");
		const valueInput = valueInputs.at(-1);
		if (valueInput == null) {
			throw new Error("Filter value input was not rendered");
		}
		await user.type(valueInput, "50");
		await waitFor(() => {
			expect(
				onFilterModelChange.mock.calls.at(-1)?.[0].items.at(-1),
			).toMatchObject({
				field: "width",
				operator: ">",
			});
			expect(
				Number(onFilterModelChange.mock.calls.at(-1)?.[0].items.at(-1)?.value),
			).toBe(50);
		});
		const histogramFilter = onFilterModelChange.mock.calls
			.at(-1)?.[0]
			.items.at(-1);
		if (histogramFilter == null) {
			throw new Error("Committed filter item was not available");
		}
		await user.click(within(host).getByRole("button", { name: /histogram/i }));
		expect(addHistogramMock).toHaveBeenCalledWith(
			"width",
			{
				field: histogramFilter.field,
				operator: histogramFilter.operator,
				value: histogramFilter.value,
			},
			"Width",
		);
		expect((valueInput as HTMLInputElement).value).toBe("50");
		const countBeforeDelete =
			onFilterModelChange.mock.calls.at(-1)?.[0].items.length ?? 0;
		const deleteButtons = within(host).getAllByRole("button", {
			name: /delete/i,
		});
		const deleteButton = deleteButtons.at(-1);
		if (deleteButton == null) {
			throw new Error("Delete filter button was not rendered");
		}
		await user.click(deleteButton);
		await waitFor(() => {
			expect(
				onFilterModelChange.mock.calls.at(-1)?.[0].items.length,
			).toBeLessThan(countBeforeDelete);
		});

		unmount();
		expect(host?.childElementCount).toBe(0);
	});

	test("複数条件のAND/OR選択がPortalからfilterModelへ反映される", async () => {
		useAnalysisDefectMock.mockReturnValue({
			sort: [],
			setSort: vi.fn(),
		});
		useAnalysisDefectListViewMock.mockReturnValue({
			defectListView: "list",
			setDefectListView: vi.fn(),
		});
		const user = userEvent.setup();
		const onFilterModelChange = vi.fn();
		const { unmount } = render(
			<TestGrid
				initialFilterModel={{
					items: [
						{ field: "name", operator: "contains", value: "defect-a" },
						{ field: "width", operator: ">", value: 20 },
					],
					logicOperator: GridLogicOperator.And,
				}}
				onFilterModelChange={onFilterModelChange}
			/>,
		);
		const host = document.getElementById(
			ANALYSIS_VIEWER_FILTER_PANEL_CONTAINER_ID,
		);
		if (host == null) {
			throw new Error("Filter panel host was not rendered");
		}
		const panelContent = host.querySelector(".MuiDataGrid-panelContent");
		expect(panelContent).not.toBeNull();
		const filterForms = panelContent?.querySelectorAll(
			".MuiDataGrid-filterForm",
		);
		expect(filterForms).toHaveLength(2);
		for (const form of Array.from(filterForms ?? [])) {
			for (const selector of [
				".MuiDataGrid-filterFormColumnInput",
				".MuiDataGrid-filterFormOperatorInput",
				".MuiDataGrid-filterFormValueInput",
				".MuiDataGrid-filterFormLogicOperatorInput",
				".MuiDataGrid-filterFormDeleteIcon",
			]) {
				expect(form.querySelector(selector)).not.toBeNull();
			}
		}
		expect(host.querySelector(".MuiDataGrid-panelFooter")).not.toBeNull();
		const logicOperator = await within(host).findByRole("combobox", {
			name: /logic operator/i,
		});
		expect(logicOperator.getAttribute("disabled")).toBeNull();

		await user.selectOptions(logicOperator, "or");
		await waitFor(() => {
			expect(onFilterModelChange.mock.calls.at(-1)?.[0].logicOperator).toBe(
				GridLogicOperator.Or,
			);
		});

		unmount();
	});
});
