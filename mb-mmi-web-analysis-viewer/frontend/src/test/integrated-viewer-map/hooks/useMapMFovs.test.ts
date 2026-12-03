import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import * as useChipMapInfo from "~/features/integrated-viewer-map/hooks/useChipMapInfo";
import * as useMapInfo from "~/features/integrated-viewer-map/hooks/useMapInfo";
import {
	chipMFovsAtom,
	useMapMFovs,
} from "~/features/integrated-viewer-map/hooks/useMapMFovs";
import * as getMFov from "~/features/map/api/getMFov";
import * as useIdw from "~/features/map/hooks/useIdw";
import type { Idw } from "~/features/map/types";
import { resultNameAtom } from "~/features/misc/hooks/useResultName";

const resultNameAtomSpy = vi.spyOn(resultNameAtom, "read");
const resultName = "test-result";

const useMapInfoSpy = vi.spyOn(useMapInfo, "useMapInfo");
const testUseMapInfo = {
	scale: 0,
	setScale: vi.fn(),
	displayViewArea: {
		leftTopPoint: new Point(0, 0),
		rightBottomPoint: new Point(1, 1),
	},
	setMapDisplayPoint: vi.fn(),
	mFovDrawInfoForSFovMap: new Map(),
	updateDrawMFovPointInfos: vi.fn(),
};

const isMFovHexDisplayLevelSpy = vi.spyOn(useMapInfo, "isMFovHexDisplayLevel");

const useIdwSpy = vi.spyOn(useIdw, "useIdw");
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
// world座標を描画上のChip座標に変換
const calcDrawChipIndex = (worldPoint: Point, chipSize: number): Point => {
	return new Point(
		Math.floor(worldPoint.x / chipSize),
		Math.floor(worldPoint.y / chipSize),
	);
};

const toIdwChipIndex = (drawChipIndex: Point): Point => {
	// 描画上のChip座標をIDW上Chip座標に変換
	return new Point(
		drawChipIndex.x - testDataIdw.mapOrigin.x,
		testDataIdw.chipArray.y - 1 - drawChipIndex.y - testDataIdw.mapOrigin.y,
	);
};
const idwObj = {
	idw: testDataIdw,
	toIdwChipIndex,
	toDrawChipIndex: vi.fn(),
	calcDrawChipIndex,
	toDrawChipPoint: vi.fn(),
	getMFovPixSize: vi.fn(),
	getSFovPixSize: vi.fn(),
	getSFovSize: vi.fn(),
};

const useChipMapInfoSpy = vi.spyOn(useChipMapInfo, "useChipMapInfo");
useChipMapInfoSpy.mockReturnValue({
	chipMapInfo: {
		pixelSizeX: 100,
		pixelSizeY: 100,
		chipArrayCountX: 0,
		chipArrayCountY: 0,
		chipExist: [],
		scaleX: 0,
		scaleY: 0,
	},
});

const getMFovSpy = vi.spyOn(getMFov, "getMFov");
const expectedMFovList = [
	{
		mfovNo: 1,
		areaNo: 2,
		mfovX: 3,
		mfovY: 4,
		defectNum: 5,
	},
	{
		mfovNo: 2,
		areaNo: 3,
		mfovX: 4,
		mfovY: 5,
		defectNum: 6,
	},
];
getMFovSpy.mockResolvedValue(expectedMFovList);

describe("useMapMFovs", () => {
	afterEach(() => {
		vi.clearAllMocks();

		resultNameAtomSpy.mockReset();
		useMapInfoSpy.mockReset();
		isMFovHexDisplayLevelSpy.mockReset();
		useIdwSpy.mockReset();

		cleanup();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("mFovHex表示レベルではない場合、初期値となること", () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		useMapInfoSpy.mockReturnValue(testUseMapInfo);
		isMFovHexDisplayLevelSpy.mockReturnValue(false);
		useIdwSpy.mockReturnValue(idwObj);

		const { result } = renderHook(() => useMapMFovs(), { wrapper });
		expect(result.current.mapMFovs).toStrictEqual([]);
	});

	test("resultNameが空の場合、初期値となること", () => {
		resultNameAtomSpy.mockReturnValue("");
		useMapInfoSpy.mockReturnValue(testUseMapInfo);
		isMFovHexDisplayLevelSpy.mockReturnValue(false);
		useIdwSpy.mockReturnValue(idwObj);

		const { result } = renderHook(() => useMapMFovs(), { wrapper });
		expect(result.current.mapMFovs).toStrictEqual([]);
	});

	test("displayViewAreaが未設定の場合、初期値となること", () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		useMapInfoSpy.mockReturnValue({
			...testUseMapInfo,
			displayViewArea: {
				leftTopPoint: new Point(),
				rightBottomPoint: new Point(),
			},
		});
		isMFovHexDisplayLevelSpy.mockReturnValue(true);
		useIdwSpy.mockReturnValue(idwObj);

		const { result } = renderHook(() => useMapMFovs(), { wrapper });
		expect(result.current.mapMFovs).toStrictEqual([]);
	});

	test("APIが実行されmapMFovsに設定されること", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		useMapInfoSpy.mockReturnValue(testUseMapInfo);
		isMFovHexDisplayLevelSpy.mockReturnValue(true);
		useIdwSpy.mockReturnValue(idwObj);
		const controller = new AbortController();
		const param = {
			resultName,
			chipIndex: new Point(-7, 7),
		};

		const { result } = renderHook(() => useMapMFovs(), { wrapper });
		await waitFor(() => {
			expect(getMFovSpy).toBeCalledWith(param, controller.signal);
			expect(result.current.mapMFovs).toStrictEqual([
				{
					chipIndex: param.chipIndex,
					mFovList: expectedMFovList,
				},
			]);
		});
	});

	test("既に取得済みChipの場合はAPI実行対象外", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		useMapInfoSpy.mockReturnValue(testUseMapInfo);
		isMFovHexDisplayLevelSpy.mockReturnValue(true);
		useIdwSpy.mockReturnValue(idwObj);

		const chipMFovsAtomSpy = vi.spyOn(chipMFovsAtom, "read");
		const testChipMfovs = [
			{
				chipIndex: new Point(-7, 7),
				mFovList: [],
			},
		];
		chipMFovsAtomSpy.mockReturnValue(testChipMfovs);

		const { result } = renderHook(() => useMapMFovs(), { wrapper });

		await waitFor(() => {
			expect(getMFovSpy).not.toBeCalled();
			expect(result.current.mapMFovs).toStrictEqual(testChipMfovs);
		});
	});
});
