import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import type { DefectRecord } from "~/features/defect-list/types";

import {
	CHIPMAP_AREA_HEIGHT,
	CHIPMAP_AREA_WIDTH,
	DEFAULT_MAP_RANGE_TOP_LEFT_POINT,
	useSelectedDisplayArea,
} from "~/features/integrated-viewer-map-info/hooks/useSelectedDisplayArea";
import * as useIdw from "~/features/map/hooks/useIdw";
import * as useSelectedDefect from "~/features/misc/hooks/useSelectedDefect";
import * as useFovList from "~/features/s-fov-list/hooks/useFovList";
import type { Fov } from "~/features/s-fov-list/types";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const useIdwSpy = vi.spyOn(useIdw, "useIdw");
const idw = {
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
	],
};
const useIdwSpyDefault = {
	idw,
	toIdwChipIndex: vi.fn(),
	toDrawChipIndex: vi.fn(),
	calcDrawChipIndex: vi.fn(),
	toDrawChipPoint: vi.fn(),
	getMFovPixSize: vi.fn(),
	getSFovPixSize: vi.fn(),
	getSFovSize: vi.fn(),
};

const useFovListSpy = vi.spyOn(useFovList, "useFovList");
const selectedFov: Fov = {
	imageid: 1,
	mfovno: 1,
	sfovno: 2,
	areano: 1,
	seqno: 1,
	indexX: 4,
	indexY: 0,
	coordX: 3140214,
	coordY: 7698036,
	defectNum: 5,
};
const useFovListSpyDefault = {
	total: 0,
	fovList: [],
	pagination: { page: 1, pageSize: 10000 },
	selectedFov,
	selectedFovListForTraining: [],
	getFovByFovNo: vi.fn(),
};

const useSelectedDefectSpy = vi.spyOn(useSelectedDefect, "useSelectedDefect");
const selectedDefect: DefectRecord = {
	defectId: 1,
	abnormality: 8.482,
	gray: 211,
	grayDiff: 67,
	layers: [1, 2, 3],
	width: 42,
	height: 168,
	caughtBy: 1,
	topLeftX: 2470,
	topLeftY: 4156,
	bottomRightX: 2490,
	bottomRightY: 4239,
	src: "/api/capture-rate-calculator/clipping-defects-row/0.png",
	chipX: 10,
	chipY: 11,
	coordX: 3224245.68,
	coordY: 7635724.1,
	mFOVno: 3,
	sFOVno: 4,
	defectNo: 1,
	defectClass: 0,
	area: 1,
};
const useSelectedDefectSpyDefault = {
	selectedDefect,
	setSelectedDefect: vi.fn(),
};

const calcWorldPoint = (coordX: number, coordY: number) => {
	return new Point(
		(coordX / idw.chipPitch.x) * CHIPMAP_AREA_WIDTH,
		((idw.chipPitch.y - coordY) / idw.chipPitch.y) * CHIPMAP_AREA_HEIGHT,
	);
};

describe("useSelectedDisplayArea", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("displayedMapTopLeftWorldPoint idwがnullの場合", async () => {
		useIdwSpy.mockReturnValue({ ...useIdwSpyDefault, idw: undefined });

		const { result } = renderHook(() => useSelectedDisplayArea(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.displayedMapTopLeftWorldPoint).toEqual(
				DEFAULT_MAP_RANGE_TOP_LEFT_POINT,
			);
		});
	});

	test("displayedMapTopLeftWorldPoint idwがnull以外、selectedFov、selectedDefectがnullの場合", async () => {
		useIdwSpy.mockReturnValue(useIdwSpyDefault);
		useFovListSpy.mockReturnValue({
			...useFovListSpyDefault,
			selectedFov: undefined,
		});
		useSelectedDefectSpy.mockReturnValue({
			...useSelectedDefectSpyDefault,
			selectedDefect: undefined,
		});

		const { result } = renderHook(() => useSelectedDisplayArea(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.displayedMapTopLeftWorldPoint).toEqual(
				DEFAULT_MAP_RANGE_TOP_LEFT_POINT,
			);
		});
	});

	test("displayedMapTopLeftWorldPoint idw、selectedFovがnull以外、selectedDefectがnullの場合", async () => {
		const expectPoint = calcWorldPoint(selectedFov.coordX, selectedFov.coordY);
		useIdwSpy.mockReturnValue(useIdwSpyDefault);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useSelectedDefectSpy.mockReturnValue({
			...useSelectedDefectSpyDefault,
			selectedDefect: undefined,
		});

		const { result } = renderHook(() => useSelectedDisplayArea(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.displayedMapTopLeftWorldPoint).toStrictEqual(
				expectPoint,
			);
		});
	});

	test("displayedMapTopLeftWorldPoint idw、selectedDefectがnull以外、selectedFovがnullの場合", async () => {
		const expectPoint = calcWorldPoint(
			selectedDefect.coordX,
			selectedDefect.coordY,
		);
		useIdwSpy.mockReturnValue(useIdwSpyDefault);
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectSpyDefault);
		useFovListSpy.mockReturnValue({
			...useFovListSpyDefault,
			selectedFov: undefined,
		});

		const { result } = renderHook(() => useSelectedDisplayArea(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.displayedMapTopLeftWorldPoint).toStrictEqual(
				expectPoint,
			);
		});
	});
});
