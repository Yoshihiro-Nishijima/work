import { act, cleanup, renderHook } from "@testing-library/react";
import { Provider as wrapper } from "jotai";
import { afterEach, describe, expect, test } from "vitest";

import { useFixedSizeGridProp } from "~/features/defect-list/hooks/useFixedSizeGridProp";

describe("useFixedSizeGridProp", () => {
	afterEach(() => {
		cleanup();
	});
	test("columnCount,rowCount, gridWidth, gridHeightの初期値確認 ", () => {
		const { result } = renderHook(() => useFixedSizeGridProp(), { wrapper });
		expect(result.current.columnCount).toStrictEqual(0);
		expect(result.current.rowCount).toStrictEqual(0);
		expect(result.current.gridWidth).toStrictEqual(0);
		expect(result.current.gridHeight).toStrictEqual(0);
	});
	test("setColumnCount 設定値(3)確認", () => {
		const columncount = 3;
		const { result } = renderHook(() => useFixedSizeGridProp(), { wrapper });
		act(() => {
			result.current.setColumnCount(columncount);
		});
		expect(result.current.columnCount).toStrictEqual(columncount);
	});
	test("setRowCount 設定値(5)確認", () => {
		const rowcount = 5;
		const { result } = renderHook(() => useFixedSizeGridProp(), { wrapper });
		act(() => {
			result.current.setRowCount(rowcount);
		});
		expect(result.current.rowCount).toStrictEqual(rowcount);
	});
	test("dynamicColumnWidth, dynamicRowHeightの初期値確認", () => {
		const { result } = renderHook(() => useFixedSizeGridProp(), { wrapper });
		expect(result.current.dynamicColumnWidth).toStrictEqual(170);
		expect(result.current.dynamicRowHeight).toStrictEqual(208);
	});

	test("setDynamicColumnWidth 設定値(150)確認", () => {
		const dynamiccolumnwidth = 150;
		const { result } = renderHook(() => useFixedSizeGridProp(), { wrapper });
		act(() => {
			result.current.setDynamicColumnWidth(dynamiccolumnwidth);
		});
		expect(result.current.dynamicColumnWidth).toStrictEqual(dynamiccolumnwidth);
	});

	test("setDynamicRowHeight 設定値(250)確認", () => {
		const dynamicrowheight = 250;
		const { result } = renderHook(() => useFixedSizeGridProp(), { wrapper });
		act(() => {
			result.current.setDynamicRowHeight(dynamicrowheight);
		});
		expect(result.current.dynamicRowHeight).toStrictEqual(dynamicrowheight);
	});

	test("setGridSize 同時設定 確認", () => {
		const { result } = renderHook(() => useFixedSizeGridProp(), { wrapper });
		act(() => {
			result.current.setGridSize(400, 600);
		});
		expect(result.current.gridWidth).toStrictEqual(400);
		expect(result.current.gridHeight).toStrictEqual(600);
	});
	test("dynamicColumnWidth, dynamicRowHeightの初期値確認", () => {
		const { result } = renderHook(() => useFixedSizeGridProp(), { wrapper });
		expect(result.current.dynamicColumnWidth).toStrictEqual(170);
		expect(result.current.dynamicRowHeight).toStrictEqual(208);
	});

	test("setDynamicColumnWidth 設定値(150)確認", () => {
		const dynamiccolumnwidth = 150;
		const { result } = renderHook(() => useFixedSizeGridProp(), { wrapper });
		act(() => {
			result.current.setDynamicColumnWidth(dynamiccolumnwidth);
		});
		expect(result.current.dynamicColumnWidth).toStrictEqual(dynamiccolumnwidth);
	});

	test("setDynamicRowHeight 設定値(250)確認", () => {
		const dynamicrowheight = 250;
		const { result } = renderHook(() => useFixedSizeGridProp(), { wrapper });
		act(() => {
			result.current.setDynamicRowHeight(dynamicrowheight);
		});
		expect(result.current.dynamicRowHeight).toStrictEqual(dynamicrowheight);
	});

	test("setGridSize 同時設定 確認", () => {
		const { result } = renderHook(() => useFixedSizeGridProp(), { wrapper });
		act(() => {
			result.current.setGridSize(400, 600);
		});
		expect(result.current.gridWidth).toStrictEqual(400);
		expect(result.current.gridHeight).toStrictEqual(600);
	});
});
