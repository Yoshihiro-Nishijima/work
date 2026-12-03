import { act, cleanup, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { useEditCategories } from "~/features/adc-annotation/hooks/useEditCategories";
import * as useSelectedDefect from "~/features/adc-annotation/hooks/useSelectedDefect";
import {
	type CategoryType,
	UNSET_CATEGORY,
} from "~/features/adc-annotation/types";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const CATEGORY_1 = 1 as unknown as CategoryType;
const CATEGORY_2 = 2 as unknown as CategoryType;

// selectedDefectsが更新されていないことの検証用
const clearSelection = vi.fn();
const selectOnly = vi.fn();

const useSelectedDefectSpy = vi.spyOn(useSelectedDefect, "useSelectedDefect");
const defaultSelectedDefect = {
	selectedDefects: [],
	lastSelectedDefect: undefined,
	addSelection: vi.fn(),
	removeSelection: vi.fn(),
	clearSelection,
	selectOnly,
	isSelected: vi.fn(),
};

describe("useEditCategories", () => {
	beforeEach(() => {
		cleanup();
		vi.clearAllMocks();
		useSelectedDefectSpy.mockReset();
	});

	test("初期状態: editingCategoriesMap は空", () => {
		// Arrange
		useSelectedDefectSpy.mockReturnValue(defaultSelectedDefect);

		// Act
		const { result } = renderHook(() => useEditCategories(), { wrapper });

		// Assert
		expect(result.current.editingCategoriesMap.size).toBe(0);
		expect(result.current.editingCategoriesList.length).toBe(0);
		expect(result.current.hasEditingCategories).toBe(false);
	});

	test("updateSelectedCategories: 選択中IDへカテゴリ設定し selection を維持", () => {
		// Arrange
		useSelectedDefectSpy.mockReturnValue({
			...defaultSelectedDefect,
			selectedDefects: [10, 11],
		});

		// Act
		const { result } = renderHook(() => useEditCategories(), {
			wrapper,
		});

		// Assert
		act(() => result.current.updateSelectedCategories(CATEGORY_1));
		expect(result.current.editingCategoriesMap.get(10)).toBe(CATEGORY_1);
		expect(result.current.editingCategoriesMap.get(11)).toBe(CATEGORY_1);
		expect(clearSelection).not.toHaveBeenCalled();
		expect(selectOnly).not.toHaveBeenCalled();
	});

	test("updateSelectedCategories: 既存IDへ上書き", () => {
		// Arrange
		useSelectedDefectSpy.mockReturnValue({
			...defaultSelectedDefect,
			selectedDefects: [20],
		});

		// Act
		const { result, rerender } = renderHook(() => useEditCategories(), {
			wrapper,
		});
		act(() => result.current.updateSelectedCategories(CATEGORY_1));
		rerender();
		act(() => result.current.updateSelectedCategories(CATEGORY_2));
		rerender();

		// Assert
		expect(result.current.editingCategoriesMap.get(20)).toBe(CATEGORY_2);
		expect(clearSelection).not.toHaveBeenCalled();
		expect(selectOnly).not.toHaveBeenCalled();
	});

	test("updateSelectedCategories: UNSET_CATEGORY で上書き", () => {
		// Arrange
		useSelectedDefectSpy.mockReturnValue({
			...defaultSelectedDefect,
			selectedDefects: [30],
		});

		// Act
		const { result, rerender } = renderHook(() => useEditCategories(), {
			wrapper,
		});
		act(() => result.current.updateSelectedCategories(CATEGORY_1));
		rerender();
		act(() => result.current.updateSelectedCategories(UNSET_CATEGORY));
		rerender();

		// Assert
		expect(result.current.editingCategoriesMap.get(30)).toBe(UNSET_CATEGORY);
		expect(clearSelection).not.toHaveBeenCalled();
		expect(selectOnly).not.toHaveBeenCalled();
	});

	test("removeSelectedCategories: 選択中IDを削除", () => {
		// Arrange
		useSelectedDefectSpy.mockReturnValue({
			...defaultSelectedDefect,
			selectedDefects: [40, 41],
		});

		// Act
		const { result, rerender } = renderHook(() => useEditCategories(), {
			wrapper,
		});
		act(() => result.current.updateSelectedCategories(CATEGORY_1));
		rerender();
		// 40 のみ選択状態で削除実行
		useSelectedDefectSpy.mockReturnValue({
			...defaultSelectedDefect,
			selectedDefects: [40],
		});
		rerender();
		act(() => result.current.removeSelectedCategories());
		rerender();

		// Assert
		expect(result.current.editingCategoriesMap.has(40)).toBe(false);
		expect(result.current.editingCategoriesMap.has(41)).toBe(true);
		expect(clearSelection).not.toHaveBeenCalled();
		expect(selectOnly).not.toHaveBeenCalled();
	});

	test("removeSelectedCategories: 選択が空なら no-op", () => {
		// Arrange
		useSelectedDefectSpy.mockReturnValue(defaultSelectedDefect);

		// Act
		const { result } = renderHook(() => useEditCategories(), { wrapper });
		const beforeSize = result.current.editingCategoriesMap.size;
		act(() => result.current.removeSelectedCategories());

		// Assert
		expect(result.current.editingCategoriesMap.size).toBe(beforeSize);
		expect(clearSelection).not.toHaveBeenCalled();
		expect(selectOnly).not.toHaveBeenCalled();
	});

	test("updateSelectedCategories: 選択が空なら no-op", () => {
		// Arrange
		useSelectedDefectSpy.mockReturnValue(defaultSelectedDefect);

		// Act
		const { result } = renderHook(() => useEditCategories(), { wrapper });
		const beforeSize = result.current.editingCategoriesMap.size;
		act(() => result.current.updateSelectedCategories(CATEGORY_1));

		// Assert
		expect(result.current.editingCategoriesMap.size).toBe(beforeSize);
		expect(clearSelection).not.toHaveBeenCalled();
		expect(selectOnly).not.toHaveBeenCalled();
	});

	test("clearEditingCategories: 全クリア", () => {
		// Arrange
		useSelectedDefectSpy.mockReturnValue({
			...defaultSelectedDefect,
			selectedDefects: [50, 51],
		});

		// Act
		const { result, rerender } = renderHook(() => useEditCategories(), {
			wrapper,
		});
		act(() => result.current.updateSelectedCategories(CATEGORY_1));
		rerender();
		act(() => result.current.clearEditingCategories());
		rerender();

		// Assert
		expect(result.current.editingCategoriesMap.size).toBe(0);
		expect(clearSelection).not.toHaveBeenCalled();
		expect(selectOnly).not.toHaveBeenCalled();
	});

	test("editingCategoriesList", () => {
		// Arrange
		useSelectedDefectSpy.mockReturnValue({
			...defaultSelectedDefect,
			selectedDefects: [60, 61],
		});

		// Act
		const { result, rerender } = renderHook(() => useEditCategories(), {
			wrapper,
		});

		act(() => result.current.updateSelectedCategories(CATEGORY_1));
		rerender();

		// 選択してカテゴリ更新
		useSelectedDefectSpy.mockReturnValue({
			...defaultSelectedDefect,
			selectedDefects: [61],
		});
		rerender();
		act(() => result.current.updateSelectedCategories(UNSET_CATEGORY));

		// Assert
		const list = result.current.editingCategoriesList;
		expect(list.length).toEqual(2);
		expect(list[0]).toEqual({ id: 60, category: CATEGORY_1 });
		expect(list[1]).toEqual({ id: 61, category: UNSET_CATEGORY });
	});
});
