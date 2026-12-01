import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { ADCImageList } from "~/features/adc-annotation/components/ADCImageList";
import * as useClippingItemModule from "~/features/adc-annotation/hooks/useClippingItem";
import * as useDatasetDefect from "~/features/adc-annotation/hooks/useDatasetDefect";
import * as useEditCategoriesModule from "~/features/adc-annotation/hooks/useEditCategories";
import * as useSelectedDefectModule from "~/features/adc-annotation/hooks/useSelectedDefect";
import {
	KEY_CATEGORY_MAP,
	UNSET_CATEGORY,
} from "~/features/adc-annotation/types";
import * as useFixedSizeGridPropModule from "~/features/defect-list/hooks/useFixedSizeGridProp";
import * as colorUtilsModule from "~/utils/colorUtils";

const useClippingItemSpy = vi.spyOn(useClippingItemModule, "useClippingItem");
const useDatasetDefectSpy = vi.spyOn(useDatasetDefect, "useDatasetDefect");
const useSelectedDefectSpy = vi.spyOn(
	useSelectedDefectModule,
	"useSelectedDefect",
);
const useEditCategoriesSpy = vi.spyOn(
	useEditCategoriesModule,
	"useEditCategories",
);
const useFixedSizeGridPropSpy = vi.spyOn(
	useFixedSizeGridPropModule,
	"useFixedSizeGridProp",
);
const getAdaptiveTextColorSpy = vi.spyOn(
	colorUtilsModule,
	"getAdaptiveTextColor",
);

// 共通モックデータ
// グリッドレイアウト: 1行目に1,2,3、2行目に4,5が配置
const baseClipping = [
	[
		{
			id: 1,
			img: "img1",
			outline: "none",
			imgbackgroundcolor: "white",
			linearIndex: 0,
		},
		{
			id: 2,
			img: "img2",
			outline: "none",
			imgbackgroundcolor: "white",
			linearIndex: 1,
		},
		{
			id: 3,
			img: "img3",
			outline: "none",
			imgbackgroundcolor: "white",
			linearIndex: 2,
		},
	],
	[
		{
			id: 4,
			img: "img4",
			outline: "none",
			imgbackgroundcolor: "white",
			linearIndex: 3,
		},
		{
			id: 5,
			img: "img5",
			outline: "none",
			imgbackgroundcolor: "white",
			linearIndex: 4,
		},
	],
];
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

// Resize用モック定義 ---------------
let _instanceResize: ResizeObserver | null = null;
let _callbackResize: ResizeObserverCallback | null = null;
global.ResizeObserver = class mockResizeObserver {
	constructor(callback: ResizeObserverCallback) {
		_instanceResize = this;
		_callbackResize = callback;
	}
	disconnect(): void {}
	observe(_target: Element, _options?: ResizeObserverOptions): void {}
	unobserve(_target: Element): void {}
};
// ---------------------------------------------------------

// 動的選択 state を扱うヘルパー
let __selected: number[] = [];
const setupSelectedMock = (initial: number[] = []) => {
	__selected = [...initial];
	const addSelection = vi.fn((ids: number[]) => {
		__selected = Array.from(new Set([...__selected, ...ids]));
	});
	const removeSelection = vi.fn((ids: number[]) => {
		__selected = __selected.filter((id) => !ids.includes(id));
	});
	const clearSelection = vi.fn(() => {
		__selected = [];
	});
	const selectOnly = vi.fn((id: number) => {
		__selected = [id];
	});
	useSelectedDefectSpy.mockImplementation(() => ({
		selectedDefects: __selected,
		lastSelectedDefect: __selected.at(-1),
		addSelection,
		removeSelection,
		clearSelection,
		selectOnly,
		isSelected: (id: number) => __selected.includes(id),
	}));
	return { addSelection, removeSelection, clearSelection, selectOnly };
};

describe("ADCImageList", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	const mockGridProp = () => {
		useFixedSizeGridPropSpy.mockReturnValue({
			columnCount: 3,
			rowCount: 2,
			gridWidth: 480,
			gridHeight: 400,
			dynamicColumnWidth: 170,
			dynamicRowHeight: 200,
			setColumnCount: vi.fn(),
			setRowCount: vi.fn(),
			setGridSize: vi.fn(),
			setDynamicColumnWidth: vi.fn(),
			setDynamicRowHeight: vi.fn(),
		});
	};

	test("空状態で 'No data' 表示", () => {
		mockGridProp();
		useClippingItemSpy.mockReturnValue({
			clippingItem: [],
			getIdByLinearIndex: vi.fn(() => -1),
			computeLinearIndex: vi.fn(),
			getLinearIndexById: vi.fn(() => -1),
			getLastLinearIndex: vi.fn(() => -1),
			getRowColFromLinearIndex: vi.fn(() => null),
		});
		useSelectedDefectSpy.mockReturnValue({
			selectedDefects: [],
			lastSelectedDefect: undefined,
			addSelection: vi.fn(),
			removeSelection: vi.fn(),
			clearSelection: vi.fn(),
			selectOnly: vi.fn(),
			isSelected: vi.fn(() => false),
		});
		useEditCategoriesSpy.mockReturnValue({
			editingCategoriesMap: new Map(),
			editingCategoriesList: [],
			hasEditingCategories: false,
			updateSelectedCategories: vi.fn(),
			removeSelectedCategories: vi.fn(),
			clearEditingCategories: vi.fn(),
		});
		render(<ADCImageList />);
		expect(screen.getByText("No data")).toBeTruthy();
	});

	test("画像セルが描画される (初期 5件)", () => {
		mockGridProp();
		useClippingItemSpy.mockReturnValue({
			clippingItem: baseClipping,
			getIdByLinearIndex: vi.fn(
				(i: number) => baseClipping.flat()[i]?.id ?? -1,
			),
			computeLinearIndex: vi.fn((d, r, c) => {
				let acc = 0;
				for (let i = 0; i < r; i++) acc += d[i].length;
				return acc + c;
			}),
			getLinearIndexById: vi.fn(() => -1),
			getLastLinearIndex: vi.fn(() => -1),
			getRowColFromLinearIndex: vi.fn(() => null),
		});
		const selectOnly = vi.fn();
		useSelectedDefectSpy.mockReturnValue({
			selectedDefects: [],
			lastSelectedDefect: undefined,
			addSelection: vi.fn(),
			removeSelection: vi.fn(),
			clearSelection: vi.fn(),
			selectOnly,
			isSelected: vi.fn(() => false),
		});
		useEditCategoriesSpy.mockReturnValue({
			editingCategoriesMap: new Map(),
			editingCategoriesList: [],
			hasEditingCategories: false,
			updateSelectedCategories: vi.fn(),
			removeSelectedCategories: vi.fn(),
			clearEditingCategories: vi.fn(),
		});
		render(<ADCImageList />);
		expect(screen.getByText("1")).toBeTruthy();
		expect(screen.getByText("2")).toBeTruthy();
		expect(screen.getByText("5")).toBeTruthy();
		// 単一クリック
		fireEvent.click(screen.getByText("2"));
		expect(selectOnly).toBeCalledWith(2);
	});

	test("背景色があるセルでは文字色算出関数の戻り値が適用される", () => {
		// Arrange
		mockGridProp();
		const clipping = [
			[
				{
					id: 10,
					img: "img10",
					outline: "none",
					imgbackgroundcolor: "#ffffff",
					linearIndex: 0,
				},
			],
		];
		useClippingItemSpy.mockReturnValue({
			clippingItem: clipping,
			getIdByLinearIndex: vi.fn((i: number) => clipping.flat()[i]?.id ?? -1),
			computeLinearIndex: vi.fn(),
			getLinearIndexById: vi.fn(() => -1),
			getLastLinearIndex: vi.fn(() => -1),
			getRowColFromLinearIndex: vi.fn(() => null),
		});
		useSelectedDefectSpy.mockReturnValue({
			selectedDefects: [],
			lastSelectedDefect: undefined,
			addSelection: vi.fn(),
			removeSelection: vi.fn(),
			clearSelection: vi.fn(),
			selectOnly: vi.fn(),
			isSelected: vi.fn(() => false),
		});
		useEditCategoriesSpy.mockReturnValue({
			editingCategoriesMap: new Map(),
			editingCategoriesList: [],
			hasEditingCategories: false,
			updateSelectedCategories: vi.fn(),
			removeSelectedCategories: vi.fn(),
			clearEditingCategories: vi.fn(),
		});
		getAdaptiveTextColorSpy.mockReturnValue("#123456");

		// Act
		render(<ADCImageList />);
		const textNode = screen.getByText("10");

		// Assert
		expect(getAdaptiveTextColorSpy).toHaveBeenCalledWith("#ffffff");
		expect(getComputedStyle(textNode).color).toBe("rgb(18, 52, 86)");
	});

	test("Ctrlキー + クリックで複数選択", () => {
		mockGridProp();
		useClippingItemSpy.mockReturnValue({
			clippingItem: baseClipping,
			getIdByLinearIndex: vi.fn(
				(i: number) => baseClipping.flat()[i]?.id ?? -1,
			),
			computeLinearIndex: vi.fn(),
			getLinearIndexById: vi.fn(() => -1),
			getLastLinearIndex: vi.fn(() => -1),
			getRowColFromLinearIndex: vi.fn(() => null),
		});
		const { addSelection: addSel, removeSelection: remSel } = setupSelectedMock(
			[],
		);
		useEditCategoriesSpy.mockReturnValue({
			editingCategoriesMap: new Map(),
			editingCategoriesList: [],
			hasEditingCategories: false,
			updateSelectedCategories: vi.fn(),
			removeSelectedCategories: vi.fn(),
			clearEditingCategories: vi.fn(),
		});
		render(<ADCImageList />);
		// Ctrlキー押下 + Id=2をクリック
		const cell2 = screen.getByText("2");
		fireEvent.click(cell2, { ctrlKey: true });
		expect(addSel).toBeCalledWith([2]);
		// Ctrlキー押下 + Id=3をクリック
		const cell3 = screen.getByText("3");
		fireEvent.click(cell3, { ctrlKey: true });
		expect(addSel).toBeCalledWith([3]);
		// Ctrlキー押下 + Id=2を再クリック
		fireEvent.click(cell2, { ctrlKey: true });
		// Id=2が選択解除
		expect(remSel).toBeCalledWith([2]);
	});

	test("Shiftキー + クリックで範囲選択(昇順)", () => {
		mockGridProp();
		useClippingItemSpy.mockReturnValue({
			clippingItem: baseClipping,
			getIdByLinearIndex: vi.fn(
				(i: number) => baseClipping.flat()[i]?.id ?? -1,
			),
			computeLinearIndex: vi.fn(),
			getLinearIndexById: vi.fn(() => -1),
			getLastLinearIndex: vi.fn(() => -1),
			getRowColFromLinearIndex: vi.fn(() => null),
		});
		const { addSelection: addSel } = setupSelectedMock([]);
		useEditCategoriesSpy.mockReturnValue({
			editingCategoriesMap: new Map(),
			editingCategoriesList: [],
			hasEditingCategories: false,
			updateSelectedCategories: vi.fn(),
			removeSelectedCategories: vi.fn(),
			clearEditingCategories: vi.fn(),
		});
		render(<ADCImageList />);
		// Shiftキー押下 + Id=1をクリック
		const cell1 = screen.getByText("1");
		fireEvent.click(cell1, { shiftKey: true });
		expect(addSel).toHaveBeenCalledWith([1]);
		// Shiftキー押下 + Id=4をクリック
		const cell4 = screen.getByText("4");
		fireEvent.click(cell4, { shiftKey: true });
		// 2~4が選択状態となる
		expect(addSel).toHaveBeenLastCalledWith([2, 3, 4]);
	});

	test("Shiftキー + クリックで範囲選択(降順)", () => {
		mockGridProp();
		useClippingItemSpy.mockReturnValue({
			clippingItem: baseClipping,
			getIdByLinearIndex: vi.fn(
				(i: number) => baseClipping.flat()[i]?.id ?? -1,
			),
			computeLinearIndex: vi.fn(),
			getLinearIndexById: vi.fn(() => -1),
			getLastLinearIndex: vi.fn(() => -1),
			getRowColFromLinearIndex: vi.fn(() => null),
		});
		const { addSelection: addSel } = setupSelectedMock([]);
		useEditCategoriesSpy.mockReturnValue({
			editingCategoriesMap: new Map(),
			editingCategoriesList: [],
			hasEditingCategories: false,
			updateSelectedCategories: vi.fn(),
			removeSelectedCategories: vi.fn(),
			clearEditingCategories: vi.fn(),
		});
		render(<ADCImageList />);
		// Shiftキー押下しながら、Id=4をクリック
		const cell4 = screen.getByText("4");
		fireEvent.click(cell4, { shiftKey: true });
		expect(addSel).toHaveBeenCalledWith([4]);
		// Shiftキー押下しながら、Id=1をクリック
		const cell1 = screen.getByText("1");
		fireEvent.click(cell1, { shiftKey: true });
		// 3~1が選択状態となる
		expect(addSel).toHaveBeenLastCalledWith([3, 2, 1]);
	});

	test("数字キー押下", () => {
		mockGridProp();
		const updateSelectedCategories = vi.fn();
		useClippingItemSpy.mockReturnValue({
			clippingItem: baseClipping,
			getIdByLinearIndex: vi.fn(),
			computeLinearIndex: vi.fn(),
			getLinearIndexById: vi.fn(() => -1),
			getLastLinearIndex: vi.fn(() => -1),
			getRowColFromLinearIndex: vi.fn(() => null),
		});
		useSelectedDefectSpy.mockReturnValue({
			selectedDefects: [2, 3],
			lastSelectedDefect: 3,
			addSelection: vi.fn(),
			removeSelection: vi.fn(),
			clearSelection: vi.fn(),
			selectOnly: vi.fn(),
			isSelected: (id: number) => [2, 3].includes(id),
		});
		useEditCategoriesSpy.mockReturnValue({
			editingCategoriesMap: new Map(),
			editingCategoriesList: [],
			hasEditingCategories: false,
			updateSelectedCategories,
			removeSelectedCategories: vi.fn(),
			clearEditingCategories: vi.fn(),
		});
		render(<ADCImageList />);
		fireEvent.keyDown(window, { key: "1" });
		expect(updateSelectedCategories).toBeCalledWith(KEY_CATEGORY_MAP["1"]);
	});

	test("Escape キー押下", () => {
		mockGridProp();
		const removeSelectedCategories = vi.fn();
		useClippingItemSpy.mockReturnValue({
			clippingItem: baseClipping,
			getIdByLinearIndex: vi.fn(),
			computeLinearIndex: vi.fn(),
			getLinearIndexById: vi.fn(() => -1),
			getLastLinearIndex: vi.fn(() => -1),
			getRowColFromLinearIndex: vi.fn(() => null),
		});
		useSelectedDefectSpy.mockReturnValue({
			selectedDefects: [2],
			lastSelectedDefect: 2,
			addSelection: vi.fn(),
			removeSelection: vi.fn(),
			clearSelection: vi.fn(),
			selectOnly: vi.fn(),
			isSelected: () => true,
		});
		useEditCategoriesSpy.mockReturnValue({
			editingCategoriesMap: new Map(),
			editingCategoriesList: [],
			hasEditingCategories: false,
			updateSelectedCategories: vi.fn(),
			removeSelectedCategories,
			clearEditingCategories: vi.fn(),
		});
		render(<ADCImageList />);
		fireEvent.keyDown(window, { key: "Escape" });
		expect(removeSelectedCategories).toHaveBeenCalled();
	});

	test("Escape 後は Shift クリックが新しい起点になる", async () => {
		// Arrange
		mockGridProp();
		const removeSelectedCategories = vi.fn();
		useClippingItemSpy.mockReturnValue({
			clippingItem: baseClipping,
			getIdByLinearIndex: vi.fn(
				(i: number) => baseClipping.flat()[i]?.id ?? -1,
			),
			computeLinearIndex: vi.fn(),
			getLinearIndexById: vi.fn(() => -1),
			getLastLinearIndex: vi.fn(() => -1),
			getRowColFromLinearIndex: vi.fn(() => null),
		});
		const addSelection = vi.fn();
		useSelectedDefectSpy.mockReturnValue({
			selectedDefects: [1],
			lastSelectedDefect: 1,
			addSelection,
			removeSelection: vi.fn(),
			clearSelection: vi.fn(),
			selectOnly: vi.fn(),
			isSelected: (id: number) => id === 1,
		});
		useEditCategoriesSpy.mockReturnValue({
			editingCategoriesMap: new Map(),
			editingCategoriesList: [],
			hasEditingCategories: false,
			updateSelectedCategories: vi.fn(),
			removeSelectedCategories,
			clearEditingCategories: vi.fn(),
		});

		// Act
		render(<ADCImageList />);
		fireEvent.click(screen.getByText("1"));
		fireEvent.keyDown(window, { key: "Escape" });
		fireEvent.click(screen.getByText("4"), { shiftKey: true });

		// Assert
		expect(removeSelectedCategories).toHaveBeenCalled();
		expect(addSelection).toHaveBeenCalledWith([4]);
		expect(addSelection).not.toHaveBeenCalledWith([2, 3, 4]);
	});

	test("Delete キー押下", () => {
		mockGridProp();
		const updateSelectedCategories = vi.fn();
		useClippingItemSpy.mockReturnValue({
			clippingItem: baseClipping,
			getIdByLinearIndex: vi.fn(),
			computeLinearIndex: vi.fn(),
			getLinearIndexById: vi.fn(() => -1),
			getLastLinearIndex: vi.fn(() => -1),
			getRowColFromLinearIndex: vi.fn(() => null),
		});
		useSelectedDefectSpy.mockReturnValue({
			selectedDefects: [2, 3],
			lastSelectedDefect: 3,
			addSelection: vi.fn(),
			removeSelection: vi.fn(),
			clearSelection: vi.fn(),
			selectOnly: vi.fn(),
			isSelected: () => true,
		});
		useEditCategoriesSpy.mockReturnValue({
			editingCategoriesMap: new Map(),
			editingCategoriesList: [],
			hasEditingCategories: false,
			updateSelectedCategories,
			removeSelectedCategories: vi.fn(),
			clearEditingCategories: vi.fn(),
		});
		render(<ADCImageList />);
		fireEvent.keyDown(window, { key: "Delete" });
		expect(updateSelectedCategories).toBeCalledWith(UNSET_CATEGORY);
	});

	test("ArrowRight キーで次のセルに選択が移動", () => {
		// Arrange
		// 1行目に1,2,3、2行目に4,5が配置
		mockGridProp();
		const selectOnly = vi.fn();
		useClippingItemSpy.mockReturnValue({
			clippingItem: baseClipping,
			getIdByLinearIndex: vi.fn(
				(i: number) => baseClipping.flat()[i]?.id ?? null,
			),
			getLinearIndexById: vi.fn((id: number) =>
				baseClipping.flat().findIndex((c) => c.id === id),
			),
			computeLinearIndex: vi.fn(),
			getLastLinearIndex: vi.fn(() => -1),
			getRowColFromLinearIndex: vi.fn(() => null),
		});
		useSelectedDefectSpy.mockReturnValue({
			selectedDefects: [1],
			lastSelectedDefect: 1,
			addSelection: vi.fn(),
			removeSelection: vi.fn(),
			clearSelection: vi.fn(),
			selectOnly,
			isSelected: vi.fn(() => false),
		});
		useEditCategoriesSpy.mockReturnValue({
			editingCategoriesMap: new Map(),
			editingCategoriesList: [],
			hasEditingCategories: false,
			updateSelectedCategories: vi.fn(),
			removeSelectedCategories: vi.fn(),
			clearEditingCategories: vi.fn(),
		});

		// Act
		// 1→2に移動
		render(<ADCImageList />);
		fireEvent.keyDown(window, { key: "ArrowRight" });

		// Assert
		expect(selectOnly).toHaveBeenCalledWith(2);
	});

	test("ArrowLeft キーで前のセルに選択が移動", () => {
		// Arrange
		// 1行目に1,2,3、2行目に4,5が配置
		mockGridProp();
		const selectOnly = vi.fn();
		useClippingItemSpy.mockReturnValue({
			clippingItem: baseClipping,
			getIdByLinearIndex: vi.fn(
				(i: number) => baseClipping.flat()[i]?.id ?? null,
			),
			getLinearIndexById: vi.fn((id: number) =>
				baseClipping.flat().findIndex((c) => c.id === id),
			),
			computeLinearIndex: vi.fn(),
			getLastLinearIndex: vi.fn(() => -1),
			getRowColFromLinearIndex: vi.fn(() => null),
		});
		useSelectedDefectSpy.mockReturnValue({
			selectedDefects: [3],
			lastSelectedDefect: 3,
			addSelection: vi.fn(),
			removeSelection: vi.fn(),
			clearSelection: vi.fn(),
			selectOnly,
			isSelected: vi.fn(() => false),
		});
		useEditCategoriesSpy.mockReturnValue({
			editingCategoriesMap: new Map(),
			editingCategoriesList: [],
			hasEditingCategories: false,
			updateSelectedCategories: vi.fn(),
			removeSelectedCategories: vi.fn(),
			clearEditingCategories: vi.fn(),
		});

		// Act
		// 3→2に移動
		render(<ADCImageList />);
		fireEvent.keyDown(window, { key: "ArrowLeft" });

		// Assert
		expect(selectOnly).toHaveBeenCalledWith(2);
	});

	test("ArrowDown キーで下のセルに選択が移動", () => {
		// Arrange
		// 1行目に1,2,3、2行目に4,5が配置
		mockGridProp();
		const selectOnly = vi.fn();
		useClippingItemSpy.mockReturnValue({
			clippingItem: baseClipping,
			getIdByLinearIndex: vi.fn(
				(i: number) => baseClipping.flat()[i]?.id ?? null,
			),
			getLinearIndexById: vi.fn((id: number) =>
				baseClipping.flat().findIndex((c) => c.id === id),
			),
			computeLinearIndex: vi.fn(),
			getLastLinearIndex: vi.fn(() => -1),
			getRowColFromLinearIndex: vi.fn(() => null),
		});
		useSelectedDefectSpy.mockReturnValue({
			selectedDefects: [1],
			lastSelectedDefect: 1,
			addSelection: vi.fn(),
			removeSelection: vi.fn(),
			clearSelection: vi.fn(),
			selectOnly,
			isSelected: vi.fn(() => false),
		});
		useEditCategoriesSpy.mockReturnValue({
			editingCategoriesMap: new Map(),
			editingCategoriesList: [],
			hasEditingCategories: false,
			updateSelectedCategories: vi.fn(),
			removeSelectedCategories: vi.fn(),
			clearEditingCategories: vi.fn(),
		});

		// Act
		// 1→4に移動
		render(<ADCImageList />);
		fireEvent.keyDown(window, { key: "ArrowDown" });

		// Assert
		expect(selectOnly).toHaveBeenCalledWith(4);
	});

	test("ArrowUp キーで上のセルに選択が移動", () => {
		// Arrange
		// 1行目に1,2,3、2行目に4,5が配置
		mockGridProp();
		const selectOnly = vi.fn();
		useClippingItemSpy.mockReturnValue({
			clippingItem: baseClipping,
			getIdByLinearIndex: vi.fn(
				(i: number) => baseClipping.flat()[i]?.id ?? null,
			),
			getLinearIndexById: vi.fn((id: number) =>
				baseClipping.flat().findIndex((c) => c.id === id),
			),
			computeLinearIndex: vi.fn(),
			getLastLinearIndex: vi.fn(() => -1),
			getRowColFromLinearIndex: vi.fn(() => null),
		});
		useSelectedDefectSpy.mockReturnValue({
			selectedDefects: [4],
			lastSelectedDefect: 4,
			addSelection: vi.fn(),
			removeSelection: vi.fn(),
			clearSelection: vi.fn(),
			selectOnly,
			isSelected: vi.fn(() => false),
		});
		useEditCategoriesSpy.mockReturnValue({
			editingCategoriesMap: new Map(),
			editingCategoriesList: [],
			hasEditingCategories: false,
			updateSelectedCategories: vi.fn(),
			removeSelectedCategories: vi.fn(),
			clearEditingCategories: vi.fn(),
		});

		// Act
		// 4→1に移動
		render(<ADCImageList />);
		fireEvent.keyDown(window, { key: "ArrowUp" });

		// Assert
		expect(selectOnly).toHaveBeenCalledWith(1);
	});

	test("Home キーで先頭セルが選択される", () => {
		// Arrange
		// 1行目に1,2,3、2行目に4,5が配置
		mockGridProp();
		const selectOnly = vi.fn();
		useClippingItemSpy.mockReturnValue({
			clippingItem: baseClipping,
			getIdByLinearIndex: vi.fn(
				(i: number) => baseClipping.flat()[i]?.id ?? null,
			),
			getLinearIndexById: vi.fn((id: number) =>
				baseClipping.flat().findIndex((c) => c.id === id),
			),
			computeLinearIndex: vi.fn(),
			getLastLinearIndex: vi.fn(() => -1),
			getRowColFromLinearIndex: vi.fn(() => null),
		});
		useSelectedDefectSpy.mockReturnValue({
			selectedDefects: [3],
			lastSelectedDefect: 3,
			addSelection: vi.fn(),
			removeSelection: vi.fn(),
			clearSelection: vi.fn(),
			selectOnly,
			isSelected: vi.fn(() => false),
		});
		useEditCategoriesSpy.mockReturnValue({
			editingCategoriesMap: new Map(),
			editingCategoriesList: [],
			hasEditingCategories: false,
			updateSelectedCategories: vi.fn(),
			removeSelectedCategories: vi.fn(),
			clearEditingCategories: vi.fn(),
		});

		// Act
		// 先頭(1)に移動
		render(<ADCImageList />);
		fireEvent.keyDown(window, { key: "Home" });

		// Assert
		expect(selectOnly).toHaveBeenCalledWith(1);
	});

	test("End キーで末尾セルが選択される", () => {
		// Arrange
		// 1行目に1,2,3、2行目に4,5が配置
		mockGridProp();
		const selectOnly = vi.fn();
		useClippingItemSpy.mockReturnValue({
			clippingItem: baseClipping,
			getIdByLinearIndex: vi.fn(
				(i: number) => baseClipping.flat()[i]?.id ?? null,
			),
			getLastLinearIndex: vi.fn(() => baseClipping.flat().length - 1),
			getLinearIndexById: vi.fn((id: number) =>
				baseClipping.flat().findIndex((c) => c.id === id),
			),
			computeLinearIndex: vi.fn(),
			getRowColFromLinearIndex: vi.fn(() => null),
		});
		useSelectedDefectSpy.mockReturnValue({
			selectedDefects: [2],
			lastSelectedDefect: 2,
			addSelection: vi.fn(),
			removeSelection: vi.fn(),
			clearSelection: vi.fn(),
			selectOnly,
			isSelected: vi.fn(() => false),
		});
		useEditCategoriesSpy.mockReturnValue({
			editingCategoriesMap: new Map(),
			editingCategoriesList: [],
			hasEditingCategories: false,
			updateSelectedCategories: vi.fn(),
			removeSelectedCategories: vi.fn(),
			clearEditingCategories: vi.fn(),
		});

		// Act
		// 末尾(5)に移動
		render(<ADCImageList />);
		fireEvent.keyDown(window, { key: "End" });

		// Assert
		expect(selectOnly).toHaveBeenCalledWith(5);
	});

	test("Shift + ArrowRight キーで範囲選択", () => {
		// Arrange
		// 1行目に1,2,3、2行目に4,5が配置
		mockGridProp();
		const addSelection = vi.fn();
		useClippingItemSpy.mockReturnValue({
			clippingItem: baseClipping,
			getIdByLinearIndex: vi.fn(
				(i: number) => baseClipping.flat()[i]?.id ?? null,
			),
			getLinearIndexById: vi.fn((id: number) =>
				baseClipping.flat().findIndex((c) => c.id === id),
			),
			computeLinearIndex: vi.fn(),
			getLastLinearIndex: vi.fn(() => -1),
			getRowColFromLinearIndex: vi.fn(() => null),
		});
		useSelectedDefectSpy.mockReturnValue({
			selectedDefects: [1],
			lastSelectedDefect: 1,
			addSelection,
			removeSelection: vi.fn(),
			clearSelection: vi.fn(),
			selectOnly: vi.fn(),
			isSelected: vi.fn(() => false),
		});
		useEditCategoriesSpy.mockReturnValue({
			editingCategoriesMap: new Map(),
			editingCategoriesList: [],
			hasEditingCategories: false,
			updateSelectedCategories: vi.fn(),
			removeSelectedCategories: vi.fn(),
			clearEditingCategories: vi.fn(),
		});

		// Act
		// 1→1,2に範囲選択拡大
		render(<ADCImageList />);
		fireEvent.keyDown(window, { key: "ArrowRight", shiftKey: true });

		// Assert
		expect(addSelection).toHaveBeenCalledWith([1, 2]);
	});

	test("Shift + ArrowLeft キーで範囲選択", () => {
		// Arrange
		// 1行目に1,2,3、2行目に4,5が配置
		mockGridProp();
		const addSelection = vi.fn();
		useClippingItemSpy.mockReturnValue({
			clippingItem: baseClipping,
			getIdByLinearIndex: vi.fn(
				(i: number) => baseClipping.flat()[i]?.id ?? null,
			),
			getLinearIndexById: vi.fn((id: number) =>
				baseClipping.flat().findIndex((c) => c.id === id),
			),
			computeLinearIndex: vi.fn(),
			getLastLinearIndex: vi.fn(() => -1),
			getRowColFromLinearIndex: vi.fn(() => null),
		});
		useSelectedDefectSpy.mockReturnValue({
			selectedDefects: [3],
			lastSelectedDefect: 3,
			addSelection,
			removeSelection: vi.fn(),
			clearSelection: vi.fn(),
			selectOnly: vi.fn(),
			isSelected: vi.fn(() => false),
		});
		useEditCategoriesSpy.mockReturnValue({
			editingCategoriesMap: new Map(),
			editingCategoriesList: [],
			hasEditingCategories: false,
			updateSelectedCategories: vi.fn(),
			removeSelectedCategories: vi.fn(),
			clearEditingCategories: vi.fn(),
		});

		// Act
		// 3→3,2に範囲選択拡大
		render(<ADCImageList />);
		fireEvent.keyDown(window, { key: "ArrowLeft", shiftKey: true });

		// Assert
		expect(addSelection).toHaveBeenCalledWith([3, 2]);
	});

	test("Shift + ArrowDown キーで範囲選択", () => {
		// Arrange
		// 1行目に1,2,3、2行目に4,5が配置
		mockGridProp();
		const addSelection = vi.fn();
		useClippingItemSpy.mockReturnValue({
			clippingItem: baseClipping,
			getIdByLinearIndex: vi.fn(
				(i: number) => baseClipping.flat()[i]?.id ?? null,
			),
			getLinearIndexById: vi.fn((id: number) =>
				baseClipping.flat().findIndex((c) => c.id === id),
			),
			computeLinearIndex: vi.fn(),
			getLastLinearIndex: vi.fn(() => -1),
			getRowColFromLinearIndex: vi.fn(() => null),
		});
		useSelectedDefectSpy.mockReturnValue({
			selectedDefects: [1],
			lastSelectedDefect: 1,
			addSelection,
			removeSelection: vi.fn(),
			clearSelection: vi.fn(),
			selectOnly: vi.fn(),
			isSelected: vi.fn(() => false),
		});
		useEditCategoriesSpy.mockReturnValue({
			editingCategoriesMap: new Map(),
			editingCategoriesList: [],
			hasEditingCategories: false,
			updateSelectedCategories: vi.fn(),
			removeSelectedCategories: vi.fn(),
			clearEditingCategories: vi.fn(),
		});

		// Act
		// 1→1,2,3,4に範囲選択拡大
		render(<ADCImageList />);
		fireEvent.keyDown(window, { key: "ArrowDown", shiftKey: true });

		// Assert
		expect(addSelection).toHaveBeenCalledWith([1, 2, 3, 4]);
	});

	test("Shift + ArrowUp キーで範囲選択", () => {
		// Arrange
		// 1行目に1,2,3、2行目に4,5が配置
		mockGridProp();
		const addSelection = vi.fn();
		useClippingItemSpy.mockReturnValue({
			clippingItem: baseClipping,
			getIdByLinearIndex: vi.fn(
				(i: number) => baseClipping.flat()[i]?.id ?? null,
			),
			getLinearIndexById: vi.fn((id: number) =>
				baseClipping.flat().findIndex((c) => c.id === id),
			),
			computeLinearIndex: vi.fn(),
			getLastLinearIndex: vi.fn(() => -1),
			getRowColFromLinearIndex: vi.fn(() => null),
		});
		useSelectedDefectSpy.mockReturnValue({
			selectedDefects: [4],
			lastSelectedDefect: 4,
			addSelection,
			removeSelection: vi.fn(),
			clearSelection: vi.fn(),
			selectOnly: vi.fn(),
			isSelected: vi.fn(() => false),
		});
		useEditCategoriesSpy.mockReturnValue({
			editingCategoriesMap: new Map(),
			editingCategoriesList: [],
			hasEditingCategories: false,
			updateSelectedCategories: vi.fn(),
			removeSelectedCategories: vi.fn(),
			clearEditingCategories: vi.fn(),
		});

		// Act
		// 4→4,3,2,1に範囲選択拡大
		render(<ADCImageList />);
		fireEvent.keyDown(window, { key: "ArrowUp", shiftKey: true });

		// Assert
		expect(addSelection).toHaveBeenCalledWith([4, 3, 2, 1]);
	});

	test("Shift + Home キーで先頭までの範囲選択", () => {
		// Arrange
		// 1行目に1,2,3、2行目に4,5が配置
		mockGridProp();
		const addSelection = vi.fn();
		useClippingItemSpy.mockReturnValue({
			clippingItem: baseClipping,
			getIdByLinearIndex: vi.fn(
				(i: number) => baseClipping.flat()[i]?.id ?? null,
			),
			getLinearIndexById: vi.fn((id: number) =>
				baseClipping.flat().findIndex((c) => c.id === id),
			),
			computeLinearIndex: vi.fn(),
			getLastLinearIndex: vi.fn(() => -1),
			getRowColFromLinearIndex: vi.fn(() => null),
		});
		useSelectedDefectSpy.mockReturnValue({
			selectedDefects: [3],
			lastSelectedDefect: 3,
			addSelection,
			removeSelection: vi.fn(),
			clearSelection: vi.fn(),
			selectOnly: vi.fn(),
			isSelected: vi.fn(() => false),
		});
		useEditCategoriesSpy.mockReturnValue({
			editingCategoriesMap: new Map(),
			editingCategoriesList: [],
			hasEditingCategories: false,
			updateSelectedCategories: vi.fn(),
			removeSelectedCategories: vi.fn(),
			clearEditingCategories: vi.fn(),
		});

		// Act
		// 3→3,2,1に範囲選択拡大
		render(<ADCImageList />);
		fireEvent.keyDown(window, { key: "Home", shiftKey: true });

		// Assert
		expect(addSelection).toHaveBeenCalledWith([3, 2, 1]);
	});

	test("Shift + End キーで末尾までの範囲選択", () => {
		// Arrange
		// 1行目に1,2,3、2行目に4,5が配置
		mockGridProp();
		const addSelection = vi.fn();
		useClippingItemSpy.mockReturnValue({
			clippingItem: baseClipping,
			getIdByLinearIndex: vi.fn(
				(i: number) => baseClipping.flat()[i]?.id ?? null,
			),
			getLastLinearIndex: vi.fn(() => baseClipping.flat().length - 1),
			getLinearIndexById: vi.fn((id: number) =>
				baseClipping.flat().findIndex((c) => c.id === id),
			),
			computeLinearIndex: vi.fn(),
			getRowColFromLinearIndex: vi.fn(() => null),
		});
		useSelectedDefectSpy.mockReturnValue({
			selectedDefects: [2],
			lastSelectedDefect: 2,
			addSelection,
			removeSelection: vi.fn(),
			clearSelection: vi.fn(),
			selectOnly: vi.fn(),
			isSelected: vi.fn(() => false),
		});
		useEditCategoriesSpy.mockReturnValue({
			editingCategoriesMap: new Map(),
			editingCategoriesList: [],
			hasEditingCategories: false,
			updateSelectedCategories: vi.fn(),
			removeSelectedCategories: vi.fn(),
			clearEditingCategories: vi.fn(),
		});

		// Act
		// 2→2,3,4,5に範囲選択拡大
		render(<ADCImageList />);
		fireEvent.keyDown(window, { key: "End", shiftKey: true });

		// Assert
		expect(addSelection).toHaveBeenCalledWith([2, 3, 4, 5]);
	});
});
