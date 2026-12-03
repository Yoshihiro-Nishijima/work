import type { GridFilterModel } from "@mui/x-data-grid-pro";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import type { Viewport } from "pixi-viewport";
import { Point } from "pixi.js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import * as getChipDefectsInfo from "~/features/defect-list/api/getChipDefectsInfo";
import { createIndependentProvider } from "~/utils/asyncProviderWrapper";

import * as useDefect from "~/features/defect-list/hooks/useDefect";
import type { RangedDefectInfo } from "~/features/defect-list/types";
import * as useChipMapInfo from "~/features/integrated-viewer-map/hooks/useChipMapInfo";
import { useMapDefectsInfo } from "~/features/integrated-viewer-map/hooks/useMapDefectsInfo";
import * as useMapInfo from "~/features/integrated-viewer-map/hooks/useMapInfo";
import { mapNotificationSetterAtom } from "~/features/integrated-viewer-map/hooks/useMapNotification";
import * as mapHooks from "~/features/map/hooks";
import { idwSelector } from "~/features/map/hooks/useIdw";
import type { Idw } from "~/features/map/types";
import { resultNameAtom } from "~/features/misc/hooks/useResultName";
import { useViewportAtom } from "~/features/training-mode/hooks/useViewport";
import * as extractApiErrorModule from "~/lib/extractApiErrorMessage";

const resultNameAtomSpy = vi.spyOn(resultNameAtom, "read");
const resultName = "test-result";
const wrapper = createIndependentProvider();

const idwSelectorSpy = vi.spyOn(idwSelector, "read");
const testDataIdw: Idw = {
	waferSize: 300000000,
	chipArray: {
		x: 15,
		y: 15,
	},
	chipPitch: {
		x: 20000000,
		y: 20000000,
	},
	mapOffset: {
		x: 0,
		y: 0,
	},
	mapOrigin: {
		x: 7,
		y: 7,
	},
	chipExist: [
		"1",
		"000111111111000",
		"001111111111100",
		"011111111111110",
		"011111111111110",
		"111111111111111",
		"111111111111111",
		"111111111111111",
		"111111111111111",
		"111111111111111",
		"011111111111110",
		"011111111111110",
		"001111111111100",
		"000111111111000",
		"000001111100000",
	],
	inspectionArea: [
		{
			no: 1,
			chips: [new Point(0, 0)],
			coordinate: [3110214, 7646036, 3600000, 7900000],
			pixSize: 2,
			mFOVSize: {
				x: 132080,
				y: 114209,
			},
			sFOVSize: {
				x: 1000,
				y: 1000,
			},
		},
	],
};

const useChipMapInfoSpy = vi.spyOn(useChipMapInfo, "useChipMapInfo");

const scaleAtomSpy = vi.spyOn(useMapInfo.scaleAtom, "read");

const useMapInfoSpy = vi.spyOn(useMapInfo, "useMapInfo");

const mockRangedDefectInfoData: RangedDefectInfo[] = [
	{
		indexX: 0,
		indexY: 0,
		defects: [
			{
				defectId: 1,
				defectClass: 0,
				mfovno: 1,
				sfovno: 1,
				coordX: 100,
				coordY: 100,
			},
			{
				defectId: 2,
				defectClass: 0,
				mfovno: 1,
				sfovno: 1,
				coordX: 200,
				coordY: 200,
			},
		],
	},
];

const filterQuerySelectorSpy = vi.spyOn(useDefect.filterQuerySelector, "read");
const dummyFilter: GridFilterModel = {
	items: [
		{
			field: "abnormality",
			operator: ">=",
			value: 6,
		},
	],
};
const dummyFilterQuery = `filter=${encodeURIComponent(JSON.stringify(dummyFilter))}`;

const getChipDefectsInfoSpy = vi.spyOn(
	getChipDefectsInfo,
	"getChipDefectsInfo",
);
const useChipDefectsSpy = vi.spyOn(mapHooks, "useChipDefects");

const useViewportAtomSpy = vi.spyOn(useViewportAtom, "read");
const mockViewport = {
	worldWidth: 300000000,
	worldHeight: 300000000,
} as Viewport;

const mapNotificationSetterAtomSpy = vi.spyOn(
	mapNotificationSetterAtom,
	"write",
);

const extractApiErrorInfoSpy = vi.spyOn(
	extractApiErrorModule,
	"extractApiErrorInfo",
);

describe("useMapDefectsInfo", () => {
	beforeEach(() => {
		getChipDefectsInfoSpy.mockReset();
		getChipDefectsInfoSpy.mockResolvedValue(mockRangedDefectInfoData);
		useChipDefectsSpy.mockReturnValue({
			chipColorMap: new Map(),
			enableChipSet: new Set(["0,0"]),
		});

		// 各テストで共通のデフォルトモック設定
		useChipMapInfoSpy.mockReturnValue({
			chipMapInfo: {
				pixelSizeX: 20000000,
				pixelSizeY: 20000000,
				chipArrayCountX: 15,
				chipArrayCountY: 15,
				chipExist: testDataIdw.chipExist,
				scaleX: 1,
				scaleY: 1,
			},
		});

		// scaleLv = 9 (scale=50 > SCALE_LEVELS[9]=20, NUM_OF_TILES_PER_CHIP[9] = 1)
		scaleAtomSpy.mockReturnValue(50);

		useMapInfoSpy.mockReturnValue({
			scale: 50,
			setScale: vi.fn(),
			displayViewArea: {
				leftTopPoint: new Point(0, 0),
				// 1chip分の領域
				rightBottomPoint: new Point(20000000, 20000000),
			},
			setMapDisplayPoint: vi.fn(),
			mFovDrawInfoForSFovMap: new Map(),
			updateDrawMFovPointInfos: vi.fn(),
		});

		useViewportAtomSpy.mockReturnValue(mockViewport);
		filterQuerySelectorSpy.mockReturnValue(undefined);
	});

	afterEach(() => {
		vi.clearAllMocks();
		cleanup();
	});

	test("disabled=trueの場合、初期値がundefinedで返ること", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		idwSelectorSpy.mockResolvedValue(testDataIdw);

		const { result } = renderHook(() => useMapDefectsInfo(true), { wrapper });

		// disabled=trueなので何も実行されない
		expect(result.current.defectQuadTree).toBeUndefined();
		await waitFor(() => {
			expect(getChipDefectsInfoSpy).not.toBeCalled();
		});
	});

	test("resultNameが未設定の場合、APIが呼ばれずundefinedが返ること", async () => {
		resultNameAtomSpy.mockReturnValue("");
		idwSelectorSpy.mockResolvedValue(testDataIdw);

		const { result } = renderHook(() => useMapDefectsInfo(false), { wrapper });

		await waitFor(
			() => {
				expect(getChipDefectsInfoSpy).not.toBeCalled();
				expect(result.current.defectQuadTree).toBeUndefined();
			},
			{ timeout: 2000 },
		);
	});

	test("idwが未設定の場合、APIが呼ばれずundefinedが返ること", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		idwSelectorSpy.mockResolvedValue(undefined);

		const { result } = renderHook(() => useMapDefectsInfo(false), { wrapper });

		await waitFor(
			() => {
				expect(getChipDefectsInfoSpy).not.toBeCalled();
				expect(result.current.defectQuadTree).toBeUndefined();
			},
			{ timeout: 2000 },
		);
	});

	test("有効なChipごとにDefectを取得しQuadTreeが構築されること", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		idwSelectorSpy.mockResolvedValue(testDataIdw);

		const { result } = renderHook(() => useMapDefectsInfo(false), { wrapper });

		await waitFor(
			() => {
				// APIが呼ばれたことを確認
				expect(getChipDefectsInfoSpy).toBeCalled();
				// QuadTreeが構築されたことを確認
				expect(result.current.defectQuadTree).toBeDefined();
				expect(result.current.defectQuadTree?.isEmpty()).toBe(false);
			},
			{ timeout: 2000 },
		);
	});

	test("フィルタクエリがAPIパラメータに含まれること", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		idwSelectorSpy.mockResolvedValue(testDataIdw);
		filterQuerySelectorSpy.mockReturnValue(dummyFilterQuery);

		renderHook(() => useMapDefectsInfo(false), { wrapper });

		await waitFor(
			() => {
				expect(getChipDefectsInfoSpy).toBeCalledWith(
					expect.objectContaining({
						filterQuery: dummyFilterQuery,
					}),
					expect.anything(),
				);
			},
			{ timeout: 2000 },
		);
	});

	test("Canvas Chip座標がIDW Chip座標に変換されること", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		idwSelectorSpy.mockResolvedValue(testDataIdw);

		renderHook(() => useMapDefectsInfo(false), { wrapper });

		await waitFor(
			() => {
				expect(getChipDefectsInfoSpy).toHaveBeenCalledWith(
					{
						resultName,
						chips: [{ chipX: -7, chipY: 7 }],
						filterQuery: undefined,
					},
					expect.any(AbortSignal),
				);
			},
			{ timeout: 2000 },
		);
	});

	test("複数Chip要求と各ChipのDefect結果が保持されること", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		idwSelectorSpy.mockResolvedValue(testDataIdw);
		useChipDefectsSpy.mockReturnValue({
			chipColorMap: new Map(),
			enableChipSet: new Set(["2,3", "4,5"]),
		});
		getChipDefectsInfoSpy.mockResolvedValueOnce([
			{
				indexX: -5,
				indexY: 4,
				defects: [
					{
						defectId: 3,
						defectClass: 1,
						mfovno: 1,
						sfovno: 1,
						coordX: 100,
						coordY: 200,
					},
				],
			},
			{
				indexX: -3,
				indexY: 2,
				defects: [
					{
						defectId: 4,
						defectClass: 2,
						mfovno: 1,
						sfovno: 1,
						coordX: 300,
						coordY: 400,
					},
				],
			},
		]);

		const { result } = renderHook(() => useMapDefectsInfo(false), { wrapper });

		await waitFor(
			() => {
				expect(getChipDefectsInfoSpy).toHaveBeenCalledTimes(1);
				const request = getChipDefectsInfoSpy.mock.calls[0]?.[0];
				expect(request?.resultName).toBe(resultName);
				expect(request?.filterQuery).toBeUndefined();
				expect(request?.chips).toHaveLength(2);
				expect(request?.chips).toEqual(
					expect.arrayContaining([
						{ chipX: -5, chipY: 4 },
						{ chipX: -3, chipY: 2 },
					]),
				);
				expect(getChipDefectsInfoSpy.mock.calls[0]?.[1]).toBeInstanceOf(
					AbortSignal,
				);

				const defects = result.current.defectQuadTree?.getAllDefects();
				expect(defects).toHaveLength(2);
				expect(defects).toEqual(
					expect.arrayContaining([
						expect.objectContaining({
							defectId: 3,
							defectClass: 1,
							x: 40_000_100,
							y: 79_999_800,
						}),
						expect.objectContaining({
							defectId: 4,
							defectClass: 2,
							x: 80_000_300,
							y: 119_999_600,
						}),
					]),
				);
			},
			{ timeout: 2000 },
		);
	});

	test("有効なChipがない場合、Defect取得が実行されないこと", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		idwSelectorSpy.mockResolvedValue(testDataIdw);
		useChipDefectsSpy.mockReturnValue({
			chipColorMap: new Map(),
			enableChipSet: new Set(),
		});

		const { result } = renderHook(() => useMapDefectsInfo(false), { wrapper });

		await waitFor(
			() => {
				expect(getChipDefectsInfoSpy).not.toBeCalled();
				expect(result.current.defectQuadTree).toBeUndefined();
			},
			{ timeout: 2000 },
		);
	});

	test("API呼び出しがタイムアウトした場合、mapNotificationSetterAtomにエラーメッセージが設定されること", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		idwSelectorSpy.mockResolvedValue(testDataIdw);

		// extractApiErrorInfoがtimeout=trueを返すようにモック
		extractApiErrorInfoSpy.mockResolvedValue({
			timeout: true,
			aborted: false,
			status: undefined,
			message: "Request timeout",
		});

		// タイムアウトエラーをシミュレート
		const timeoutError = new Error("Request timeout");
		timeoutError.name = "TimeoutError";
		getChipDefectsInfoSpy.mockRejectedValue(timeoutError);

		renderHook(() => useMapDefectsInfo(false), { wrapper });

		await waitFor(
			() => {
				expect(getChipDefectsInfoSpy).toBeCalled();
				// タイムアウト時のエラーメッセージが設定されることを確認
				expect(mapNotificationSetterAtomSpy).toBeCalledWith(
					expect.anything(),
					expect.anything(),
					"Defects is too large and has timed out. Please review the conditions.",
				);
			},
			{ timeout: 2000 },
		);
	});

	test("API呼び出しがabortされた場合、エラーメッセージは設定されないこと", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		idwSelectorSpy.mockResolvedValue(testDataIdw);

		// extractApiErrorInfoがaborted=trueを返すようにモック
		extractApiErrorInfoSpy.mockResolvedValue({
			timeout: false,
			aborted: true,
			status: undefined,
			message: "The operation was aborted",
		});

		// abortエラーをシミュレート
		const abortError = new Error("The operation was aborted");
		abortError.name = "AbortError";
		getChipDefectsInfoSpy.mockRejectedValue(abortError);

		renderHook(() => useMapDefectsInfo(false), { wrapper });

		await waitFor(
			() => {
				expect(getChipDefectsInfoSpy).toBeCalled();
				// abortの場合はエラーメッセージが設定されない
				expect(mapNotificationSetterAtomSpy).not.toBeCalledWith(
					expect.anything(),
					expect.anything(),
					expect.stringContaining("timeout"),
				);
			},
			{ timeout: 2000 },
		);
	});
});
