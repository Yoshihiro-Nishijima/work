import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { Provider as wrapper } from "jotai";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import * as getDesigns from "~/features/recipe/api/getDesigns";
import {
	useDesignDataList,
	useImportedDesign,
	useImportedParam,
} from "~/features/recipe/hooks/useImportedParam";
import { toDesignLayers } from "~/features/recipe/types";

const importParam = {
	designData: "designData",
	cellName: "",
	offsetX: 2,
	offsetY: 3,
	designLayers: [
		{
			layerNo: 1,
			dataType: 1,
			id: 1,
			parentID: 1,
			filterDilationX: 1,
			filterDilationY: 1,
		},
		{
			layerNo: 2,
			dataType: 2,
			id: 2,
			parentID: 2,
			filterDilationX: 2,
			filterDilationY: 2,
		},
	],
	designDataList: [],
	designLayerIDs: [],
};

describe("useImportedParam", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});
	afterAll(() => {
		cleanup();
	});
	act(() => {
		const { result } = renderHook(() => useImportedParam(), { wrapper });
		test("designDataの初期値確", () => {
			expect(result.current.designData).toBe(undefined);
		});
		test("cellNameの初期値確", () => {
			expect(result.current.cellName).toBe(undefined);
		});
		test("offsetXeの初期値確", () => {
			expect(result.current.offsetX).toBe(undefined);
		});
		test("offsetYの初期値確", () => {
			expect(result.current.offsetY).toBe(undefined);
		});
		test("designLayerseの初期値確", () => {
			expect(result.current.designLayers).toEqual([]);
		});
		test("designLayerIDsの初期値確認", () => {
			expect(result.current.designLayerIDs).toEqual([]);
		});
		test("designLayerTypesの初期値確認", () => {
			expect(result.current.designLayerTypes).toEqual([]);
		});
	});
	const { result } = renderHook(() => useImportedParam(), { wrapper });
	test("setDesignDataの確認", () => {
		act(() => {
			result.current.setDesignData(importParam.designData);
		});
		expect(result.current.designData).toBe(importParam.designData);
	});
	test("setCellNameの確認", () => {
		act(() => {
			result.current.setCellName(importParam.cellName);
		});
		expect(result.current.cellName).toBe(importParam.cellName);
	});
	test("setOffsetXの確認", () => {
		act(() => {
			result.current.setOffsetX(importParam.offsetX);
		});
		expect(result.current.offsetX).toBe(importParam.offsetX);
	});
	test("setOffsetYの確認", () => {
		act(() => {
			result.current.setOffsetY(importParam.offsetY);
		});
		expect(result.current.offsetY).toBe(importParam.offsetY);
	});
	test("setDesignLayersの確認", () => {
		act(() => {
			result.current.setDesignLayers(importParam.designLayers);
		});
		expect(result.current.designLayers).toEqual(importParam.designLayers);
	});
});

describe("useDesignDataList", () => {
	afterEach(() => {
		cleanup();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});
	test("designData取得成功", async () => {
		const designs = ["Alabama", "Alaska", "Arizona"];
		const spy = vi.spyOn(getDesigns, "getDesigns");
		spy.mockResolvedValue(designs);
		const { result } = renderHook(() => useDesignDataList(), { wrapper });
		await waitFor(() => {
			expect(result.current.designDataList).toEqual(designs);
		});
	});

	test("designData取得失敗", async () => {
		const spy = vi.spyOn(getDesigns, "getDesigns");
		spy.mockRejectedValue(new Error("error"));
		const { result } = renderHook(() => useDesignDataList(), { wrapper });
		await waitFor(() => {
			expect(result.current.designDataList).toEqual([]);
		});
	});
});

describe("useImportedDesign", () => {
	test("useImportedDesign 取得確認", () => {
		const { result } = renderHook(
			() => {
				const setter = useImportedParam();
				const getter = useImportedDesign();
				return {
					setDesignData: setter.setDesignData,
					setCellName: setter.setCellName,
					setOffsetX: setter.setOffsetX,
					setOffsetY: setter.setOffsetY,
					setDesignLayers: setter.setDesignLayers,
					designType: getter.designType,
					designData: getter.designData,
					cellName: getter.cellName,
					offsetX: getter.offsetX,
					offsetY: getter.offsetY,
					designLayer: getter.designLayer,
				};
			},
			{ wrapper },
		);

		act(() => {
			result.current.setDesignData(importParam.designData);
			result.current.setCellName(importParam.cellName);
			result.current.setOffsetX(importParam.offsetX);
			result.current.setOffsetY(importParam.offsetY);
			result.current.setDesignLayers(importParam.designLayers);
		});
		expect(result.current.designType).toBe("Imported");
		expect(result.current.designData).toBe(importParam.designData);
		expect(result.current.cellName).toBe(importParam.cellName);
		expect(result.current.offsetX).toBe(importParam.offsetX);
		expect(result.current.offsetY).toBe(importParam.offsetY);
		expect(result.current.designLayer).toStrictEqual(
			toDesignLayers(importParam.designLayers),
		);
	});
});
