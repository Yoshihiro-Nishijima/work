import type { GridFilterModel } from "@mui/x-data-grid-pro";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import * as getRangedDefectsInfo from "features/defect-list/api/getRangedDefectsInfo";
import type { Viewport } from "pixi-viewport";
import { Point } from "pixi.js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import * as useDefect from "~/features/defect-list/hooks/useDefect";
import type { RangedDefectInfo } from "~/features/defect-list/types";
import * as useChipMapInfo from "~/features/integrated-viewer-map/hooks/useChipMapInfo";
import { useMapDefectsInfo } from "~/features/integrated-viewer-map/hooks/useMapDefectsInfo";
import * as useMapInfo from "~/features/integrated-viewer-map/hooks/useMapInfo";
import { mapNotificationSetterAtom } from "~/features/integrated-viewer-map/hooks/useMapNotification";
import { idwSelector } from "~/features/map/hooks/useIdw";
import type { Idw } from "~/features/map/types";
import { resultNameAtom } from "~/features/misc/hooks/useResultName";
import { useViewportAtom } from "~/features/training-mode/hooks/useViewport";
import * as extractApiErrorModule from "~/lib/extractApiErrorMessage";

const resultNameAtomSpy = vi.spyOn(resultNameAtom, "read");
const resultName = "test-result";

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
				mfovno: 1,
				sfovno: 1,
				coordX: 100,
				coordY: 100,
			},
			{
				defectId: 2,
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

const getRangedDefectsInfoSpy = vi.spyOn(
	getRangedDefectsInfo,
	"getRangedDefectsInfo",
);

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
			expect(getRangedDefectsInfoSpy).not.toBeCalled();
		});
	});

	test("resultNameが未設定の場合、APIが呼ばれずundefinedが返ること", async () => {
		resultNameAtomSpy.mockReturnValue("");
		idwSelectorSpy.mockResolvedValue(testDataIdw);

		const { result } = renderHook(() => useMapDefectsInfo(false), { wrapper });

		await waitFor(
			() => {
				expect(getRangedDefectsInfoSpy).not.toBeCalled();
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
				expect(getRangedDefectsInfoSpy).not.toBeCalled();
				expect(result.current.defectQuadTree).toBeUndefined();
			},
			{ timeout: 2000 },
		);
	});

	test("表示範囲に基づいてタイル単位でDefectを取得しQuadTreeが構築されること", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		idwSelectorSpy.mockResolvedValue(testDataIdw);
		getRangedDefectsInfoSpy.mockResolvedValue(mockRangedDefectInfoData);

		const { result } = renderHook(() => useMapDefectsInfo(false), { wrapper });

		await waitFor(
			() => {
				// APIが呼ばれたことを確認
				expect(getRangedDefectsInfoSpy).toBeCalled();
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
		getRangedDefectsInfoSpy.mockResolvedValue(mockRangedDefectInfoData);
		filterQuerySelectorSpy.mockReturnValue(dummyFilterQuery);

		renderHook(() => useMapDefectsInfo(false), { wrapper });

		await waitFor(
			() => {
				expect(getRangedDefectsInfoSpy).toBeCalledWith(
					expect.objectContaining({
						filterQuery: dummyFilterQuery,
					}),
					expect.anything(),
				);
			},
			{ timeout: 2000 },
		);
	});

	test("タイル座標からChip座標とChip内座標が正しく計算されること", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		idwSelectorSpy.mockResolvedValue(testDataIdw);
		getRangedDefectsInfoSpy.mockResolvedValue(mockRangedDefectInfoData);

		// scaleLv=9の場合、NUM_OF_TILES_PER_CHIP[9]=1
		// displayViewAreaが(0,0)-(20000000,20000000)なので、タイル(0,0)の1タイルが対象
		renderHook(() => useMapDefectsInfo(false), { wrapper });

		await waitFor(
			() => {
				expect(getRangedDefectsInfoSpy).toBeCalled();

				// 最初の呼び出しでchip座標とchip内座標が正しく計算されていることを確認
				const firstCall = getRangedDefectsInfoSpy.mock.calls[0][0];
				expect(firstCall.resultName).toBe(resultName);
				expect(firstCall.chipX).toBe(-7);
				expect(firstCall.chipY).toBe(7);
				expect(firstCall.minCoordX).toBe(0);
				expect(firstCall.maxCoordX).toBe(20000000);
				expect(firstCall.minCoordY).toBe(0);
				expect(firstCall.maxCoordY).toBe(20000000);
				// scaleLv(9) + 1 (scale=50 > SCALE_LEVELS[9]=20)
				expect(firstCall.rank).toBe(10);
			},
			{ timeout: 2000 },
		);
	});

	test("小数ChipPitchのときchip内座標がfloor/ceilで丸められること", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		getRangedDefectsInfoSpy.mockResolvedValue(mockRangedDefectInfoData);

		// scaleLv = 5 (scale=600 > 500), NUM_OF_TILES_PER_CHIP[5] = 8
		scaleAtomSpy.mockReturnValue(600);
		useMapInfoSpy.mockReturnValue({
			scale: 600,
			setScale: vi.fn(),
			displayViewArea: {
				leftTopPoint: new Point(0, 0),
				rightBottomPoint: new Point(2499999, 2499999),
			},
			setMapDisplayPoint: vi.fn(),
			mFovDrawInfoForSFovMap: new Map(),
			updateDrawMFovPointInfos: vi.fn(),
		});

		idwSelectorSpy.mockResolvedValue({
			...testDataIdw,
			chipPitch: {
				x: 20000000.5,
				y: 20000000.5,
			},
		});

		renderHook(() => useMapDefectsInfo(false), { wrapper });

		await waitFor(
			() => {
				expect(getRangedDefectsInfoSpy).toBeCalled();
				const firstCall = getRangedDefectsInfoSpy.mock.calls[0][0];
				expect(firstCall.minCoordX).toBe(0);
				expect(firstCall.maxCoordX).toBe(2500001);
				expect(firstCall.minCoordY).toBe(17500000);
				expect(firstCall.maxCoordY).toBe(20000001);
				expect(firstCall.rank).toBe(6);
			},
			{ timeout: 2000 },
		);
	});

	test("表示範囲外の場合、Defect取得が実行されないこと", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		idwSelectorSpy.mockResolvedValue(testDataIdw);

		// 表示範囲を同じ点にする（範囲なし）
		useMapInfoSpy.mockReturnValue({
			scale: 50,
			setScale: vi.fn(),
			displayViewArea: {
				leftTopPoint: new Point(100, 100),
				rightBottomPoint: new Point(100, 100), // 同じ座標
			},
			setMapDisplayPoint: vi.fn(),
			mFovDrawInfoForSFovMap: new Map(),
			updateDrawMFovPointInfos: vi.fn(),
		});

		const { result } = renderHook(() => useMapDefectsInfo(false), { wrapper });

		await waitFor(
			() => {
				expect(getRangedDefectsInfoSpy).not.toBeCalled();
				expect(result.current.defectQuadTree).toBeUndefined();
			},
			{ timeout: 2000 },
		);
	});

	test("DefectがないタイルはemptyTileKeysに記録されること", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		idwSelectorSpy.mockResolvedValue(testDataIdw);
		// 空配列を返す = Defectなし
		getRangedDefectsInfoSpy.mockResolvedValue([]);

		const { result } = renderHook(() => useMapDefectsInfo(false), { wrapper });

		await waitFor(
			() => {
				expect(getRangedDefectsInfoSpy).toBeCalled();
				// QuadTreeは作られるが空
				expect(result.current.defectQuadTree).toBeDefined();
				expect(result.current.defectQuadTree?.isEmpty()).toBe(true);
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
		getRangedDefectsInfoSpy.mockRejectedValue(timeoutError);

		renderHook(() => useMapDefectsInfo(false), { wrapper });

		await waitFor(
			() => {
				expect(getRangedDefectsInfoSpy).toBeCalled();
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
		getRangedDefectsInfoSpy.mockRejectedValue(abortError);

		renderHook(() => useMapDefectsInfo(false), { wrapper });

		await waitFor(
			() => {
				expect(getRangedDefectsInfoSpy).toBeCalled();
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
