import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import { useWaferMap } from "~/features/map/hooks";
import * as useIdw from "~/features/map/hooks/useIdw";
import type { Idw } from "~/features/map/types";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const setSelectedChip = vi.fn();
vi.mock(
	"~/features/misc/hooks/useMapSelectionStatus",
	(): { useSetSelectedChip: unknown } => ({
		useSetSelectedChip: () => setSelectedChip,
	}),
);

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
const toIdwChipIndex = (drawChipIndex: Point): Point => {
	const xIndex = drawChipIndex.x - testDataIdw.mapOrigin.x;
	const yIndex =
		testDataIdw.chipArray.y - 1 - drawChipIndex.y - testDataIdw.mapOrigin.y;
	return new Point(xIndex, yIndex);
};
const idwObj = {
	idw: testDataIdw,
	toIdwChipIndex,
	toDrawChipIndex: vi.fn(),
	calcDrawChipIndex: vi.fn(),
	toDrawChipPoint: vi.fn(),
	getMFovPixSize: vi.fn(),
	getSFovPixSize: vi.fn(),
	getSFovSize: vi.fn(),
};

describe("useWaferMap", () => {
	afterEach(() => {
		setSelectedChip.mockClear();
		useIdwSpy.mockReset();

		cleanup();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("idw未指定時はupdateSelectedChip処理なし", async () => {
		useIdwSpy.mockReturnValue({ ...idwObj, idw: undefined });

		const { result } = renderHook(() => useWaferMap(), { wrapper });
		result.current.updateSelectedChip(new Point(1, 2));
		await waitFor(() => {
			expect(setSelectedChip).not.toBeCalled();
		});
	});

	test("updateSelectedChip 存在しないChip座標", async () => {
		useIdwSpy.mockReturnValue(idwObj);
		const { result } = renderHook(() => useWaferMap(), { wrapper });
		result.current.updateSelectedChip(new Point(0, 0));
		await waitFor(() => {
			expect(setSelectedChip).not.toBeCalled();
		});
	});

	test("updateSelectedChip 範囲外Chip座標", async () => {
		useIdwSpy.mockReturnValue(idwObj);
		const { result } = renderHook(() => useWaferMap(), { wrapper });
		result.current.updateSelectedChip(
			new Point(testDataIdw.chipArray.x + 1, 0),
		);
		await waitFor(() => {
			expect(setSelectedChip).not.toBeCalled();
		});
		result.current.updateSelectedChip(new Point(0, testDataIdw.chipArray.y));
		await waitFor(() => {
			expect(setSelectedChip).not.toBeCalled();
		});
	});

	test("updateSelectedChip 存在するChip座標", async () => {
		useIdwSpy.mockReturnValue(idwObj);
		const coord = new Point(10, 10);
		const { result } = renderHook(() => useWaferMap(), { wrapper });
		result.current.updateSelectedChip(coord);
		await waitFor(() => {
			expect(setSelectedChip).toBeCalledWith(toIdwChipIndex(coord));
		});
	});
});
