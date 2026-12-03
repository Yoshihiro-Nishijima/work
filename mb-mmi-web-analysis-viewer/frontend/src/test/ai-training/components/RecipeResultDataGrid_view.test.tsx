import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as useDataGridColumnOrderModule from "~/lib/useDataGridColumnOrder";
import {
	assertDataGridColumns,
	getColumnSort,
	getDataGridColumns,
} from "~/utils/testDataGridColumns";
import { RecipeResultDataGrid } from "../../../features/ai-training/components/RecipeResultDataGrid";
import * as useRecipeResultsGridState from "../../../features/ai-training/hooks/useRecipeResultsGridState";
import * as useSourceList from "../../../features/ai-training/hooks/useSourceList";
import type { UseSourceList } from "../../../features/ai-training/hooks/useSourceList";
import * as useSearchResults from "../../../features/job-manager-info/hooks/useSearchResults";
import { DEFAULT_SORT } from "../../../features/job-manager-info/hooks/useSearchResults";
import {
	type Result,
	ResultStatus,
	toGridSortModel,
} from "../../../features/job-manager-info/types";

const useRecipeResultsGridStateSpy = vi.spyOn(
	useRecipeResultsGridState,
	"useRecipeResultsGridState",
);
const recipeResultsGridState = {
	columnVisibilityModel: {},
	setColumnVisibilityModel: vi.fn(),
	pagination: { page: 0, pageSize: 25 },
	setPagination: vi.fn(),
	sort: toGridSortModel(DEFAULT_SORT),
	setSort: vi.fn(),
	filterModel: { items: [] },
	setFilterModel: vi.fn(),
};
useRecipeResultsGridStateSpy.mockReturnValue(recipeResultsGridState);

// spy
const useSearchResultsSpy = vi.spyOn(useSearchResults, "useSearchResults");
const useSourceListSpy = vi.spyOn(useSourceList, "useSourceList");
const useDataGridColumnOrderSpy = vi.spyOn(
	useDataGridColumnOrderModule,
	"useDataGridColumnOrder",
);

// 最小限の Result 生成
const makeResult = (overrides: Partial<Result>, slotNo: number): Result => ({
	name: `result-${slotNo}`,
	toolData: "td",
	status: 0,
	processTime: 0,
	executionDate: Date.now(),
	reExecuted: 0,
	class: "cls",
	idw: "idw",
	idp: "idp",
	recipe: `Recipe-${slotNo}`,
	port: "P1",
	slotNo,
	lotID: "LOT",
	processID: "PRC",
	jobType: "JobTypeA",
	operator: "op",
	comment: "cmt",
	imageNum: 1,
	error: "",
	diskSize: 0,
	isLocked: 0,
	...overrides,
});

const baseSearchResultsMock = (
	results: Result[] = [makeResult({}, 1), makeResult({}, 2), makeResult({}, 3)],
) => ({
	total: results.length,
	datalist: results,
	pagination: { pageSize: 50, page: 0 },
	setPagination: vi.fn(),
	setSort: vi.fn(),
	setFilter: vi.fn(),
	searchResultFetchData: vi.fn(),
});

const baseSourceListMock: UseSourceList = {
	removeSource: vi.fn(),
	removeAll: vi.fn(),
	moveUp: vi.fn(),
	moveDown: vi.fn(),
	addResultSource: vi.fn(),
	addDatasetSource: vi.fn(),
	selectedSource: undefined,
	setSelectedSource: vi.fn(),
	lastAddSeq: 0,
	lastAddStatus: undefined as undefined | "success" | "warning" | "error",
	message: undefined as string | undefined,
	replaceSources: vi.fn(),
	addable: true,
};

describe("RecipeResultDataGrid", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("useDataGridColumnOrder が正しいパラメータで呼ばれること", () => {
		// Arrange: モックの準備
		useSearchResultsSpy.mockReturnValue(baseSearchResultsMock());
		useSourceListSpy.mockReturnValue(baseSourceListMock);

		// Act: コンポーネントをレンダリング
		render(<RecipeResultDataGrid />);

		// Assert: useDataGridColumnOrder が正しく呼ばれていることを確認
		expect(useDataGridColumnOrderSpy).toHaveBeenCalledWith(
			expect.any(Array),
			"recipeResultDataGrid",
		);
	});

	test("初期描画(データ3件)", () => {
		useSearchResultsSpy.mockReturnValue(baseSearchResultsMock());
		useSourceListSpy.mockReturnValue(baseSourceListMock);
		render(<RecipeResultDataGrid />);

		// データ行が3件描画されていること (Recipe-1, Recipe-2, Recipe-3)
		expect(screen.getByText("Recipe-1")).toBeTruthy();
		expect(screen.getByText("Recipe-2")).toBeTruthy();
		expect(screen.getByText("Recipe-3")).toBeTruthy();
	});

	test("初期描画(データ0件)", () => {
		useSearchResultsSpy.mockReturnValue(baseSearchResultsMock([]));
		useSourceListSpy.mockReturnValue(baseSourceListMock);
		render(<RecipeResultDataGrid />);

		// データが0件であること (Recipe-1 等が存在しない)
		expect(screen.queryByText("Recipe-1")).toBeNull();
		expect(screen.queryByText("Recipe-2")).toBeNull();
		expect(screen.queryByText("Recipe-3")).toBeNull();
	});

	test("初期描画 status=SUCCESS フィルタが適用される", async () => {
		// Arrange
		useSearchResultsSpy.mockReturnValue(
			baseSearchResultsMock([
				makeResult({ status: ResultStatus.SUCCESS }, 1),
				makeResult({ status: ResultStatus.SUCCESS }, 2),
			]),
		);
		useSourceListSpy.mockReturnValue(baseSourceListMock);

		// Act
		render(<RecipeResultDataGrid />);

		// Assert
		// useSearchResultsに渡された引数を確認
		await waitFor(() => {
			expect(useSearchResultsSpy).toHaveBeenCalled();
		});

		// useSearchResultsの5番目の引数（defaultFilter）を取得
		const callArgs = useSearchResultsSpy.mock.calls[0];
		const defaultFilter = callArgs?.[4] as
			| { items?: Array<{ field?: string; value?: unknown }> }
			| undefined;

		// defaultFilterが定義されており、itemsが配列であること
		expect(defaultFilter).toBeDefined();
		expect(Array.isArray(defaultFilter?.items)).toBe(true);

		// status=SUCCESS のフィルタが含まれていること
		const hasStatus = (defaultFilter?.items || []).some(
			(it) =>
				it?.field === "status" && Number(it.value) === ResultStatus.SUCCESS,
		);
		expect(hasStatus).toBe(true);
	});

	test("行右クリックでメニュー表示/閉じる", async () => {
		useSearchResultsSpy.mockReturnValue(baseSearchResultsMock());
		useSourceListSpy.mockReturnValue(baseSourceListMock);
		render(<RecipeResultDataGrid />);

		const row = screen
			.getByText("Recipe-1")
			.closest("[data-rowindex]") as HTMLElement;
		fireEvent.contextMenu(row);
		expect(screen.getByText("Add to Source List")).toBeTruthy();
		expect(screen.getByText("Integrated Viewer")).toBeTruthy();
		// 閉じる: メニュー領域で contextmenu 再発火
		const menuPaper = screen.getByRole("menu");
		fireEvent.contextMenu(menuPaper);
		// トランジションや portal の再描画を待ってメニューが閉じられることを確認
		await waitFor(() => {
			expect(screen.queryByText("Add to Source List")).toBeNull();
			expect(screen.queryByText("Integrated Viewer")).toBeNull();
		});
	});

	test("addable が true の場合、Add to Source Listメニューは活性", () => {
		const searchMock = baseSearchResultsMock();
		const sourceMock = { ...baseSourceListMock, addable: true };
		useSearchResultsSpy.mockReturnValue(searchMock);
		useSourceListSpy.mockReturnValue(sourceMock);
		render(<RecipeResultDataGrid />);

		const row = screen
			.getByText("Recipe-1")
			.closest("[data-rowindex]") as HTMLElement;
		fireEvent.contextMenu(row);

		// Add to Source Listメニューは活性
		const addMenuItem = screen
			.getByText("Add to Source List")
			.closest("li") as HTMLElement;
		expect(addMenuItem.getAttribute("aria-disabled")).toBeNull();

		// Integrated Viewerメニューは活性のまま
		const viewerMenuItem = screen
			.getByText("Integrated Viewer")
			.closest("li") as HTMLElement;
		expect(viewerMenuItem.getAttribute("aria-disabled")).toBeNull();
	});

	test("addable が false の場合、Add to Source Listメニューは非活性", () => {
		const searchMock = baseSearchResultsMock();
		const sourceMock = { ...baseSourceListMock, addable: false };
		useSearchResultsSpy.mockReturnValue(searchMock);
		useSourceListSpy.mockReturnValue(sourceMock);
		render(<RecipeResultDataGrid />);

		const row = screen
			.getByText("Recipe-1")
			.closest("[data-rowindex]") as HTMLElement;
		fireEvent.contextMenu(row);

		// Add to Source Listメニューは非活性
		const addMenuItem = screen
			.getByText("Add to Source List")
			.closest("li") as HTMLElement;
		expect(addMenuItem.getAttribute("aria-disabled")).toBe("true");

		// Integrated Viewerメニューは活性のまま
		const viewerMenuItem = screen
			.getByText("Integrated Viewer")
			.closest("li") as HTMLElement;
		expect(viewerMenuItem.getAttribute("aria-disabled")).toBeNull();
	});

	test("Add to Source List メニューで addResultSource 呼ばれる", () => {
		const searchMock = baseSearchResultsMock();
		const sourceMock = baseSourceListMock;
		useSearchResultsSpy.mockReturnValue(searchMock);
		useSourceListSpy.mockReturnValue(sourceMock);
		render(<RecipeResultDataGrid />);

		const row = screen
			.getByText("Recipe-2")
			.closest("[data-rowindex]") as HTMLElement;
		fireEvent.contextMenu(row);
		fireEvent.click(screen.getByText("Add to Source List"));
		expect(sourceMock.addResultSource).toBeCalledTimes(1);
	});

	test("Integrated Viewer メニューで window.open 呼ばれる", () => {
		const openSpy = vi.spyOn(window, "open").mockReturnValue(null);
		const searchMock = baseSearchResultsMock();
		useSearchResultsSpy.mockReturnValue(searchMock);
		useSourceListSpy.mockReturnValue(baseSourceListMock);
		render(<RecipeResultDataGrid />);

		const row = screen
			.getByText("Recipe-3")
			.closest("[data-rowindex]") as HTMLElement;
		fireEvent.contextMenu(row);
		fireEvent.click(screen.getByText("Integrated Viewer"));
		expect(openSpy).toBeCalledTimes(1);
	});

	test("lastAddSeq 変化で Toast 表示", () => {
		const searchMock = baseSearchResultsMock();
		const sourceMock = baseSourceListMock;
		sourceMock.lastAddSeq = 1;
		sourceMock.lastAddStatus = "success";
		sourceMock.message = "done";
		useSearchResultsSpy.mockReturnValue(searchMock);
		useSourceListSpy.mockReturnValue(sourceMock);
		render(<RecipeResultDataGrid />);
		// Toast 内メッセージ確認
		expect(screen.getByText("done")).toBeTruthy();
	});

	test("カラム定義の確認", () => {
		// Arrange
		useSearchResultsSpy.mockReturnValue(baseSearchResultsMock());
		useSourceListSpy.mockReturnValue(baseSourceListMock);

		// Act
		render(<RecipeResultDataGrid />);

		// Assert
		assertDataGridColumns(screen, [
			{ field: "executionDate", headerText: "Execution Date" },
			{ field: "recipe", headerText: "Recipe" },
			{ field: "jobType", headerText: "Job Type" },
			{ field: "hasDesign", headerText: "Has Design" },
			{ field: "processTime", headerText: "Process Time" },
			{ field: "reExecuted", headerText: "Re-executed" },
			{ field: "imageNum", headerText: "Images" },
			{ field: "diskSize", headerText: "DiskSize" },
			{ field: "class", headerText: "Class" },
			{ field: "comment", headerText: "Comment" },
			{ field: "idw", headerText: "IDW" },
			{ field: "idp", headerText: "IDP" },
			{ field: "port", headerText: "Port" },
			{ field: "slotNo", headerText: "Slot" },
			{ field: "lotID", headerText: "Lot ID" },
			{ field: "processID", headerText: "Process ID" },
			{ field: "operator", headerText: "Operator" },
			{ field: "name", headerText: "Name" },
			{ field: "error", headerText: "Error" },
		]);
		// 検証用のカラム定義を取得
		const { headers } = getDataGridColumns(screen);
		// 初期ソート(executionDate desc)を検証
		expect(getColumnSort(headers, "executionDate")).toBe("descending");
	});
});
