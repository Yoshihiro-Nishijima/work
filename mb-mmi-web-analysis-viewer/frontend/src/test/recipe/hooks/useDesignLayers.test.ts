import {
	type RenderHookResult,
	cleanup,
	renderHook,
	waitFor,
} from "@testing-library/react";
import { Provider } from "jotai";
import { useState } from "react";
import {
	afterAll,
	afterEach,
	beforeEach,
	describe,
	expect,
	test,
	vi,
} from "vitest";

import {
	type UseDesignLayers,
	useDesignLayers,
} from "~/features/recipe/hooks/useDesignLayers";
import * as useImportedParamForSpy from "~/features/recipe/hooks/useImportedParam";
import type { UseImportedParam } from "~/features/recipe/hooks/useImportedParam";
import * as useSetInspectionParamForSpy from "~/features/recipe/hooks/useInspectionParam";
import type {
	FlatDesignLayer,
	LayerType,
	ProcessType,
	ToneType,
} from "~/features/recipe/types";

const defaultImportedParamReturnValue: UseImportedParam = {
	designData: "designTest1",
	cellName: "cellNameTest1",
	offsetX: 10000,
	offsetY: 20000,
	designLayers: [],
	designLayerIDs: [],
	designLayerTypes: [],
	setDesignData: vi.fn(),
	setCellName: vi.fn(),
	setOffsetX: vi.fn(),
	setOffsetY: vi.fn(),
	setDesignLayers: vi.fn(),
};

// LayerID 2件と LayerNo 1件分のDesignLayers
const testDesignLayers: FlatDesignLayer[] = [
	{
		id: 0,
		layerID: 1,
		type: "Target" as LayerType,
		tone: "Clear" as ToneType,
		process: "Normal" as ProcessType,
		layerNo: 0,
		dataType: 0,
		filterDilationX: 0,
		filterDilationY: 0,
	} satisfies FlatDesignLayer,
	{
		id: 1,
		layerID: 1,
		layerNo: 1,
		dataType: 1,
		parentID: 0,
		filterDilationX: 1,
		filterDilationY: 1,
	} satisfies FlatDesignLayer,
	{
		id: 2,
		layerID: 2,
		type: "Lower" as LayerType,
		tone: "Dark" as ToneType,
		process: "Cutting" as ProcessType,
		layerNo: 0,
		dataType: 0,
		filterDilationX: 0,
		filterDilationY: 0,
	} satisfies FlatDesignLayer,
];

const useImportedParamSpy = vi.spyOn(
	useImportedParamForSpy,
	"useImportedParam",
);

const defaultSetInspectionParamReturnValue = {
	setInspectionParam: vi.fn(),
	setBrightnessContrastCorrection: vi.fn(),
	setClipLimit: vi.fn(),
	setBlockSize: vi.fn(),
	setBlur: vi.fn(),
	setSigmaColor: vi.fn(),
	setSigmaSpace: vi.fn(),
	setZoom: vi.fn(),
	setZoomRatio: vi.fn(),
	setModel: vi.fn(),
	setThreshold: vi.fn(),
	setPositiveGain: vi.fn(),
	setNegativeGain: vi.fn(),
	setSearchArea: vi.fn(),
	setMatchingDownscaleFactor: vi.fn(),
	setAlgolithmVersion: vi.fn(),
	setFeatureAngles: vi.fn(),
	setAdc: vi.fn(),
	setAdcModel: vi.fn(),
	setToleranceDistance: vi.fn(),
	setGrouping: vi.fn(),
	setDistance: vi.fn(),
	setAbnormality: vi.fn(),
	setWidth: vi.fn(),
	setHeight: vi.fn(),
	setGrayscale: vi.fn(),
	setGrayscaleDiff: vi.fn(),
	setClippingFov: vi.fn(),
	setLayerFilter: vi.fn(),
	setSegSensitivity: vi.fn(),
	setLayerEnabled: vi.fn(),
	setLayerCoverage: vi.fn(),
	setLayerOverlap: vi.fn(),
};
const useSetInspectionParamSpy = vi.spyOn(
	useSetInspectionParamForSpy,
	"useSetInspectionParam",
);

// カスタムフックから別カスタムフックを読んだ場合にそちらのfetch関数がモックできないので
// ここでテスト用のstateを保持するだけのものを用意
// designLayer初期値は引数で指定
const useImportedParamMock = (
	initDesignLayers?: FlatDesignLayer[],
): UseImportedParam => {
	const [designLayers, setDesignLayers] = useState<FlatDesignLayer[]>(
		initDesignLayers ?? [],
	);
	return {
		...defaultImportedParamReturnValue,
		designLayers,
		setDesignLayers,
	};
};

describe("useDesignLayers", () => {
	beforeEach(() => {
		useSetInspectionParamSpy.mockReturnValue(
			defaultSetInspectionParamReturnValue,
		);
	});
	afterEach(() => {
		cleanup();
		vi.resetAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	const renderDesignLayersHook = (): RenderHookResult<
		UseDesignLayers,
		unknown
	> =>
		renderHook(() => useDesignLayers(), {
			wrapper: Provider,
		});

	test("designLayersの初期値確認", () => {
		useImportedParamSpy.mockReturnValue(defaultImportedParamReturnValue);
		const { result } = renderDesignLayersHook();
		expect(result.current.designLayers).toStrictEqual([]);
	});
	test("deletableLayerIDの初期値確認", () => {
		useImportedParamSpy.mockReturnValue(defaultImportedParamReturnValue);
		const { result } = renderDesignLayersHook();
		expect(result.current.deletableLayerID).toBe(false);
	});
	test("addableLayerNoの初期値確認", () => {
		useImportedParamSpy.mockReturnValue(defaultImportedParamReturnValue);
		const { result } = renderDesignLayersHook();
		expect(result.current.addableLayerNo).toBe(false);
	});
	test("deletableLayerNoの初期値確認", () => {
		useImportedParamSpy.mockReturnValue(defaultImportedParamReturnValue);
		const { result } = renderDesignLayersHook();
		expect(result.current.deletableLayerNo).toBe(false);
	});

	test("setSelectedRowの正常確認", async () => {
		useImportedParamSpy.mockReturnValue({
			...defaultImportedParamReturnValue,
			designLayers: testDesignLayers,
		});
		const { result } = renderDesignLayersHook();
		// 3行目のLayerIDを選択
		result.current.setSelectedRow(2);
		await waitFor(() => {
			expect(result.current.deletableLayerID).toBe(true);
		});
		await waitFor(() => {
			expect(result.current.addableLayerNo).toBe(true);
		});
		await waitFor(() => {
			expect(result.current.deletableLayerNo).toBe(false);
		});
		// 2行目のLayerNoを選択
		result.current.setSelectedRow(1);
		await waitFor(() => {
			expect(result.current.deletableLayerID).toBe(true);
		});
		await waitFor(() => {
			expect(result.current.addableLayerNo).toBe(true);
		});
		await waitFor(() => {
			expect(result.current.deletableLayerNo).toBe(true);
		});
	});
	test("setSelectedRowの異常確認", async () => {
		useImportedParamSpy.mockReturnValue(defaultImportedParamReturnValue);
		const { result } = renderDesignLayersHook();
		// 範囲外の行を選択
		result.current.setSelectedRow(1);
		await waitFor(() => {
			expect(result.current.deletableLayerID).toBe(false);
		});
	});

	test("addLayerの確認 空Layer", async () => {
		useImportedParamSpy.mockImplementation(() => useImportedParamMock());
		// LayerID が空なので、 1番目に新規LayerIDを追加
		const expectDesignLayers = [
			{
				id: 1,
				layerID: 1,
				type: "Target" as LayerType,
				tone: "Clear" as ToneType,
				process: "Normal" as ProcessType,
				layerNo: 0,
				dataType: 0,
				filterDilationX: 0,
				filterDilationY: 0,
			},
		];
		const { result } = renderDesignLayersHook();
		result.current.addLayer();
		expect(useImportedParamSpy).toBeCalled();
		await waitFor(() => {
			expect(result.current.designLayers).toStrictEqual(expectDesignLayers);
		});
	});

	test("addLayerの確認 Layerあり + LayerID行未選択", async () => {
		useImportedParamSpy.mockImplementation(() =>
			useImportedParamMock(testDesignLayers),
		);
		// LayerID 未選択なので、 末尾に新規LayerIDを挿入
		const expectDesignLayers = testDesignLayers.concat({
			id: 3,
			layerID: 3,
			type: "Target" as LayerType,
			tone: "Clear" as ToneType,
			process: "Normal" as ProcessType,
			layerNo: 0,
			dataType: 0,
			filterDilationX: 0,
			filterDilationY: 0,
		});
		const { result } = renderDesignLayersHook();
		result.current.addLayer();
		expect(useImportedParamSpy).toBeCalled();
		await waitFor(() => {
			expect(result.current.designLayers).toStrictEqual(expectDesignLayers);
		});
	});

	test("addLayerの確認 Layerあり + LayerID行未選択 + LayerIDの抜けあり", async () => {
		// 3番目の LayerIDを5にする
		const designLayers = [
			testDesignLayers[0],
			testDesignLayers[1],
			{ ...testDesignLayers[2], layerID: 5 },
		];
		useImportedParamSpy.mockImplementation(() =>
			useImportedParamMock(designLayers),
		);
		// LayerID 未選択なので、 末尾に新規LayerIDを挿入
		const expectDesignLayers = designLayers.concat({
			id: 3,
			layerID: 6,
			type: "Target" as LayerType,
			tone: "Clear" as ToneType,
			process: "Normal" as ProcessType,
			layerNo: 0,
			dataType: 0,
			filterDilationX: 0,
			filterDilationY: 0,
		});
		const { result } = renderDesignLayersHook();
		result.current.addLayer();
		expect(useImportedParamSpy).toBeCalled();
		await waitFor(() => {
			expect(result.current.designLayers).toStrictEqual(expectDesignLayers);
		});
	});

	test("addLayerの確認 Layerあり + LayerID行選択(LayerNoあり)", async () => {
		useImportedParamSpy.mockImplementation(() =>
			useImportedParamMock(testDesignLayers),
		);
		// 選択中LayerID の次にコピーしたLayerIDを挿入
		const expectDesignLayers = [...testDesignLayers];
		expectDesignLayers.splice(2, 0, {
			id: 3,
			layerID: testDesignLayers[0].layerID,
			type: testDesignLayers[0].type,
			tone: testDesignLayers[0].tone,
			process: testDesignLayers[0].process,
			layerNo: testDesignLayers[0].layerNo,
			dataType: testDesignLayers[0].dataType,
			filterDilationX: testDesignLayers[0].filterDilationX,
			filterDilationY: testDesignLayers[0].filterDilationY,
		});
		const { result } = renderDesignLayersHook();
		// 1行目を選択
		result.current.setSelectedRow(0);
		await waitFor(() => {
			expect(result.current.deletableLayerID).toBe(true);
		});
		result.current.addLayer();
		expect(useImportedParamSpy).toBeCalled();
		await waitFor(() => {
			expect(result.current.designLayers).toStrictEqual(expectDesignLayers);
		});
	});
	test("addLayerの確認 Layerあり + LayerNo行選択", async () => {
		useImportedParamSpy.mockImplementation(() =>
			useImportedParamMock(testDesignLayers),
		);
		// 選択中LayerID の次にコピーしたLayerIDを挿入
		const expectDesignLayers = [...testDesignLayers];
		expectDesignLayers.splice(2, 0, {
			id: 3,
			layerID: testDesignLayers[0].layerID,
			type: testDesignLayers[0].type,
			tone: testDesignLayers[0].tone,
			process: testDesignLayers[0].process,
			layerNo: testDesignLayers[0].layerNo,
			dataType: testDesignLayers[0].dataType,
			filterDilationX: testDesignLayers[0].filterDilationX,
			filterDilationY: testDesignLayers[0].filterDilationY,
		});
		const { result } = renderDesignLayersHook();
		// 2行目のLayerNoを選択
		result.current.setSelectedRow(1);
		await waitFor(() => {
			expect(result.current.deletableLayerID).toBe(true);
		});
		result.current.addLayer();
		expect(useImportedParamSpy).toBeCalled();
		await waitFor(() => {
			expect(result.current.designLayers).toStrictEqual(expectDesignLayers);
		});
	});

	test("addLayerNoの確認 LayerID未選択", async () => {
		useImportedParamSpy.mockImplementation(() =>
			useImportedParamMock(testDesignLayers),
		);
		const { result } = renderDesignLayersHook();
		result.current.addLayerNo();
		expect(useImportedParamSpy).toBeCalled();
		// 初期値のまま変化なし
		await waitFor(() => {
			expect(result.current.designLayers).toStrictEqual(testDesignLayers);
		});
	});
	test("addLayerNoの確認 LayerID選択", async () => {
		useImportedParamSpy.mockImplementation(() =>
			useImportedParamMock(testDesignLayers),
		);
		// 選択中LayerID のLayerNoの最後にコピーしたLayerIDを挿入
		const expectDesignLayers = [...testDesignLayers];
		expectDesignLayers.splice(2, 0, {
			id: 3,
			layerNo: testDesignLayers[1].layerNo,
			dataType: testDesignLayers[1].dataType,
			parentID: testDesignLayers[0].id,
			filterDilationX: testDesignLayers[1].filterDilationX,
			filterDilationY: testDesignLayers[1].filterDilationY,
		});
		const { result } = renderDesignLayersHook();
		// 1行目のLayerIDを選択
		result.current.setSelectedRow(0);
		await waitFor(() => {
			expect(result.current.deletableLayerID).toBe(true);
		});
		result.current.addLayerNo();
		expect(useImportedParamSpy).toBeCalled();
		await waitFor(() => {
			expect(result.current.designLayers).toStrictEqual(expectDesignLayers);
		});
	});
	test("addLayerNoの確認 LayerNo選択", async () => {
		useImportedParamSpy.mockImplementation(() =>
			useImportedParamMock(testDesignLayers),
		);
		// 選択中LayerID のLayerNoの最後にコピーしたLayerIDを挿入
		const expectDesignLayers = [...testDesignLayers];
		expectDesignLayers.splice(2, 0, {
			id: 3,
			layerNo: testDesignLayers[1].layerNo,
			dataType: testDesignLayers[1].dataType,
			parentID: testDesignLayers[0].id,
			filterDilationX: testDesignLayers[1].filterDilationX,
			filterDilationY: testDesignLayers[1].filterDilationY,
		});
		const { result } = renderDesignLayersHook();
		// 2行目のLayerNoを選択
		result.current.setSelectedRow(1);
		await waitFor(() => {
			expect(result.current.deletableLayerID).toBe(true);
		});
		result.current.addLayerNo();
		expect(useImportedParamSpy).toBeCalled();
		await waitFor(() => {
			expect(result.current.designLayers).toStrictEqual(expectDesignLayers);
		});
	});

	test("removeLayer LayerID未選択", async () => {
		useImportedParamSpy.mockImplementation(() =>
			useImportedParamMock(testDesignLayers),
		);
		const { result } = renderDesignLayersHook();
		result.current.removeLayer();
		expect(useImportedParamSpy).toBeCalled();
		// 初期値のまま変化なし
		await waitFor(() => {
			expect(result.current.designLayers).toStrictEqual(testDesignLayers);
		});
	});
	test("removeLayer LayerID選択", async () => {
		useImportedParamSpy.mockImplementation(() =>
			useImportedParamMock(testDesignLayers),
		);
		// 選択中LayerID 関連を削除(3行目だけ残る)
		const expectDesignLayers = [testDesignLayers[2]];
		const { result } = renderDesignLayersHook();
		// 1行目のLayerIDを選択
		result.current.setSelectedRow(0);
		await waitFor(() => {
			expect(result.current.deletableLayerID).toBe(true);
		});
		result.current.removeLayer();
		expect(useImportedParamSpy).toBeCalled();
		expect(useSetInspectionParamSpy).toBeCalled();
		await waitFor(() => {
			expect(result.current.designLayers).toStrictEqual(expectDesignLayers);
		});
	});
	test("removeLayer LayerNo選択", async () => {
		useImportedParamSpy.mockImplementation(() =>
			useImportedParamMock(testDesignLayers),
		);
		// 選択中LayerNo の親LayerID 関連を削除(3行目だけ残る)
		const expectDesignLayers = [testDesignLayers[2]];
		const { result } = renderDesignLayersHook();
		// 2行目のLayerNoを選択
		result.current.setSelectedRow(1);
		await waitFor(() => {
			expect(result.current.deletableLayerID).toBe(true);
		});
		result.current.removeLayer();
		expect(useImportedParamSpy).toBeCalled();
		expect(useSetInspectionParamSpy).toBeCalled();
		await waitFor(() => {
			expect(result.current.designLayers).toStrictEqual(expectDesignLayers);
		});
	});

	test("removeLayerNo LayerNo未選択", async () => {
		useImportedParamSpy.mockImplementation(() =>
			useImportedParamMock(testDesignLayers),
		);
		const { result } = renderDesignLayersHook();
		result.current.removeLayerNo();
		expect(useImportedParamSpy).toBeCalled();
		expect(useSetInspectionParamSpy).toBeCalled();
		// 初期値のまま変化なし
		await waitFor(() => {
			expect(result.current.designLayers).toStrictEqual(testDesignLayers);
		});
	});
	test("removeLayerNo LayerID選択", async () => {
		useImportedParamSpy.mockImplementation(() =>
			useImportedParamMock(testDesignLayers),
		);
		const { result } = renderDesignLayersHook();
		// 1行目のLayerIDを選択
		result.current.setSelectedRow(0);
		await waitFor(() => {
			expect(result.current.deletableLayerID).toBe(true);
		});
		result.current.removeLayerNo();
		expect(useImportedParamSpy).toBeCalled();
		// 初期値のまま変化なし
		await waitFor(() => {
			expect(result.current.designLayers).toStrictEqual(testDesignLayers);
		});
	});
	test("removeLayerNo LayerNo選択", async () => {
		useImportedParamSpy.mockImplementation(() =>
			useImportedParamMock(testDesignLayers),
		);
		// 選択中LayerNo が削除される
		const expectDesignLayers = [testDesignLayers[0], testDesignLayers[2]];

		const { result } = renderDesignLayersHook();
		// 2行目のLayerNoを選択
		result.current.setSelectedRow(1);
		await waitFor(() => {
			expect(result.current.deletableLayerID).toBe(true);
		});
		result.current.removeLayerNo();
		expect(useImportedParamSpy).toBeCalled();
		await waitFor(() => {
			expect(result.current.designLayers).toStrictEqual(expectDesignLayers);
		});
	});

	test("updateRow 更新なし", async () => {
		useImportedParamSpy.mockImplementation(() =>
			useImportedParamMock(testDesignLayers),
		);
		const { result } = renderDesignLayersHook();
		// １行目のLayerID を更新なしで呼び出す
		result.current.updateRow(testDesignLayers[0], testDesignLayers[0]);
		expect(useImportedParamSpy).toBeCalled();
		// 初期値のまま変化なし
		await waitFor(() => {
			expect(result.current.designLayers).toStrictEqual(testDesignLayers);
		});
	});
	test("updateRow LayerID更新", async () => {
		useImportedParamSpy.mockImplementation(() =>
			useImportedParamMock(testDesignLayers),
		);
		const { result } = renderDesignLayersHook();
		// １行目のLayerID のLayerID と toneを更新
		const newLayerID = {
			...testDesignLayers[0],
			layerID: 10,
			tone: "Dark" as ToneType,
		};
		const expectDesignLayers = [
			newLayerID,
			testDesignLayers[1],
			testDesignLayers[2],
		];
		result.current.updateRow(newLayerID, testDesignLayers[0]);
		expect(useImportedParamSpy).toBeCalled();
		expect(useSetInspectionParamSpy).toBeCalled();
		await waitFor(() => {
			expect(result.current.designLayers).toStrictEqual(expectDesignLayers);
		});
	});
	test("updateRow LayerNo更新", async () => {
		useImportedParamSpy.mockImplementation(() =>
			useImportedParamMock(testDesignLayers),
		);
		const { result } = renderDesignLayersHook();
		// 2行目のLayerNo を更新
		const newLayerNo = { ...testDesignLayers[1], layerNo: 2, dataType: 2 };
		const expectDesignLayers = [
			testDesignLayers[0],
			newLayerNo,
			testDesignLayers[2],
		];
		result.current.updateRow(newLayerNo, testDesignLayers[1]);
		expect(useImportedParamSpy).toBeCalled();
		expect(useSetInspectionParamSpy).toBeCalled();
		await waitFor(() => {
			expect(result.current.designLayers).toStrictEqual(expectDesignLayers);
		});
	});
});
