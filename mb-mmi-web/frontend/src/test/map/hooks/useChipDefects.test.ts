import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import * as getChipDefects from "~/features/map/api/getChipDefects";
import { useChipDefects } from "~/features/map/hooks/useChipDefects";
import { idwSelector } from "~/features/map/hooks/useIdw";
import { resultNameAtom } from "~/features/misc/hooks/useResultName";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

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

const testChipDefects = [
	{
		defectNum: undefined,
		indexX: -1,
		indexY: 0,
	},
	{
		defectNum: 0,
		indexX: 0,
		indexY: 0,
	},
	{
		defectNum: 1,
		indexX: -2,
		indexY: -3,
	},
	{
		defectNum: 49,
		indexX: 3,
		indexY: 2,
	},
	{
		defectNum: 50,
		indexX: -7,
		indexY: -7,
	},
	{
		defectNum: 99,
		indexX: 7,
		indexY: 7,
	},
	{
		defectNum: 100,
		indexX: 2,
		indexY: -3,
	},
	{
		defectNum: 499,
		indexX: 5,
		indexY: 0,
	},
	{
		defectNum: 500,
		indexX: -1,
		indexY: 1,
	},
	{
		defectNum: 999,
		indexX: 3,
		indexY: 4,
	},
	{
		defectNum: 1000,
		indexX: -1,
		indexY: 2,
	},
];

const expectChipColorMap = new Map<string, string>([
	["7,7", "rgb(255,255,255)"],
	["5,10", "rgb(255,204,204)"],
	["10,5", "rgb(255,204,204)"],
	["0,14", "rgb(255,153,153)"],
	["14,0", "rgb(255,153,153)"],
	["9,10", "rgb(255,102,102)"],
	["12,7", "rgb(255,102,102)"],
	["6,6", "rgb(255,51,51)"],
	["10,3", "rgb(255,51,51)"],
	["6,5", "rgb(255,0,0)"],
]);

const resultNameAtomSpy = vi.spyOn(resultNameAtom, "read");
const resultName = "result-name";

const getChipDefectsSpy = vi.spyOn(getChipDefects, "getChipDefects");
const controller = new AbortController();

const idwSelectorSpy = vi.spyOn(idwSelector, "read");

describe("useChipDefects", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		resultNameAtomSpy.mockReset();
		idwSelectorSpy.mockReset();
		getChipDefectsSpy.mockReset();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("chipDefectCountMap resultNameが空の場合", async () => {
		resultNameAtomSpy.mockReturnValue("");

		const { result } = renderHook(() => useChipDefects(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getChipDefectsSpy).not.toBeCalled();
			expect(result.current.chipColorMap).toEqual(new Map());
			expect(result.current.enableChipSet).toEqual(new Set());
		});
	});

	test("chipDefectCountMap resultNameが空以外、idwが空の場合", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		idwSelectorSpy.mockResolvedValue(undefined);

		const { result } = renderHook(() => useChipDefects(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getChipDefectsSpy).not.toBeCalled();
			expect(result.current.chipColorMap).toEqual(new Map());
			expect(result.current.enableChipSet).toEqual(new Set());
		});
	});

	test("chipDefectCountMap getChipDefectsがエラーの場合", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		idwSelectorSpy.mockResolvedValue(expectIdw);
		getChipDefectsSpy.mockRejectedValue(new Error("fail"));

		const { result } = renderHook(() => useChipDefects(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getChipDefectsSpy).toBeCalledWith(resultName, controller.signal);
			expect(result.current.chipColorMap).toEqual(new Map());
			expect(result.current.enableChipSet).toEqual(new Set());
		});
	});

	test("chipDefectCountMap resultName,idwが空でない場合 getChipDefectsの結果を格納", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		idwSelectorSpy.mockResolvedValue(expectIdw);
		getChipDefectsSpy.mockResolvedValue(testChipDefects);

		const { result } = renderHook(() => useChipDefects(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getChipDefectsSpy).toBeCalledWith(resultName, controller.signal);
			expect(result.current.chipColorMap).toStrictEqual(expectChipColorMap);
			expect(result.current.enableChipSet).toStrictEqual(
				new Set(expectChipColorMap.keys()),
			);
		});
	});
});
