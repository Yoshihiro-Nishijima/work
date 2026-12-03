import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import type { InspectionAreaDrawParam } from "~/features/integrated-viewer-map/types";

import * as getIdw from "~/features/map/api/getIdw";
import {
	idwSelector,
	useIdw,
	useInspectionAreas,
} from "~/features/map/hooks/useIdw";
import { resultsRecordSelector } from "~/features/misc/hooks/useResultName";
import type { ResultsRecord } from "~/features/misc/types";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const DEF_MFOV: Point = new Point(44, 44);
const DEF_SFOV: Point = new Point(4, 4);

const expectIdw = {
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
		"000001111100000",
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
		{
			no: 2,
			chips: [new Point(0, 1)],
			coordinate: [1000000, 2000000, 3000000, 4000000],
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

const expectInspectionAreaDrawParams: InspectionAreaDrawParam[] = [
	{
		areaNo: expectIdw.inspectionArea[0].no,
		drawChipIndex: new Point(7, 7),
		idwCoordinateMinX: expectIdw.inspectionArea[0].coordinate[0],
		idwCoordinateMinY: expectIdw.inspectionArea[0].coordinate[1],
		idwCoordinateMaxX: expectIdw.inspectionArea[0].coordinate[2],
		idwCoordinateMaxY: expectIdw.inspectionArea[0].coordinate[3],
	},
	{
		areaNo: expectIdw.inspectionArea[1].no,
		drawChipIndex: new Point(7, 6),
		idwCoordinateMinX: expectIdw.inspectionArea[1].coordinate[0],
		idwCoordinateMinY: expectIdw.inspectionArea[1].coordinate[1],
		idwCoordinateMaxX: expectIdw.inspectionArea[1].coordinate[2],
		idwCoordinateMaxY: expectIdw.inspectionArea[1].coordinate[3],
	},
];

const idwNoArea = {
	waferSize: expectIdw.waferSize,
	chipArray: expectIdw.chipArray,
	chipPitch: expectIdw.chipPitch,
	mapOffset: expectIdw.mapOffset,
	mapOrigin: expectIdw.mapOrigin,
	chipExist: expectIdw.chipExist,
	inspectionArea: [],
};
const getIdwSpy = vi.spyOn(getIdw, "getIdw");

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
const resultsRecordSelectorSpy = vi.spyOn(resultsRecordSelector, "read");
const resultsRecord: ResultsRecord = {
	toolData: "toolData",
	class: "result",
	defectCount: 10,
	defectDensity: 10,
};

describe("useIdw", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		getIdwSpy.mockReset();
		resultsRecordSelectorSpy.mockReset();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("初期値がセットされること", async () => {
		const { result } = renderHook(() => useIdw(), {
			wrapper,
		});
		await waitFor(() => {
			expect(result.current.idw).toStrictEqual(undefined);
		});
	});

	test("toIdwChipIndex idwがnullの場合、引数を返す", async () => {
		resultsRecordSelectorSpy.mockReturnValue(
			Promise.resolve({ ...resultsRecord, toolData: "" }),
		);
		const param: Point = new Point(1, 1);
		const { result } = renderHook(() => useIdw(), {
			wrapper,
		});

		await waitFor(() => {
			// idwがnullの場合はパラメータと同じ値がかえること
			expect(result.current.toIdwChipIndex(param)).toStrictEqual(param);
		});
	});

	test("toIdwChipIndex idwがnull以外の場合、IDWに則したChip座標を返却する", async () => {
		resultsRecordSelectorSpy.mockResolvedValue(resultsRecord);
		getIdwSpy.mockResolvedValue(expectIdw);
		const param: Point = new Point(1, 1);
		const expectedConvertValue = new Point(
			param.x - expectIdw.mapOrigin.x,
			expectIdw.chipArray.y - 1 - param.y - expectIdw.mapOrigin.y,
		);
		const { result } = renderHook(() => useIdw(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.idw).toStrictEqual(expectIdw);
			// idwがnullでない場合は計算された値がかえること
			expect(result.current.toIdwChipIndex(param)).toStrictEqual(
				expectedConvertValue,
			);
		});
	});

	test("toDrawChipIndex idwがnullの場合、引数を返す", async () => {
		resultsRecordSelectorSpy.mockReturnValue(
			Promise.resolve({ ...resultsRecord, toolData: "" }),
		);
		const param: Point = new Point(1, 1);
		const { result } = renderHook(() => useIdw(), {
			wrapper,
		});

		await waitFor(() => {
			// idwがnullの場合はパラメータと同じ値がかえること
			expect(result.current.toDrawChipIndex(param)).toStrictEqual(param);
		});
	});

	test("toDrawChipIndex idwがnull以外の場合、描画上のChip座標を返却する", async () => {
		resultsRecordSelectorSpy.mockResolvedValue(resultsRecord);
		getIdwSpy.mockResolvedValue(expectIdw);
		const param: Point = new Point(1, 1);
		const expectedConvertValue = new Point(
			param.x + expectIdw.mapOrigin.x,
			expectIdw.chipArray.y - 1 - param.y - expectIdw.mapOrigin.y,
		);
		const { result } = renderHook(() => useIdw(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.idw).toStrictEqual(expectIdw);
			// idwがnullでない場合は計算された値がかえること
			expect(result.current.toDrawChipIndex(param)).toStrictEqual(
				expectedConvertValue,
			);
		});
	});

	test("calcDrawChipIndex idwがnullの場合、引数worldPointを返す", async () => {
		resultsRecordSelectorSpy.mockReturnValue(
			Promise.resolve({ ...resultsRecord, toolData: "" }),
		);
		const worldPoint = new Point(400, 400);
		const chipSizeX = 445;
		const chipSizeY = 890;
		const { result } = renderHook(() => useIdw(), {
			wrapper,
		});

		await waitFor(() => {
			// idwがnullの場合はworldPointと同じ値がかえること
			expect(
				result.current.calcDrawChipIndex(worldPoint, chipSizeX, chipSizeY),
			).toStrictEqual(worldPoint);
		});
	});

	test("calcDrawChipIndex idwがnull以外の場合、描画座標を使用した描画上のChip座標を返却する", async () => {
		resultsRecordSelectorSpy.mockResolvedValue(resultsRecord);
		getIdwSpy.mockResolvedValue(expectIdw);
		const worldPoint = new Point(400, 400);
		const chipSizeX = 445;
		const chipSizeY = 890;
		const expectedConvertValue = new Point(
			Math.floor(worldPoint.x / chipSizeX),
			Math.floor(worldPoint.y / chipSizeY),
		);
		const { result } = renderHook(() => useIdw(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.idw).toStrictEqual(expectIdw);
			// idwがnullでない場合は計算された値がかえること
			expect(
				result.current.calcDrawChipIndex(worldPoint, chipSizeX, chipSizeY),
			).toStrictEqual(expectedConvertValue);
		});
	});

	test("toDrawChipPoint idwがnullの場合、引数fovPointを返す", async () => {
		resultsRecordSelectorSpy.mockReturnValue(
			Promise.resolve({ ...resultsRecord, toolData: "" }),
		);
		const testPixelSizeX = 445;
		const testPixelSizeY = 890;
		const fovPoint = new Point(400, 400);
		const { result } = renderHook(() => useIdw(), {
			wrapper,
		});

		await waitFor(() => {
			// idwがnullの場合はfovPointと同じ値がかえること
			expect(
				result.current.toDrawChipPoint(
					testPixelSizeX,
					testPixelSizeY,
					fovPoint,
				),
			).toStrictEqual(fovPoint);
		});
	});

	test("toDrawChipPoint idwがnull以外の場合、IDW座標を使用した描画座標を返却する", async () => {
		resultsRecordSelectorSpy.mockResolvedValue(resultsRecord);
		getIdwSpy.mockResolvedValue(expectIdw);
		const testPixelSizeX = 445;
		const testPixelSizeY = 890;
		const fovPoint = new Point(400, 400);
		const expectedConvertValue = testToDrawChipPoint(
			testPixelSizeX,
			testPixelSizeY,
			fovPoint,
		);
		const { result } = renderHook(() => useIdw(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.idw).toStrictEqual(expectIdw);
			// idwがnullでない場合は計算された値がかえること
			expect(
				result.current.toDrawChipPoint(
					testPixelSizeX,
					testPixelSizeY,
					fovPoint,
				),
			).toStrictEqual(expectedConvertValue);
		});
	});

	test("getMFovPixSize idwがnullの場合、default値を返す", async () => {
		resultsRecordSelectorSpy.mockReturnValue(
			Promise.resolve({ ...resultsRecord, toolData: "" }),
		);
		const param: Point = new Point(1, 1);
		const { result } = renderHook(() => useIdw(), {
			wrapper,
		});

		await waitFor(() => {
			// idwがnullの場合はdefault値がかえること
			expect(
				result.current.getMFovPixSize(expectIdw.inspectionArea[0].no, param),
			).toStrictEqual(DEF_MFOV);
		});
	});

	test("getMFovPixSize idwのinspectionAreaが空の場合、default値を返す", async () => {
		resultsRecordSelectorSpy.mockResolvedValue(resultsRecord);
		getIdwSpy.mockResolvedValue(idwNoArea);
		const param: Point = new Point(1, 1);
		const { result } = renderHook(() => useIdw(), {
			wrapper,
		});

		await waitFor(() => {
			// idwがnullの場合はdefault値がかえること
			expect(
				result.current.getMFovPixSize(expectIdw.inspectionArea[0].no, param),
			).toStrictEqual(DEF_MFOV);
		});
	});

	test("getMFovPixSize 引数pointに合致するデータが取得出来なかった場合、default値を返す", async () => {
		resultsRecordSelectorSpy.mockResolvedValue(resultsRecord);
		getIdwSpy.mockResolvedValue(expectIdw);
		const param: Point = new Point(1, 1);
		const { result } = renderHook(() => useIdw(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.getMFovPixSize(3, param)).toStrictEqual(DEF_MFOV);
			expect(result.current.idw).toStrictEqual(expectIdw);
			expect(result.current.idw?.inspectionArea).toEqual(
				expectIdw.inspectionArea,
			);
		});
	});

	test("getMFOVPixSize 引数pointに合致するデータが取得出来た場合、MFOVのPixelサイズを返す", async () => {
		resultsRecordSelectorSpy.mockResolvedValue(resultsRecord);
		getIdwSpy.mockResolvedValue(expectIdw);
		const param: Point = new Point(1, 1);
		const expectedValue = new Point(
			param.x *
				(expectIdw.inspectionArea[0].mFOVSize.x / expectIdw.chipPitch.x),
			param.y *
				(expectIdw.inspectionArea[0].mFOVSize.y / expectIdw.chipPitch.y),
		);
		const { result } = renderHook(() => useIdw(), {
			wrapper,
		});

		await waitFor(() => {
			expect(
				result.current.getMFovPixSize(expectIdw.inspectionArea[0].no, param),
			).toStrictEqual(expectedValue);
			expect(result.current.idw).toStrictEqual(expectIdw);
			expect(result.current.idw?.inspectionArea).toEqual(
				expectIdw.inspectionArea,
			);
		});
	});

	test("getSFovPixSize idwがnullの場合、default値を返す", async () => {
		resultsRecordSelectorSpy.mockReturnValue(
			Promise.resolve({ ...resultsRecord, toolData: "" }),
		);
		const param: Point = new Point(1, 1);
		const { result } = renderHook(() => useIdw(), {
			wrapper,
		});

		await waitFor(() => {
			expect(
				result.current.getSFovPixSize(expectIdw.inspectionArea[0].no, param),
			).toStrictEqual(DEF_SFOV);
		});
	});

	test("getSFovPixSize idwのinspectionAreaが空の場合、default値を返す", async () => {
		resultsRecordSelectorSpy.mockResolvedValue(resultsRecord);
		getIdwSpy.mockResolvedValue(idwNoArea);
		const param: Point = new Point(1, 1);
		const { result } = renderHook(() => useIdw(), {
			wrapper,
		});

		await waitFor(() => {
			expect(
				result.current.getSFovPixSize(expectIdw.inspectionArea[0].no, param),
			).toStrictEqual(DEF_SFOV);
		});
	});

	test("getSFovPixSize 引数pointに合致するデータが取得出来なかった場合、default値を返す", async () => {
		resultsRecordSelectorSpy.mockResolvedValue(resultsRecord);
		getIdwSpy.mockResolvedValue(expectIdw);
		const param: Point = new Point(1, 1);
		const { result } = renderHook(() => useIdw(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.getSFovPixSize(3, param)).toStrictEqual(DEF_SFOV);
		});
	});

	test("getSFOVPixSize 引数pointに合致するデータが取得出来た場合、SFOVのPixelサイズを返す", async () => {
		resultsRecordSelectorSpy.mockResolvedValue(resultsRecord);
		getIdwSpy.mockResolvedValue(expectIdw);
		const param: Point = new Point(1, 1);
		const expectedValue = new Point(
			param.x *
				(expectIdw.inspectionArea[0].sFOVSize.x / expectIdw.chipPitch.x),
			param.y *
				(expectIdw.inspectionArea[0].sFOVSize.y / expectIdw.chipPitch.y),
		);
		const { result } = renderHook(() => useIdw(), {
			wrapper,
		});

		await waitFor(() => {
			expect(
				result.current.getSFovPixSize(expectIdw.inspectionArea[0].no, param),
			).toStrictEqual(expectedValue);
		});
	});

	test("getSFovSize idwがnullの場合、undefinedを返す", async () => {
		resultsRecordSelectorSpy.mockReturnValue(
			Promise.resolve({ ...resultsRecord, toolData: "" }),
		);
		const { result } = renderHook(() => useIdw(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.getSFovSize(0, 1)).toBeUndefined();
			expect(result.current.idw).toBeUndefined();
		});
	});

	test("getSFovSize idwのinspectionAreaが空の場合、undefinedを返す", async () => {
		resultsRecordSelectorSpy.mockResolvedValue(resultsRecord);
		getIdwSpy.mockResolvedValue(idwNoArea);
		const { result } = renderHook(() => useIdw(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.getSFovSize(0, 1)).toBeUndefined();
			expect(result.current.idw).toStrictEqual(idwNoArea);
			expect(result.current.idw?.inspectionArea).toEqual([]);
		});
	});

	test("getSFovSize 引数に合致するデータが取得出来なかった場合、undefinedを戻り値とする", async () => {
		resultsRecordSelectorSpy.mockResolvedValue(resultsRecord);
		getIdwSpy.mockResolvedValue(expectIdw);
		const { result } = renderHook(() => useIdw(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.getSFovSize(3, 4)).toBeUndefined();
			expect(result.current.idw).toStrictEqual(expectIdw);
			expect(result.current.idw?.inspectionArea).toEqual(
				expectIdw.inspectionArea,
			);
		});
	});

	test("getSFovSize 引数に合致するデータが取得出来た場合、取得できたsFovSizeを返す", async () => {
		resultsRecordSelectorSpy.mockResolvedValue(resultsRecord);
		getIdwSpy.mockResolvedValue(expectIdw);
		const { result } = renderHook(() => useIdw(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.getSFovSize(0, 1)).toStrictEqual({
				x: 1000,
				y: 1000,
			});
			expect(result.current.idw).toStrictEqual(expectIdw);
			expect(result.current.idw?.inspectionArea).toEqual(
				expectIdw.inspectionArea,
			);
		});
	});

	test("useInspectionAreas Chip指定なし", async () => {
		const idwSelectorSpy = vi.spyOn(idwSelector, "read");
		idwSelectorSpy.mockResolvedValue(expectIdw);
		const { result } = renderHook(() => useInspectionAreas(), { wrapper });
		await waitFor(() => {
			expect(result.current.inspectionAreas).toStrictEqual(
				expectInspectionAreaDrawParams,
			);
		});
		idwSelectorSpy.mockRestore();
	});

	test("useInspectionAreas Chip指定あり", async () => {
		const idwSelectorSpy = vi.spyOn(idwSelector, "read");
		idwSelectorSpy.mockResolvedValue(expectIdw);
		const { result } = renderHook(
			() => useInspectionAreas(expectInspectionAreaDrawParams[0].drawChipIndex),
			{
				wrapper,
			},
		);
		await waitFor(() => {
			expect(result.current.inspectionAreas).toStrictEqual([
				expectInspectionAreaDrawParams[0],
			]);
		});
		idwSelectorSpy.mockRestore();
	});

	test("useInspectionAreas 読み込み中は空配列を返す", () => {
		// 準備
		const idwSelectorSpy = vi.spyOn(idwSelector, "read");
		const pendingPromise = new Promise<never>(() => undefined);
		idwSelectorSpy.mockReturnValue(pendingPromise as Promise<undefined>);

		// 実行
		const { result } = renderHook(() => useInspectionAreas(), { wrapper });

		// 検証
		expect(result.current.inspectionAreas).toEqual([]);
		idwSelectorSpy.mockRestore();
	});
});
