import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import * as useChipMapInfo from "~/features/integrated-viewer-map/hooks/useChipMapInfo";
import * as useMapInfo from "~/features/integrated-viewer-map/hooks/useMapInfo";
import { chipMFovsAtom } from "~/features/integrated-viewer-map/hooks/useMapMFovs";

import {
	useMapSFovs,
	useSFovListOfDisplayedMFovAtAllTime,
} from "~/features/integrated-viewer-map/hooks/useMapSFovs";
import type { Filter } from "~/features/job-manager-info/types";
import * as getChipDefects from "~/features/map/api/getChipDefects";
import * as useIdw from "~/features/map/hooks/useIdw";
import type { Idw } from "~/features/map/types";
import * as useResultName from "~/features/misc/hooks/useResultName";
import { toPagingQueryParam } from "~/features/misc/types/pagingQueryParam";
import * as getFov from "~/features/s-fov-list/api/getFov";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const getFovSpy = vi.spyOn(getFov, "getFov");
const getChipDefectsSpy = vi.spyOn(getChipDefects, "getChipDefects");
const useIdwSpy = vi.spyOn(useIdw, "useIdw");
const useResultNameSpy = vi.spyOn(useResultName, "useResultName");
const chipMFovsAtomSpy = vi.spyOn(chipMFovsAtom, "read");
const useMapInfoSpy = vi.spyOn(useMapInfo, "useMapInfo");
const useMapDisplaySpy = vi.spyOn(useMapInfo, "useMapDisplay");
const isSFovThumbnailDisplayLevelSpy = vi.spyOn(
	useMapInfo,
	"isSFovThumbnailDisplayLevel",
);
const useChipMapInfoSpy = vi.spyOn(useChipMapInfo, "useChipMapInfo");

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

const expectIdw: Idw = {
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
const testCalcDrawChipIndex = (worldPoint: Point, chipSize: number): Point => {
	return new Point(
		Math.floor(worldPoint.x / chipSize),
		Math.floor(worldPoint.y / chipSize),
	);
};

// idw座標を描画用の座標に変換
const testToDrawChipPoint = (
	pixelSizeX: number,
	pixelSizeY: number,
	fovPoint: Point,
): Point => {
	const scaleX = pixelSizeX / expectIdw.chipPitch.x;
	const scaleY = pixelSizeY / expectIdw.chipPitch.y;

	// X座標計算 Pixel変換座標
	const x = fovPoint.x * scaleX;
	// Y座標計算 Pixel変換座標
	const y = fovPoint.y * scaleY;

	return new Point(x, y);
};

const testDataFovs = {
	total: 2,
	fovs: [
		{
			imageid: 1,
			mfovno: 1,
			sfovno: 1,
			areano: 1,
			seqno: 1,
			indexX: 0,
			indexY: 0,
			coordX: 1000,
			coordY: 2000,
			offsetX: 100,
			offsetY: 100,
			defectNum: 1,
		},
		{
			imageid: 2,
			mfovno: 1,
			sfovno: 2,
			areano: 1,
			seqno: 1,
			indexX: 0,
			indexY: 0,
			coordX: 1002,
			coordY: 2002,
			offsetX: 102,
			offsetY: 102,
			defectNum: 2,
		},
	],
};

const testAdditionalDisplayDataFovs = {
	total: 2,
	fovs: [
		{
			imageid: 41,
			mfovno: 4,
			sfovno: 1,
			areano: 1,
			seqno: 1,
			indexX: 0,
			indexY: 0,
			coordX: 1000,
			coordY: 2000,
			offsetX: 100,
			offsetY: 100,
			defectNum: 1,
		},
		{
			imageid: 42,
			mfovno: 4,
			sfovno: 2,
			areano: 1,
			seqno: 1,
			indexX: 0,
			indexY: 0,
			coordX: 1002,
			coordY: 2002,
			offsetX: 102,
			offsetY: 102,
			defectNum: 2,
		},
	],
};

const expectDisplayedAllFovs = [
	{
		imageid: 1,
		mfovno: 1,
		sfovno: 1,
		areano: 1,
		seqno: 1,
		indexX: 0,
		indexY: 0,
		coordX: 1000,
		coordY: 2000,
		offsetX: 100,
		offsetY: 100,
		defectNum: 1,
	},
	{
		imageid: 2,
		mfovno: 1,
		sfovno: 2,
		areano: 1,
		seqno: 1,
		indexX: 0,
		indexY: 0,
		coordX: 1002,
		coordY: 2002,
		offsetX: 102,
		offsetY: 102,
		defectNum: 2,
	},
	{
		imageid: 41,
		mfovno: 4,
		sfovno: 1,
		areano: 1,
		seqno: 1,
		indexX: 0,
		indexY: 0,
		coordX: 1000,
		coordY: 2000,
		offsetX: 100,
		offsetY: 100,
		defectNum: 1,
	},
	{
		imageid: 42,
		mfovno: 4,
		sfovno: 2,
		areano: 1,
		seqno: 1,
		indexX: 0,
		indexY: 0,
		coordX: 1002,
		coordY: 2002,
		offsetX: 102,
		offsetY: 102,
		defectNum: 2,
	},
];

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
const testChipDefects = [
	{
		defectNum: 1,
		indexX: 1,
		indexY: 1,
	},
];

const testUseResultName = {
	resultName: "target",
	toolData: "",
	setResultName: vi.fn(),
};

const testToIdwChipIndex = (drawChipIndex: Point): Point => {
	// 描画上のChip座標をIDW上Chip座標に変換
	return new Point(
		drawChipIndex.x - testDataIdw.mapOrigin.x,
		testDataIdw.chipArray.y - 1 - drawChipIndex.y - testDataIdw.mapOrigin.y,
	);
};

describe("useMapSFovs", () => {
	beforeEach(() => {
		useResultNameSpy.mockReturnValue(testUseResultName);
		getFovSpy.mockResolvedValue(testDataFovs);
		getChipDefectsSpy.mockResolvedValue(testChipDefects);
		useIdwSpy.mockReturnValue({
			idw: testDataIdw,
			toIdwChipIndex: testToIdwChipIndex,
			toDrawChipIndex: vi.fn(),
			calcDrawChipIndex: testCalcDrawChipIndex,
			toDrawChipPoint: testToDrawChipPoint,
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useMapInfoSpy.mockReturnValue(testUseMapInfo);
		chipMFovsAtomSpy.mockReturnValue([]);
		useMapDisplaySpy.mockReturnValue({
			displayCenterPoint: new Point(),
			enableMoveSelectedObjPoint: false,
			moveSelectedObjPoint: vi.fn(),
			setDisplayCenterPoint: vi.fn(),
		});
		isSFovThumbnailDisplayLevelSpy.mockReturnValue(true);
		useChipMapInfoSpy.mockReturnValue({
			chipMapInfo: {
				pixelSizeX: 1000,
				pixelSizeY: 1000,
				chipArrayCountX: 15,
				chipArrayCountY: 15,
				chipExist: testDataIdw.chipExist,
				scaleX: 1,
				scaleY: 1,
			},
		});
	});
	afterEach(() => {
		vi.resetAllMocks();
		cleanup();
	});

	test("初期値確認", async () => {
		const { result } = renderHook(
			() => {
				const {
					sFovListOfDisplayedMFovAtAllTime:
						sFovListOfDisplayedMFovAtAllTimeForRead,
				} = useSFovListOfDisplayedMFovAtAllTime();
				return { ...useMapSFovs(), sFovListOfDisplayedMFovAtAllTimeForRead };
			},
			{ wrapper },
		);
		await waitFor(() => {
			expect(result.current.sFovListOfDisplayedMFovAtThatMoment).toStrictEqual(
				[],
			);
			expect(result.current.drawMFovNos).toStrictEqual([]);
			expect(result.current.sFovListOfDisplayedMFovAtAllTime).toStrictEqual([]);
			expect(
				result.current.sFovListOfDisplayedMFovAtAllTimeForRead,
			).toStrictEqual([]);
		});
	});

	test("setter確認", async () => {
		const drawMfovNos = [1, 2];
		const reDrawMfovNos = [2, 3];

		const { result, rerender } = renderHook(() => useMapSFovs(), { wrapper });

		await waitFor(() => {
			result.current.setDrawMFovNos(drawMfovNos);
			rerender();
			expect(result.current.drawMFovNos).toStrictEqual(drawMfovNos);
		});

		await waitFor(() => {
			result.current.setDrawMFovNos(reDrawMfovNos);
			rerender();
			expect(result.current.drawMFovNos).toStrictEqual(reDrawMfovNos);
		});
	});

	test("resultNameが空の場合、初期値となること", async () => {
		useResultNameSpy.mockReturnValue({ ...testUseResultName, resultName: "" });
		const { result } = renderHook(() => useMapSFovs(), { wrapper });
		await waitFor(() => {
			expect(result.current.sFovListOfDisplayedMFovAtThatMoment).toStrictEqual(
				[],
			);
		});
		expect(result.current.drawMFovNos).toStrictEqual([]);
	});
	test("sFovサムネイル表示レベルではない場合、初期値となること", async () => {
		isSFovThumbnailDisplayLevelSpy.mockReturnValue(false);
		const { result } = renderHook(
			() => {
				const {
					sFovListOfDisplayedMFovAtAllTime:
						sFovListOfDisplayedMFovAtAllTimeForRead,
				} = useSFovListOfDisplayedMFovAtAllTime();
				return { ...useMapSFovs(), sFovListOfDisplayedMFovAtAllTimeForRead };
			},
			{ wrapper },
		);
		await waitFor(() => {
			expect(result.current.sFovListOfDisplayedMFovAtThatMoment).toStrictEqual(
				[],
			);
			expect(result.current.sFovListOfDisplayedMFovAtAllTime).toStrictEqual([]);
			expect(
				result.current.sFovListOfDisplayedMFovAtAllTimeForRead,
			).toStrictEqual([]);
		});
	});
	test("drawSFovThumbnailChipIndexListが空の(表示領域が無い)場合、初期値となること", async () => {
		const displayViewPoint = {
			leftTopPoint: new Point(0, 0),
			rightBottomPoint: new Point(0, 0),
		};
		useMapInfoSpy.mockReturnValue({
			...testUseMapInfo,
			displayViewArea: displayViewPoint,
		});
		const { result } = renderHook(
			() => {
				const {
					sFovListOfDisplayedMFovAtAllTime:
						sFovListOfDisplayedMFovAtAllTimeForRead,
				} = useSFovListOfDisplayedMFovAtAllTime();
				return { ...useMapSFovs(), sFovListOfDisplayedMFovAtAllTimeForRead };
			},
			{ wrapper },
		);
		await waitFor(() => {
			expect(result.current.sFovListOfDisplayedMFovAtThatMoment).toStrictEqual(
				[],
			);
			expect(result.current.sFovListOfDisplayedMFovAtAllTime).toStrictEqual([]);
			expect(
				result.current.sFovListOfDisplayedMFovAtAllTimeForRead,
			).toStrictEqual([]);
		});
	});
	test("表示用域内に表示済みmfovが存在しない場合、APIが呼ばれないこと", async () => {
		const testDrawMFovNos: number[] = [];

		const { result, rerender } = renderHook(
			() => {
				const {
					sFovListOfDisplayedMFovAtAllTime:
						sFovListOfDisplayedMFovAtAllTimeForRead,
				} = useSFovListOfDisplayedMFovAtAllTime();
				return { ...useMapSFovs(), sFovListOfDisplayedMFovAtAllTimeForRead };
			},
			{ wrapper },
		);

		await waitFor(() => {
			result.current.setDrawMFovNos(testDrawMFovNos);
			rerender();
			expect(result.current.drawMFovNos).toStrictEqual(testDrawMFovNos);
		});
		await waitFor(() => {
			expect(getFovSpy).not.toBeCalled();
			expect(result.current.sFovListOfDisplayedMFovAtThatMoment).toStrictEqual(
				[],
			);
			expect(result.current.sFovListOfDisplayedMFovAtAllTime).toStrictEqual([]);
			expect(
				result.current.sFovListOfDisplayedMFovAtAllTimeForRead,
			).toStrictEqual([]);
		});
	});

	test("表示用域内に表示済みmfovが存在する場合、APIが呼ばれ、取得値が設定されること", async () => {
		const testDrawMFovNos = [1, 2, 3];
		const filter: Filter = {
			items: [
				{ field: "mfovno", operator: "=", value: 1 },
				{ field: "mfovno", operator: "=", value: 2 },
				{ field: "mfovno", operator: "=", value: 3 },
			],
			logicOperator: "or",
		};
		const actualQuery = toPagingQueryParam(undefined, [], filter);

		const { result, rerender } = renderHook(
			() => {
				const {
					sFovListOfDisplayedMFovAtAllTime:
						sFovListOfDisplayedMFovAtAllTimeForRead,
				} = useSFovListOfDisplayedMFovAtAllTime();
				return { ...useMapSFovs(), sFovListOfDisplayedMFovAtAllTimeForRead };
			},
			{ wrapper },
		);

		await waitFor(() => {
			result.current.setDrawMFovNos(testDrawMFovNos);
			rerender();
			expect(result.current.drawMFovNos).toStrictEqual(testDrawMFovNos);
		});
		await waitFor(() => {
			expect(getFovSpy).toBeCalledWith(
				testUseResultName.resultName,
				actualQuery,
				new AbortController().signal,
			);
			expect(result.current.sFovListOfDisplayedMFovAtThatMoment).toStrictEqual(
				testDataFovs.fovs,
			);
			expect(result.current.sFovListOfDisplayedMFovAtAllTime).toStrictEqual(
				testDataFovs.fovs,
			);
			expect(
				result.current.sFovListOfDisplayedMFovAtAllTimeForRead,
			).toStrictEqual(testDataFovs.fovs);
		});

		// mFovNo=4追加表示
		const testAdditionalDisplayDrawMFovNos = [4];
		await waitFor(() => {
			getFovSpy.mockResolvedValue(testAdditionalDisplayDataFovs);
		});
		await waitFor(() => {
			result.current.setDrawMFovNos(testAdditionalDisplayDrawMFovNos);
			rerender();
			expect(result.current.drawMFovNos).toStrictEqual(
				testAdditionalDisplayDrawMFovNos,
			);
		});
		await waitFor(() => {
			expect(getFovSpy).toBeCalledWith(
				testUseResultName.resultName,
				actualQuery,
				new AbortController().signal,
			);
			expect(result.current.sFovListOfDisplayedMFovAtThatMoment).toStrictEqual(
				testAdditionalDisplayDataFovs.fovs,
			);
			expect(result.current.sFovListOfDisplayedMFovAtAllTime).toStrictEqual(
				expectDisplayedAllFovs,
			);
			expect(
				result.current.sFovListOfDisplayedMFovAtAllTimeForRead,
			).toStrictEqual(expectDisplayedAllFovs);
		});
	});

	test("enableMfovUpdateがTrueの場合、mFov描画情報が更新されること", async () => {
		// chipMFovsAtomに表示対象のchipMFovデータを設定
		const testChipMFovs = [
			{
				chipIndex: new Point(0, 0),
				mFovList: [
					{
						mfovNo: 100,
						mfovX: 5000000,
						mfovY: 5000000,
						areaNo: 1,
						defectNum: 10,
					},
					{
						mfovNo: 101,
						mfovX: 6000000,
						mfovY: 6000000,
						areaNo: 1,
						defectNum: 5,
					},
				],
			},
		];
		chipMFovsAtomSpy.mockReturnValue(testChipMFovs);

		// displayCenterPointを設定してenableMfovUpdateをTrueにする
		useMapDisplaySpy.mockReturnValue({
			displayCenterPoint: new Point(5000, 5000),
			enableMoveSelectedObjPoint: false,
			moveSelectedObjPoint: vi.fn(),
			setDisplayCenterPoint: vi.fn(),
		});

		// displayViewAreaを適切に設定
		const testDisplayViewArea = {
			leftTopPoint: new Point(0, 0),
			rightBottomPoint: new Point(10000, 10000),
		};
		useMapInfoSpy.mockReturnValue({
			...testUseMapInfo,
			displayViewArea: testDisplayViewArea,
		});

		// toDrawChipIndexとgetMFovPixSizeのモックを追加
		const mockToDrawChipIndex = vi.fn((chipIndex: Point) => chipIndex);
		const mockGetMFovPixSize = vi.fn(() => new Point(1000, 1000));

		useIdwSpy.mockReturnValue({
			idw: testDataIdw,
			toIdwChipIndex: testToIdwChipIndex,
			toDrawChipIndex: mockToDrawChipIndex,
			calcDrawChipIndex: testCalcDrawChipIndex,
			toDrawChipPoint: testToDrawChipPoint,
			getMFovPixSize: mockGetMFovPixSize,
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});

		renderHook(() => useMapSFovs(), { wrapper });

		// useEffectが実行されるまで待機
		await waitFor(
			() => {
				expect(testUseMapInfo.updateDrawMFovPointInfos).toHaveBeenCalled();
			},
			{ timeout: 3000 },
		);

		// updateDrawMFovPointInfosが正しい引数で呼ばれたことを確認
		expect(testUseMapInfo.updateDrawMFovPointInfos).toHaveBeenCalledWith(
			expect.any(Map),
		);

		// 呼び出し時の引数を取得して検証
		const callArgs = testUseMapInfo.updateDrawMFovPointInfos.mock
			.calls[0][0] as Map<number, unknown>;
		expect(callArgs.size).toBeGreaterThan(0);
		expect(callArgs.has(100) || callArgs.has(101)).toBe(true);
	});

	test("enableMfovUpdateがTrueでも、すでに描画済みのmfovはスキップされること", async () => {
		// chipMFovsAtomに表示対象のchipMFovデータを設定
		const testChipMFovs = [
			{
				chipIndex: new Point(0, 0),
				mFovList: [
					{
						mfovNo: 200,
						mfovX: 5000000,
						mfovY: 5000000,
						areaNo: 1,
						defectNum: 3,
					},
				],
			},
		];
		chipMFovsAtomSpy.mockReturnValue(testChipMFovs);

		// displayCenterPointを設定してenableMfovUpdateをTrueにする
		useMapDisplaySpy.mockReturnValue({
			displayCenterPoint: new Point(5000, 5000),
			enableMoveSelectedObjPoint: false,
			moveSelectedObjPoint: vi.fn(),
			setDisplayCenterPoint: vi.fn(),
		});

		// displayViewAreaを適切に設定
		const testDisplayViewArea = {
			leftTopPoint: new Point(0, 0),
			rightBottomPoint: new Point(10000, 10000),
		};
		const mockUpdateDrawMFovPointInfos = vi.fn();
		useMapInfoSpy.mockReturnValue({
			...testUseMapInfo,
			displayViewArea: testDisplayViewArea,
			updateDrawMFovPointInfos: mockUpdateDrawMFovPointInfos,
		});

		// toDrawChipIndexとgetMFovPixSizeのモックを追加
		const mockToDrawChipIndex = vi.fn((chipIndex: Point) => chipIndex);
		const mockGetMFovPixSize = vi.fn(() => new Point(1000, 1000));

		useIdwSpy.mockReturnValue({
			idw: testDataIdw,
			toIdwChipIndex: testToIdwChipIndex,
			toDrawChipIndex: mockToDrawChipIndex,
			calcDrawChipIndex: testCalcDrawChipIndex,
			toDrawChipPoint: testToDrawChipPoint,
			getMFovPixSize: mockGetMFovPixSize,
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});

		const { rerender } = renderHook(() => useMapSFovs(), { wrapper });

		// 最初の描画が完了するまで待機
		await waitFor(
			() => {
				expect(mockUpdateDrawMFovPointInfos).toHaveBeenCalled();
			},
			{ timeout: 3000 },
		);

		const firstCallCount = mockUpdateDrawMFovPointInfos.mock.calls.length;

		// 同じchipMFovsで再レンダリング
		rerender();

		// 少し待機してから確認
		await new Promise((resolve) => setTimeout(resolve, 100));

		// 2回目の呼び出しは発生しないことを確認（すでに描画済みのためスキップされる）
		expect(mockUpdateDrawMFovPointInfos.mock.calls.length).toBe(firstCallCount);
	});
});
