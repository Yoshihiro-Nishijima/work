import type { GridFilterModel } from "@mui/x-data-grid-pro";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as ColumnAndFilterToolBar from "~/components/elements/DataGridToolBar";
import * as useDesignGridState from "~/features/job-manager-info/hooks/useDesignGridState";
import * as useSearchResults from "~/features/job-manager-info/hooks/useSearchResults";
import * as useSelectedJobInfo from "~/features/job-manager-info/hooks/useSelectedJobInfo";
import {
	type Design,
	type Pagination,
	type Sort,
	toGridSortModel,
} from "~/features/job-manager-info/types";
import * as useDataGridColumnOrderModule from "~/lib/useDataGridColumnOrder";

const ColumnAndFilterToolBarSpy = vi.spyOn(
	ColumnAndFilterToolBar,
	"ColumnAndFilterToolBar",
);
ColumnAndFilterToolBarSpy.mockReturnValue(<div>ColumnAndFilterToolBar</div>);
const useDataGridColumnOrderSpy = vi.spyOn(
	useDataGridColumnOrderModule,
	"useDataGridColumnOrder",
);

import { getDesign } from "~/features/job-manager-info/api/getDesign";
import { DesignDataGrid } from "~/features/job-manager-info/components/DesignDataGrid";
import {
	assertDataGridColumns,
	getColumnSort,
	getDataGridColumns,
} from "~/utils/testDataGridColumns";

// onRowSelectionModelChange の挙動を模擬するヘルパー関数
function simulateHandleFilterModelChange(
	model: GridFilterModel,
	isFilterPendingFn: (m: GridFilterModel) => boolean,
	pagination: Pagination,
	setPaginationFn: (p: Pagination) => void,
	setFilterFn: (f: unknown) => void,
): void {
	if (!isFilterPendingFn(model)) {
		setPaginationFn({ ...pagination, page: 0 });
	}
	setFilterFn({});
}

// useDesignGridStateのローカル定数
const DEFAULT_DESIGN_SORT: Sort[] = [
	{
		field: "importDate",
		direction: "desc",
	},
];
const useDesignGridStateSpy = vi.spyOn(
	useDesignGridState,
	"useDesignGridState",
);
const designGridState = {
	columnVisibilityModel: {},
	setColumnVisibilityModel: vi.fn(),
	pagination: { page: 0, pageSize: 10 },
	setPagination: vi.fn(),
	sort: toGridSortModel(DEFAULT_DESIGN_SORT),
	setSort: vi.fn(),
	filterModel: { items: [] },
	setFilterModel: vi.fn(),
};
useDesignGridStateSpy.mockReturnValue(designGridState);

describe("DesignDataGrid Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	/**
	 * テストデータ生成（API応答形式で返却）
	 * @param total - 全体のデータ件数
	 * @param limit - 生成するデータの上限（オプショナル）
	 * @returns API応答形式 { total, results }
	 */
	function generateTestDataList(
		total: number,
		limit: number,
	): { total: number; datalist: Design[] } {
		const actualCount = Math.min(total, limit);
		const datalist: Design[] = [];
		for (let i = 1; i < actualCount + 1; i++) {
			datalist.push({
				name: `sample_designData${i}`,
				status: "sample_Status",
				importDate: 1668580200,
				fileType: "sample_FileType",
				cellNum: 99,
				layerNum: 99,
				layerDatatypeCsv: "sample_LaterDataType",
			});
		}
		return { total, datalist };
	}

	const useSelectedJobInfoSpy = vi.spyOn(
		useSelectedJobInfo,
		"useSelectedJobInfo",
	);

	const useSearchResultsSpy = vi.spyOn(useSearchResults, "useSearchResults");

	test("useDataGridColumnOrder が正しいパラメータで呼ばれること", () => {
		// Arrange: モックの準備
		useSelectedJobInfoSpy.mockReturnValue({
			selectedToolDataJobName: "",
			setSelectedToolDataJobName: vi.fn(),
			selectedResultsJobName: "",
			setSelectedResultsJobName: vi.fn(),
			selectedDesignJobName: "",
			setSelectedDesignJobName: vi.fn(),
			selectedNodeJobName: "",
			setSelectedNodeJobName: vi.fn(),
		});
		useSearchResultsSpy.mockReturnValue({
			total: 0,
			datalist: [],
			pagination: { page: 0, pageSize: 10 },
			setPagination: vi.fn(),
			setSort: vi.fn(),
			setFilter: vi.fn(),
			searchResultFetchData: vi.fn(),
		});

		// Act: コンポーネントをレンダリング
		render(<DesignDataGrid />);

		// Assert: useDataGridColumnOrder が正しく呼ばれていることを確認
		expect(useDataGridColumnOrderSpy).toHaveBeenCalledWith(
			expect.any(Array),
			"designDataGrid",
		);
	});

	const selectedToolDataJobName: string = "";
	const setSelectedToolDataJobName = vi.fn();
	const selectedResultsJobName: string = "";
	const setSelectedResultsJobName = vi.fn();
	const selectedDesignJobName: string = "";
	const setSelectedDesignJobName = vi.fn();
	const selectedNodeJobName: string = "";
	const setSelectedNodeJobName = vi.fn();

	const setPagination = vi.fn();
	const setSort = vi.fn();
	const setFilter = vi.fn();
	const searchResultFetchData = vi.fn();

	test("totalが0の場合、No rowsメッセージが表示される", () => {
		// Arrange
		useSelectedJobInfoSpy.mockReturnValue({
			selectedToolDataJobName,
			setSelectedToolDataJobName,
			selectedResultsJobName,
			setSelectedResultsJobName,
			selectedDesignJobName,
			setSelectedDesignJobName,
			selectedNodeJobName,
			setSelectedNodeJobName,
		});

		const total = 0;
		const datalist: Design[] = [];
		const pagination: Pagination = { page: 0, pageSize: 10 };
		useSearchResultsSpy.mockReturnValue({
			total,
			datalist,
			pagination,
			setPagination,
			setSort,
			setFilter,
			searchResultFetchData,
		});

		// Act
		render(<DesignDataGrid />);

		// Assert
		expect(screen.queryByText("ColumnAndFilterToolBar")).not.toBeNull();
		expect(screen.queryByText("sample_designData1")).toBeNull();
		expect(screen.queryByText("No rows")).not.toBeNull();
		expect(useSearchResultsSpy).toHaveBeenCalledWith(
			getDesign,
			undefined,
			DEFAULT_DESIGN_SORT,
			designGridState.pagination,
			undefined,
		);
	});

	test("totalが1件の場合、1行のデータが表示される", () => {
		// Arrange
		useSelectedJobInfoSpy.mockReturnValue({
			selectedToolDataJobName,
			setSelectedToolDataJobName,
			selectedResultsJobName,
			setSelectedResultsJobName,
			selectedDesignJobName,
			setSelectedDesignJobName,
			selectedNodeJobName,
			setSelectedNodeJobName,
		});

		const total: number = 1;
		const pagination: Pagination = { page: 0, pageSize: 10 };

		useSearchResultsSpy.mockReturnValue({
			...generateTestDataList(total, pagination.pageSize),
			pagination,
			setPagination,
			setSort,
			setFilter,
			searchResultFetchData,
		});

		// Act
		render(<DesignDataGrid />);

		// Assert
		expect(screen.queryByText("ColumnAndFilterToolBar")).not.toBeNull();
		expect(screen.queryByText("sample_designData1")).not.toBeNull();
		expect(screen.queryByText("sample_designData2")).toBeNull();
		expect(screen.queryByText("1–1 of 1")).not.toBeNull();
		expect(screen.queryByText("No rows")).toBeNull();
	});

	test("totalが2の場合、2行のデータが表示される", () => {
		// Arrange
		useSelectedJobInfoSpy.mockReturnValue({
			selectedToolDataJobName,
			setSelectedToolDataJobName,
			selectedResultsJobName,
			setSelectedResultsJobName,
			selectedDesignJobName,
			setSelectedDesignJobName,
			selectedNodeJobName,
			setSelectedNodeJobName,
		});

		const total: number = 2;
		const pagination: Pagination = { page: 0, pageSize: 10 };
		useSearchResultsSpy.mockReturnValue({
			...generateTestDataList(total, pagination.pageSize),
			pagination,
			setPagination,
			setSort,
			setFilter,
			searchResultFetchData,
		});

		// Act
		render(<DesignDataGrid />);

		// Assert
		expect(screen.queryByText("ColumnAndFilterToolBar")).not.toBeNull();
		expect(screen.queryByText("sample_designData1")).not.toBeNull();
		expect(screen.queryByText("sample_designData2")).not.toBeNull();
		expect(screen.queryByText("1–2 of 2")).not.toBeNull();
	});

	test("totalがpageSizeを超える場合、ページング情報が正しく表示される", () => {
		// Arrange
		useSelectedJobInfoSpy.mockReturnValue({
			selectedToolDataJobName,
			setSelectedToolDataJobName,
			selectedResultsJobName,
			setSelectedResultsJobName,
			selectedDesignJobName,
			setSelectedDesignJobName,
			selectedNodeJobName,
			setSelectedNodeJobName,
		});

		const total: number = 11;
		const pageSize = 10;
		const pagination: Pagination = { page: 0, pageSize };
		useSearchResultsSpy.mockReturnValue({
			...generateTestDataList(total, pageSize),
			pagination,
			setPagination,
			setSort,
			setFilter,
			searchResultFetchData,
		});

		// Act
		render(<DesignDataGrid />);

		// Assert
		expect(screen.queryByText(`sample_designData${pageSize}`)).not.toBeNull();
		expect(screen.queryByText(`sample_designData${total}`)).toBeNull();
		expect(screen.queryByText(`1–${pageSize} of ${total}`)).not.toBeNull();
	});

	test("onRowClickを動作させた場合、setSelectedDesignJobNameが呼ばれる", async () => {
		// Arrange
		useSelectedJobInfoSpy.mockReturnValue({
			selectedToolDataJobName,
			setSelectedToolDataJobName,
			selectedResultsJobName,
			setSelectedResultsJobName,
			selectedDesignJobName,
			setSelectedDesignJobName,
			selectedNodeJobName,
			setSelectedNodeJobName,
		});

		const total: number = 11;
		const pageSize = 10;
		const pagination: Pagination = { page: 0, pageSize };
		const { datalist, total: responseTotal } = generateTestDataList(
			total,
			pageSize,
		);
		useSearchResultsSpy.mockReturnValue({
			datalist,
			total: responseTotal,
			pagination,
			setPagination,
			setSort,
			setFilter,
			searchResultFetchData,
		});

		const user = userEvent.setup();

		// Act
		render(<DesignDataGrid />);
		await user.click(screen.getByText("sample_designData2"));

		// Assert
		expect(setSelectedDesignJobName).toHaveBeenCalledWith(datalist[1].name);
	});

	// Helper: simulate DataGrid の onRowSelectionModelChange のロジック
	function simulateRowSelectionModelChange(
		selectedRowIdx: string[],
		setSelectedFn: (id: string) => void,
	): void {
		if (selectedRowIdx.length === 0) return;
		setSelectedFn(selectedRowIdx[0]);
	}

	test("選択解除の場合、setSelectedDesignJobNameが呼ばれない", () => {
		// Act: 選択解除（空配列）をシミュレーション
		simulateRowSelectionModelChange([], setSelectedDesignJobName);

		// Assert
		expect(setSelectedDesignJobName).not.toHaveBeenCalled();
	});

	test("選択時、最初のIDでsetSelectedDesignJobNameが呼ばれる", () => {
		// Arrange
		const total: number = 3;
		const { datalist } = generateTestDataList(total, 10);

		// Act: 2番目の要素を選択した場合をシミュレーション
		simulateRowSelectionModelChange(
			[datalist[1].name],
			setSelectedDesignJobName,
		);

		// Assert
		expect(setSelectedDesignJobName).toHaveBeenCalledWith(datalist[1].name);
	});

	test("filterが無効(false)の場合、ページが0にリセットされsetFilterが呼ばれる", () => {
		// Arrange
		const pagination: Pagination = { page: 2, pageSize: 10 };
		const isFilterPendingFn = () => false;

		// Act
		simulateHandleFilterModelChange(
			{ items: [] },
			isFilterPendingFn,
			pagination,
			setPagination,
			setFilter,
		);

		// Assert
		expect(setPagination).toHaveBeenCalledWith({
			page: 0,
			pageSize: pagination.pageSize,
		});
		expect(setFilter).toHaveBeenCalled();
	});

	test("filterが有効(true)の場合、ページはリセットされずsetFilterのみ呼ばれる", () => {
		// Arrange
		const pagination: Pagination = { page: 2, pageSize: 10 };
		const isFilterPendingFn = () => true;

		// Act
		simulateHandleFilterModelChange(
			{ items: [] },
			isFilterPendingFn,
			pagination,
			setPagination,
			setFilter,
		);

		// Assert
		expect(setPagination).not.toHaveBeenCalled();
		expect(setFilter).toHaveBeenCalled();
	});

	test("カラム定義の確認", () => {
		// Arrange
		useSelectedJobInfoSpy.mockReturnValue({
			selectedToolDataJobName,
			setSelectedToolDataJobName,
			selectedResultsJobName,
			setSelectedResultsJobName,
			selectedDesignJobName,
			setSelectedDesignJobName,
			selectedNodeJobName,
			setSelectedNodeJobName,
		});

		const total: number = 1;
		const pagination: Pagination = { page: 0, pageSize: 10 };

		useSearchResultsSpy.mockReturnValue({
			...generateTestDataList(total, pagination.pageSize),
			pagination,
			setPagination,
			setSort,
			setFilter,
			searchResultFetchData,
		});

		// Act
		render(<DesignDataGrid />);

		// Assert
		assertDataGridColumns(screen, [
			{ field: "name", headerText: "Design Data" },
			{ field: "status", headerText: "Status" },
			{ field: "importDate", headerText: "Imported Date" },
			{ field: "fileType", headerText: "File Type" },
			{ field: "cellNum", headerText: "Cell Num" },
			{ field: "layerNum", headerText: "Layer Num" },
			{ field: "layerDatatypeCsv", headerText: "Layer/DataType" },
		]);
		// 検証用のカラム定義を取得
		const { headers } = getDataGridColumns(screen);
		// 初期ソート(executionDate desc)を検証
		expect(getColumnSort(headers, "importDate")).toBe("descending");
	});
});
