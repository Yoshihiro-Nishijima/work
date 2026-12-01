import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { useClippingItem } from "~/features/adc-annotation/hooks/useClippingItem";
import * as useDatasetDefect from "~/features/adc-annotation/hooks/useDatasetDefect";
import * as useEditCategories from "~/features/adc-annotation/hooks/useEditCategories";
import type { UseEditCategories } from "~/features/adc-annotation/hooks/useEditCategories";
import * as useSelectedDefect from "~/features/adc-annotation/hooks/useSelectedDefect";
import {
	type CategoryType,
	type DatasetDefect,
	UNSET_CATEGORY,
} from "~/features/adc-annotation/types";
import * as useFixedSizeGridProp from "~/features/defect-list/hooks/useFixedSizeGridProp";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const CATEGORY_1 = 1 as unknown as CategoryType;

const useEditCategoriesSpy = vi.spyOn(useEditCategories, "useEditCategories");
const useDatasetDefectSpy = vi.spyOn(useDatasetDefect, "useDatasetDefect");
const useFixedSizeGridPropSpy = vi.spyOn(
	useFixedSizeGridProp,
	"useFixedSizeGridProp",
);
const useSelectedDefectSpy = vi.spyOn(useSelectedDefect, "useSelectedDefect");

const mockUseEditCategories: UseEditCategories = {
	editingCategoriesMap: new Map<number, CategoryType>([
		[1, UNSET_CATEGORY],
		[2, CATEGORY_1],
	]),
	editingCategoriesList: [
		{ id: 1, category: UNSET_CATEGORY },
		{ id: 2, category: CATEGORY_1 },
	],
	hasEditingCategories: true,
	updateSelectedCategories: vi.fn(),
	removeSelectedCategories: vi.fn(),
	clearEditingCategories: vi.fn(),
};
useEditCategoriesSpy.mockReturnValue(mockUseEditCategories);

const defectList: DatasetDefect[] = [
	{
		datasetId: 1,
		toolExecutionDate: 1668580100,
		resultExecutionDate: 1668590100,
		toolName: "tool-1",
		resultName: "result-1",
		defectId: 1,
		abnormality: 8.482,
		gray: 211,
		grayDiff: 67,
		layers: [1, 2, 3],
		width: 42,
		height: 168,
		caughtBy: 1,
		topLeftX: 2470,
		topLeftY: 4156,
		bottomRightX: 2490,
		bottomRightY: 4239,
		src: "/api/capture-rate-calculator/clipping-defects-row/0.png",
		chipX: 4,
		chipY: 0,
		coordX: 3224245.68,
		coordY: 7635724.1,
		mFOVno: 1,
		sFOVno: 1,
		defectNo: 1,
		area: 1,
		defectClass: 1,
		className: "Class A",
		recipeName: "Recipe A",
		category: UNSET_CATEGORY,
		predicted: 1,
	},
	{
		datasetId: 2,
		toolExecutionDate: 1668580100,
		resultExecutionDate: 1668590100,
		toolName: "tool-2",
		resultName: "result-2",
		defectId: 2,
		abnormality: 7.581,
		gray: 129,
		grayDiff: -84,
		layers: [2, 4, 6],
		width: 18,
		height: 152,
		caughtBy: 2,
		topLeftX: 2458,
		topLeftY: 4157,
		bottomRightX: 2466,
		bottomRightY: 4232,
		src: "/api/capture-rate-calculator/clipping-defects-row/1.png",
		chipX: 4,
		chipY: 0,
		coordX: 3224245.68,
		coordY: 7635724.1,
		mFOVno: 1,
		sFOVno: 1,
		defectNo: 2,
		area: 1,
		defectClass: 1,
		className: "Class A",
		recipeName: "Recipe A",
		category: 1,
		predicted: 2,
	},
	{
		datasetId: 3,
		toolExecutionDate: 1668580100,
		resultExecutionDate: 1668590100,
		toolName: "tool-3",
		resultName: "result-3",
		defectId: 3,
		abnormality: 5.757,
		gray: 143,
		grayDiff: -64,
		layers: [],
		width: 4,
		height: 6,
		caughtBy: 3,
		topLeftX: 6062,
		topLeftY: 2178,
		bottomRightX: 6063,
		bottomRightY: 2180,
		src: "/api/capture-rate-calculator/clipping-defects-row/2.png",
		chipX: 4,
		chipY: 0,
		coordX: 3224245.68,
		coordY: 7635724.1,
		mFOVno: 1,
		sFOVno: 1,
		defectNo: 3,
		area: 1,
		defectClass: 1,
		className: "Class A",
		recipeName: "Recipe A",
		category: 1,
		predicted: 3,
	},
	{
		datasetId: 4,
		toolExecutionDate: 1668580100,
		resultExecutionDate: 1668590100,
		toolName: "tool-4",
		resultName: "result-4",
		defectId: 4,
		abnormality: 6.205,
		gray: 144,
		grayDiff: -69,
		layers: [],
		width: 4,
		height: 4,
		caughtBy: 4,
		topLeftX: 2461,
		topLeftY: 4234,
		bottomRightX: 2462,
		bottomRightY: 4235,
		src: "/api/capture-rate-calculator/clipping-defects-row/3.png",
		chipX: 4,
		chipY: 0,
		coordX: 3224245.68,
		coordY: 7635724.1,
		mFOVno: 1,
		sFOVno: 1,
		defectNo: 4,
		area: 1,
		defectClass: 1,
		className: "Class A",
		recipeName: "Recipe A",
		category: UNSET_CATEGORY,
		predicted: 4,
	},
	{
		datasetId: 5,
		toolExecutionDate: 1668580100,
		resultExecutionDate: 1668590100,
		toolName: "tool-5",
		resultName: "result-5",
		defectId: 5,
		abnormality: 6.194,
		gray: 196,
		grayDiff: 61,
		layers: [],
		width: 4,
		height: 4,
		caughtBy: 5,
		topLeftX: 6072,
		topLeftY: 2157,
		bottomRightX: 6073,
		bottomRightY: 2158,
		src: "/api/capture-rate-calculator/clipping-defects-row/4.png",
		chipX: 4,
		chipY: 0,
		coordX: 3224245.68,
		coordY: 7635724.1,
		mFOVno: 2,
		sFOVno: 9,
		defectNo: 5,
		area: 1,
		defectClass: 1,
		className: "Class A",
		recipeName: "Recipe A",
		category: UNSET_CATEGORY,
		predicted: 5,
	},
];
useDatasetDefectSpy.mockReturnValue({
	defectList,
	total: 0,
	pagination: { pageSize: 1, page: 1 },
	setDatasetDefect: vi.fn(),
	setPagination: vi.fn(),
	sort: [],
	filter: undefined,
	setSort: vi.fn(),
	setFilter: vi.fn(),
});

const mockUseFixedSizeGridProp = {
	columnCount: 3,
	rowCount: 0,
	gridWidth: 0,
	gridHeight: 0,
	dynamicColumnWidth: 170,
	dynamicRowHeight: 200,
	setColumnCount: vi.fn(),
	setRowCount: vi.fn(),
	setGridSize: vi.fn(),
	setDynamicColumnWidth: vi.fn(),
	setDynamicRowHeight: vi.fn(),
};
useFixedSizeGridPropSpy.mockReturnValue(mockUseFixedSizeGridProp);

describe("useClippingItem", () => {
	let mockSelectedDefects: number[];
	let lastSelectedDefect: number | undefined;

	const clearSelection = vi.fn().mockImplementation(() => {
		mockSelectedDefects = [];
		lastSelectedDefect = undefined;
	});

	beforeEach(() => {
		mockSelectedDefects = [];
		lastSelectedDefect = undefined;
		vi.clearAllMocks();

		useSelectedDefectSpy.mockImplementation(() => ({
			selectedDefects: mockSelectedDefects,
			lastSelectedDefect,
			addSelection: vi.fn(),
			removeSelection: vi.fn(),
			clearSelection,
			selectOnly: vi.fn(),
			isSelected: vi.fn(),
		}));
	});

	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("初期構築: clippingItem の行列構造", () => {
		// Arrange
		const { result } = renderHook(() => useClippingItem(), { wrapper });
		const { clippingItem } = result.current;

		// Act
		const rowCount = clippingItem.length;
		const firstRowCount = clippingItem[0]?.length ?? 0;
		const secondRowCount = clippingItem[1]?.length ?? 0;

		// Assert
		// defectList は 5 件, 3 列区切りで 2 行 (3 + 2)
		expect(rowCount).toBe(2);
		expect(firstRowCount).toBe(3);
		expect(secondRowCount).toBe(2);
		expect(useDatasetDefectSpy).toHaveBeenCalled();
	});

	test("枠線", async () => {
		// Arrange
		mockSelectedDefects = [2, 4];
		lastSelectedDefect = 4;
		const { result, rerender } = renderHook(() => useClippingItem(), {
			wrapper,
		});

		// Act
		rerender();
		await waitFor(() => {
			expect(result.current.clippingItem.length).toBeGreaterThan(0);
		});
		const flat = result.current.clippingItem.flat();
		const item2 = flat.find((x) => x.id === 2);
		const item4 = flat.find((x) => x.id === 4);
		const item1 = flat.find((x) => x.id === 1);

		// Assert
		expect(item2).toBeDefined();
		expect(item4).toBeDefined();
		expect(item1).toBeDefined();
		// 静的解析対応のundefinedチェック
		if (!item2 || !item4 || !item1) throw new Error("items not found");
		// 選択中で lastSelectedDefect の item4 は solid
		expect(item4.outline).toBe("4px solid black");
		// 選択中の item2 は dashed
		expect(item2.outline).toBe("2px dashed gray");
		// 非選択の item1 は none
		expect(item1.outline).toBe("none");
	});

	test("背景色", () => {
		// Arrange
		const { result } = renderHook(() => useClippingItem(), { wrapper });

		// Act
		const item1 = result.current.clippingItem.flat().find((x) => x.id === 1);
		const item2 = result.current.clippingItem.flat().find((x) => x.id === 2);
		const item3 = result.current.clippingItem.flat().find((x) => x.id === 3);

		// Assert
		expect(item1).toBeDefined();
		expect(item2).toBeDefined();
		expect(item3).toBeDefined();
		// 静的解析対応のundefinedチェック
		if (!item1 || !item2 || !item3) throw new Error("items not found");
		// Id:1 は 編集中カテゴリが undefined のため透明
		expect(item1.imgbackgroundcolor).toBe("transparent");
		// Id:2 は 編集中カテゴリが CATEGORY_1 に設定されているので色が反映される
		expect(item2.imgbackgroundcolor).toBe("#1f77b4");
		// Id:3 は 編集中カテゴリが存在せず, 保存済みカテゴリが CATEGORY_1 なので色が反映される
		expect(item3.imgbackgroundcolor).toBe("#1f77b4");
	});

	test("computeLinearIndex", () => {
		// Arrange
		const { result } = renderHook(() => useClippingItem(), { wrapper });
		const { clippingItem, computeLinearIndex } = result.current;

		// Act
		const row0Col2 = computeLinearIndex(clippingItem, 0, 2);
		const row1Col1 = computeLinearIndex(clippingItem, 1, 1);
		const rowNeg = computeLinearIndex(clippingItem, -1, 0);
		const colNeg = computeLinearIndex(clippingItem, 0, -1);
		const rowOverflow = computeLinearIndex(clippingItem, 2, 0);
		const colOverflowRow0 = computeLinearIndex(clippingItem, 0, 3);
		const colOverflowRow1 = computeLinearIndex(clippingItem, 1, 2);

		// Assert
		// 正常値: row0 col2 -> 2, row1 col1 -> 4
		expect(row0Col2).toBe(2);
		expect(row1Col1).toBe(4);
		// 範囲外は -1 を返す
		expect(rowNeg).toBe(-1);
		expect(colNeg).toBe(-1);
		expect(rowOverflow).toBe(-1);
		expect(colOverflowRow0).toBe(-1);
		expect(colOverflowRow1).toBe(-1);
	});

	test("getIdByLinearIndex", () => {
		// Arrange
		const { result } = renderHook(() => useClippingItem(), { wrapper });
		const { getIdByLinearIndex } = result.current;

		// Act
		const id0 = getIdByLinearIndex(0);
		const id1 = getIdByLinearIndex(1);
		const id2 = getIdByLinearIndex(2);
		const id3 = getIdByLinearIndex(3);
		const id4 = getIdByLinearIndex(4);
		const idNeg = getIdByLinearIndex(-1);
		const idOverflow = getIdByLinearIndex(5);
		const idLargeOverflow = getIdByLinearIndex(999);

		// Assert
		// 正常値
		expect(id0).toBe(1);
		expect(id1).toBe(2);
		expect(id2).toBe(3);
		expect(id3).toBe(4);
		expect(id4).toBe(5);
		// 範囲外は -1 を返す
		expect(idNeg).toBe(-1);
		expect(idOverflow).toBe(-1);
		expect(idLargeOverflow).toBe(-1);
	});

	test("getRowColFromLinearIndex", () => {
		// Arrange
		const { result } = renderHook(() => useClippingItem(), { wrapper });

		// Act
		const p0 = result.current.getRowColFromLinearIndex(0);
		const p2 = result.current.getRowColFromLinearIndex(2);
		const p3 = result.current.getRowColFromLinearIndex(3);
		const p4 = result.current.getRowColFromLinearIndex(4);
		const pNeg = result.current.getRowColFromLinearIndex(-1);
		const pOverflow = result.current.getRowColFromLinearIndex(5);

		// Assert
		// 正常値
		expect(p0).toEqual({ row: 0, col: 0 });
		expect(p2).toEqual({ row: 0, col: 2 });
		expect(p3).toEqual({ row: 1, col: 0 });
		expect(p4).toEqual({ row: 1, col: 1 });
		// 範囲外は null を返す
		expect(pNeg).toBeNull();
		expect(pOverflow).toBeNull();
	});

	test("getLinearIndexById", () => {
		// Arrange
		const { result } = renderHook(() => useClippingItem(), { wrapper });

		// Act
		const idx1 = result.current.getLinearIndexById(1);
		const idx2 = result.current.getLinearIndexById(2);
		const idx3 = result.current.getLinearIndexById(3);
		const idx4 = result.current.getLinearIndexById(4);
		const idx5 = result.current.getLinearIndexById(5);
		const idxMissing = result.current.getLinearIndexById(999);

		// Assert
		// 正常値
		expect(idx1).toBe(0);
		expect(idx2).toBe(1);
		expect(idx3).toBe(2);
		expect(idx4).toBe(3);
		expect(idx5).toBe(4);
		// 存在しないIDは -1 を返す
		expect(idxMissing).toBe(-1);
	});

	test("getLastLinearIndex", () => {
		// Arrange
		const { result: resultWithData } = renderHook(() => useClippingItem(), {
			wrapper,
		});

		// Act
		const lastIndexWithData = resultWithData.current.getLastLinearIndex();

		// Assert
		// 通常データでは最終インデックスを返す
		expect(lastIndexWithData).toBe(4);

		// Arrange
		useDatasetDefectSpy.mockReturnValue({
			defectList: [],
			total: 0,
			pagination: { pageSize: 1, page: 1 },
			setDatasetDefect: vi.fn(),
			setPagination: vi.fn(),
			sort: [],
			filter: undefined,
			setSort: vi.fn(),
			setFilter: vi.fn(),
		});
		const { result: resultEmpty } = renderHook(() => useClippingItem(), {
			wrapper,
		});

		// Act
		const lastIndexEmpty = resultEmpty.current.getLastLinearIndex();

		// Assert
		// 空データで -1 を返す
		expect(lastIndexEmpty).toBe(-1);
	});

	test("datasetId を基準に選択と背景色を判定する", async () => {
		// Arrange
		const customDefectList: DatasetDefect[] = [
			{
				...defectList[0],
				datasetId: 10,
				defectId: 1,
				category: UNSET_CATEGORY,
			},
		];
		useDatasetDefectSpy.mockReturnValue({
			defectList: customDefectList,
			total: customDefectList.length,
			pagination: { pageSize: 1, page: 1 },
			setDatasetDefect: vi.fn(),
			setPagination: vi.fn(),
			sort: [],
			filter: undefined,
			setSort: vi.fn(),
			setFilter: vi.fn(),
		});
		useEditCategoriesSpy.mockReturnValue({
			...mockUseEditCategories,
			editingCategoriesMap: new Map<number, CategoryType>([[10, CATEGORY_1]]),
			editingCategoriesList: [{ id: 10, category: CATEGORY_1 }],
		});
		mockSelectedDefects = [10];
		lastSelectedDefect = 10;

		// Act
		const { result } = renderHook(() => useClippingItem(), { wrapper });
		await waitFor(() => {
			expect(result.current.clippingItem.length).toBe(1);
		});
		const item = result.current.clippingItem.flat()[0];

		// Assert
		expect(item).toBeDefined();
		// 静的解析対応のundefinedチェック
		if (!item) throw new Error("items not found");
		expect(item.outline).toContain("solid");
		expect(item.imgbackgroundcolor).toBe("#1f77b4");
	});
});
