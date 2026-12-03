import { act, renderHook } from "@testing-library/react";
import { Provider } from "jotai";
import { createElement } from "react";
import { describe, expect, test } from "vitest";
import { useSelectedDefect } from "~/features/adc-annotation/hooks/useSelectedDefect";

const wrapper = ({ children }: { children?: React.ReactNode }) => {
	return createElement(Provider, null, children);
};

describe("useSelectedDefect", () => {
	test("初期状態: 空配列 & lastSelectedDefect undefined", () => {
		const { result } = renderHook(() => useSelectedDefect(), { wrapper });
		expect(result.current.selectedDefects).toEqual([]);
		expect(result.current.lastSelectedDefect).toBeUndefined();
	});

	test("addSelection: 複数ID追加 & 重複排除", () => {
		const { result } = renderHook(() => useSelectedDefect(), { wrapper });
		act(() => result.current.addSelection([1, 2, 2, 3]));
		expect(result.current.selectedDefects.sort()).toEqual([1, 2, 3]);
		expect(result.current.lastSelectedDefect).toBe(3);
	});

	test("removeSelection: 指定IDを削除", () => {
		const { result } = renderHook(() => useSelectedDefect(), { wrapper });
		act(() => result.current.addSelection([1, 2, 3, 4]));
		act(() => result.current.removeSelection([2, 4]));
		expect(result.current.selectedDefects.sort()).toEqual([1, 3]);
		expect(result.current.isSelected(2)).toBe(false);
		expect(result.current.isSelected(3)).toBe(true);
	});

	test("selectOnly: 単一選択に置き換え", () => {
		const { result } = renderHook(() => useSelectedDefect(), { wrapper });
		act(() => result.current.addSelection([5, 6]));
		act(() => result.current.selectOnly(10));
		expect(result.current.selectedDefects).toEqual([10]);
		expect(result.current.lastSelectedDefect).toBe(10);
	});

	test("clearSelection: 全クリア", () => {
		const { result } = renderHook(() => useSelectedDefect(), { wrapper });
		act(() => result.current.addSelection([11, 12]));
		act(() => result.current.clearSelection());
		expect(result.current.selectedDefects).toEqual([]);
		expect(result.current.lastSelectedDefect).toBeUndefined();
	});

	test("isSelected: 状態確認", () => {
		const { result } = renderHook(() => useSelectedDefect(), { wrapper });
		act(() => result.current.addSelection([100, 101]));
		expect(result.current.isSelected(100)).toBe(true);
		expect(result.current.isSelected(999)).toBe(false);
	});

	test("addSelection: 空配列与えても変化しない", () => {
		const { result } = renderHook(() => useSelectedDefect(), { wrapper });
		act(() => result.current.addSelection([]));
		expect(result.current.selectedDefects).toEqual([]);
	});

	test("removeSelection: 空配列は副作用なし", () => {
		const { result } = renderHook(() => useSelectedDefect(), { wrapper });
		act(() => result.current.addSelection([1, 2]));
		act(() => result.current.removeSelection([]));
		expect(result.current.selectedDefects.sort()).toEqual([1, 2]);
	});
});
