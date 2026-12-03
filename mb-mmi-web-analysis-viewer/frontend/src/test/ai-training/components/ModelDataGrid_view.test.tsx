import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as DeleteConfirmDialog from "~/components/elements/DeleteConfirmDialog";
import { getADCModels } from "~/features/adc/api/getADCModels";
import { ModelDataGrid } from "~/features/ai-training/components/ModelDataGrid";
import * as useModelGridState from "~/features/ai-training/hooks/useModelGridState";
import { MODEL_DEFAULT_SORT } from "~/features/ai-training/hooks/useModelGridState";
import type { ModelData } from "~/features/ai-training/types";
import * as useSearchResults from "~/features/job-manager-info/hooks/useSearchResults";
import {
	ModelStatus,
	toGridSortModel,
} from "~/features/job-manager-info/types";
import * as useDataGridColumnOrderModule from "~/lib/useDataGridColumnOrder";
import {
	assertDataGridColumns,
	getColumnSort,
	getDataGridColumns,
} from "~/utils/testDataGridColumns";

const useModelGridStateSpy = vi.spyOn(useModelGridState, "useModelGridState");
const modelGridState = {
	columnVisibilityModel: {},
	setColumnVisibilityModel: vi.fn(),
	pagination: { page: 0, pageSize: 25 },
	setPagination: vi.fn(),
	sort: toGridSortModel(MODEL_DEFAULT_SORT),
	setSort: vi.fn(),
	filterModel: { items: [] },
	setFilterModel: vi.fn(),
};
useModelGridStateSpy.mockReturnValue(modelGridState);

const deleteConfirmDialogSpy = vi.spyOn(
	DeleteConfirmDialog,
	"DeleteConfirmDialog",
);
const useSearchResultsSpy = vi.spyOn(useSearchResults, "useSearchResults");
const useDataGridColumnOrderSpy = vi.spyOn(
	useDataGridColumnOrderModule,
	"useDataGridColumnOrder",
);

interface MockDeleteDialogProps {
	name?: string;
	isOpen: boolean;
	onConfirmDelete: () => void;
	onCancel: () => void;
}
deleteConfirmDialogSpy.mockImplementation(
	({ name, isOpen, onConfirmDelete, onCancel }: MockDeleteDialogProps) => {
		return isOpen ? (
			<div data-testid="delete-dialog">
				<span>{name}</span>
				<button type="button" onClick={onConfirmDelete}>
					CONFIRM
				</button>
				<button type="button" onClick={onCancel}>
					CANCEL
				</button>
			</div>
		) : (
			<></>
		);
	},
);

const makeModel = (
	i: number,
	overrides: Partial<ModelData> = {},
): ModelData => ({
	type: "ADC",
	status: ModelStatus.SUCCESS,
	modelName: `model-${i}`,
	datasetName: `model-${i}_dataset`,
	createdDate: Math.floor(Date.now() / 1000),
	lastModifiedDate: Math.floor(Date.now() / 1000),
	...overrides,
});

const mockSetFilter = vi.fn();
const mockDoDelete = vi.fn();
const buildSearchResultsReturn = (rows: ModelData[]) => ({
	total: rows.length,
	datalist: rows,
	pagination: { page: 0, pageSize: 25 },
	setPagination: vi.fn(),
	setSort: vi.fn(),
	setFilter: mockSetFilter,
	searchResultFetchData: vi.fn(),
});

vi.mock("~/features/training-mode/hooks/useTrainingQueue", () => ({
	useTrainingQueue: vi.fn(() => ({
		doDeleteADCModel: mockDoDelete,
		isDeleted: null,
		resetDeleted: vi.fn(),
	})),
}));

describe("ModelDataGrid", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("useDataGridColumnOrder が正しいパラメータで呼ばれること", () => {
		// Arrange: モックの準備
		useSearchResultsSpy.mockReturnValue(buildSearchResultsReturn([]));

		// Act: コンポーネントをレンダリング
		render(<ModelDataGrid />);

		// Assert: useDataGridColumnOrder が正しく呼ばれていることを確認
		expect(useDataGridColumnOrderSpy).toHaveBeenCalledWith(
			expect.any(Array),
			"modelDataGrid",
		);
	});

	test("カラム定義検証", () => {
		useSearchResultsSpy.mockReturnValue(buildSearchResultsReturn([]));

		render(<ModelDataGrid />);

		// フィールド名と見出しが期待通りか検証
		assertDataGridColumns(screen, [
			// Statusはアイコンのみなのでヘッダは空文字
			{ field: "status", headerText: "" },
			{ field: "createdDate", headerText: "Created Date" },
			{ field: "type", headerText: "Model Type" },
			{ field: "modelName", headerText: "Model Name" },
			{ field: "datasetName", headerText: "Dataset Name" },
			{ field: "lastModifiedDate", headerText: "Last Modified Date" },
		]);

		// 検証用のカラム定義を取得
		const { headers } = getDataGridColumns(screen);
		// 初期ソート（createdDate desc）を検証
		expect(getColumnSort(headers, "createdDate")).toBe("descending");
	});

	test("SearchResultsの呼び出し確認", () => {
		useSearchResultsSpy.mockReturnValue(buildSearchResultsReturn([]));

		render(<ModelDataGrid />);

		expect(useSearchResultsSpy).toBeCalledWith(
			getADCModels,
			60000,
			MODEL_DEFAULT_SORT,
			modelGridState.pagination,
			undefined,
		);
	});

	test("初期描画(データ0件)", () => {
		useSearchResultsSpy.mockReturnValue(buildSearchResultsReturn([]));
		render(<ModelDataGrid />);
		expect(screen.queryByText("model-1")).toBeNull();
	});

	test("初期描画(データ3件)", () => {
		useSearchResultsSpy.mockReturnValue(
			buildSearchResultsReturn([makeModel(1), makeModel(2), makeModel(3)]),
		);
		render(<ModelDataGrid />);
		expect(screen.getByText("model-1")).toBeTruthy();
		expect(screen.getByText("model-2")).toBeTruthy();
		expect(screen.getByText("model-3")).toBeTruthy();
	});

	test("行右クリックでコンテキストメニュー→Delete クリックでダイアログ表示", async () => {
		useSearchResultsSpy.mockReturnValue(
			buildSearchResultsReturn([makeModel(1)]),
		);
		render(<ModelDataGrid />);
		const dataRow = screen
			.getByText("model-1")
			.closest("[data-rowindex]") as HTMLElement;
		fireEvent.contextMenu(dataRow);
		const deleteItem = await screen.findByText("Delete");
		fireEvent.click(deleteItem);
		// モック化したダイアログ
		expect(await screen.findByTestId("delete-dialog")).toBeTruthy();
	});

	test("削除確認ダイアログで確定操作 → doDeleteADCModel 呼び出し", async () => {
		useSearchResultsSpy.mockReturnValue(
			buildSearchResultsReturn([makeModel(1)]),
		);
		render(<ModelDataGrid />);
		const dataRow = screen
			.getByText("model-1")
			.closest("[data-rowindex]") as HTMLElement;
		fireEvent.contextMenu(dataRow);
		const deleteItem = await screen.findByText("Delete");
		fireEvent.click(deleteItem);
		await screen.findByTestId("delete-dialog");
		const confirmButton = screen.getByText("CONFIRM");
		fireEvent.click(confirmButton);
		await waitFor(() => {
			expect(mockDoDelete).toHaveBeenCalledWith("model-1");
		});
	});

	test("削除確認ダイアログで CANCEL → doDeleteADCModel 呼ばれない", async () => {
		useSearchResultsSpy.mockReturnValue(
			buildSearchResultsReturn([makeModel(1)]),
		);
		render(<ModelDataGrid />);
		const dataRow = screen
			.getByText("model-1")
			.closest("[data-rowindex]") as HTMLElement;
		fireEvent.contextMenu(dataRow);
		const deleteItem = await screen.findByText("Delete");
		fireEvent.click(deleteItem);
		await screen.findByTestId("delete-dialog");
		fireEvent.click(screen.getByText("CANCEL"));
		await waitFor(() => {
			expect(mockDoDelete).not.toHaveBeenCalled();
		});
	});
});
