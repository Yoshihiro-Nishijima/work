import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { Provider, createStore } from "jotai";
import { Point } from "pixi.js";
import { createElement, type PropsWithChildren } from "react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import type { DefectRecord } from "~/features/defect-list/types";
import * as useChipMapInfo from "~/features/integrated-viewer-map/hooks/useChipMapInfo";
import * as useChipDefects from "~/features/map/hooks/useChipDefects";
import * as useIdw from "~/features/map/hooks/useIdw";
import * as useDefect from "~/features/defect-list/hooks/useDefect";
import * as useMapClickedStatus from "~/features/misc/hooks/useMapClickedStatus";
import {
	DEFAULT_SELECTED_CHIP_INDEX,
	useMapSelectionStatus,
} from "~/features/misc/hooks/useMapSelectionStatus";
import * as useSelectedDefect from "~/features/misc/hooks/useSelectedDefect";
import * as useFovList from "~/features/s-fov-list/hooks/useFovList";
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
	],
};
const chipMapInfo = {
	chipMapInfo: {
		pixelSizeX: 62,
		pixelSizeY: 62,
		chipArrayCountX: 15,
		chipArrayCountY: 15,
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
		scaleX: 10,
		scaleY: 10,
	},
};
const expectSFov = {
	imageid: 1,
	mfovno: 1,
	sfovno: 1,
	areano: 1,
	seqno: 1,
	indexX: 0,
	indexY: 0,
	coordX: 10000000,
	coordY: 10000000,
	offsetX: 200,
	offsetY: 300,
	defectNum: 10,
};
const expectSelectedSfovPixelPoint = new Point(
	7 * chipMapInfo.chipMapInfo.pixelSizeX +
		(expectSFov.coordX * chipMapInfo.chipMapInfo.pixelSizeX) /
			expectIdw.chipPitch.x,
	7 * chipMapInfo.chipMapInfo.pixelSizeY +
		chipMapInfo.chipMapInfo.pixelSizeY -
		(expectSFov.coordY * chipMapInfo.chipMapInfo.pixelSizeY) /
			expectIdw.chipPitch.y,
);

const expectDefectRecord: DefectRecord = {
	defectId: 1,
	topLeftX: 2470,
	topLeftY: 4156,
	bottomRightX: 2490,
	bottomRightY: 4239,
	abnormality: 8.482,
	gray: 211,
	grayDiff: 67,
	width: 42,
	height: 168,
	layers: [1, 2, 3],
	caughtBy: 16777215,
	src: "/api/capture-rate-calculator/clipping-defects-row/0.png",
	coordX: 254524,
	coordY: 3689585,
	chipX: 0,
	chipY: 0,
	mFOVno: 1,
	sFOVno: 1,
	defectNo: 1,
	defectClass: 0,
	area: 1,
};
const expectSelectedDefectPixelPoint = new Point(
	7 * chipMapInfo.chipMapInfo.pixelSizeX +
		(expectDefectRecord.coordX * chipMapInfo.chipMapInfo.pixelSizeX) /
			expectIdw.chipPitch.x,
	7 * chipMapInfo.chipMapInfo.pixelSizeY +
		chipMapInfo.chipMapInfo.pixelSizeY -
		(expectDefectRecord.coordY * chipMapInfo.chipMapInfo.pixelSizeY) /
			expectIdw.chipPitch.y,
);

// Chip座標(0,0)内のworld座標
const ClickedPointSameChip = new Point(450, 450);
// Chip座標(4,0)内のworld座標
const clickedPointAnotherChip = new Point(710, 468);

const useIdwSpy = vi.spyOn(useIdw, "useIdw");
const useSetMapChipFilterSpy = vi.spyOn(useDefect, "useSetMapChipFilter");

const testToIdwChipIndex = (point: Point): Point =>
	new Point(
		point.x - expectIdw.mapOrigin.x,
		expectIdw.chipArray.y - 1 - point.y - expectIdw.mapOrigin.y,
	);
const testToDrawChipIndex = (point: Point): Point =>
	new Point(
		point.x + expectIdw.mapOrigin.x,
		expectIdw.chipArray.y - 1 - point.y - expectIdw.mapOrigin.y,
	);
const testCalcDrawChipIndex = (
	worldPoint: Point,
	chipSizeX: number,
	chipSizeY: number,
): Point =>
	new Point(
		Math.floor(worldPoint.x / chipSizeX),
		Math.floor(worldPoint.y / chipSizeY),
	);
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

const testUseIdw = {
	idw: expectIdw,
	toIdwChipIndex: testToIdwChipIndex,
	toDrawChipIndex: testToDrawChipIndex,
	calcDrawChipIndex: testCalcDrawChipIndex,
	toDrawChipPoint: testToDrawChipPoint,
	getMFovPixSize: vi.fn(),
	getSFovPixSize: vi.fn(),
	getSFovSize: vi.fn(),
};

const useChipMapInfoSpy = vi.spyOn(useChipMapInfo, "useChipMapInfo");
useChipMapInfoSpy.mockReturnValue(chipMapInfo);

const useFovListSpy = vi.spyOn(useFovList, "useFovList");
const selectedFov = expectSFov;
const useFovListSpyDefault = {
	total: 0,
	fovList: [],
	pagination: { page: 1, pageSize: 10000 },
	selectedFov,
	selectedFovListForTraining: [],
	getFovByFovNo: vi.fn(),
};

const useSelectedDefectSpy = vi.spyOn(useSelectedDefect, "useSelectedDefect");
const setSelectedDefect = vi.fn();
const useSelectedDefectDefault = {
	selectedDefect: expectDefectRecord,
	setSelectedDefect,
};

const useChipDefectsSpy = vi.spyOn(useChipDefects, "useChipDefects");
const chipDefectCount = {
	enableChipSet: new Set(["0,0", "0,1", "1,0", "1,1"]),
	chipColorMap: new Map([
		["0,0", "rgb(255,255,255)"],
		["0,1", "rgb(255,204,204)"],
		["1,0", "rgb(255,204,204)"],
		["1,1", "rgb(255,0,0)"],
	]),
};

const actualUseMapClickedStatus = useMapClickedStatus.useMapClickedStatus;
const useMapClickedStatusSpy = vi.spyOn(
	useMapClickedStatus,
	"useMapClickedStatus",
);
const clickedPoint = ClickedPointSameChip;
const useMapClickedStatusSpyDefault = {
	clickedPoint,
	clickedButton: 0,
	clickedTargetName: "",
	clientPosition: undefined,
	clickEvent: {
		point: clickedPoint,
		button: 0,
		targetName: "",
		clientPosition: undefined,
	},
	setClickedPoint: vi.fn(),
};

describe("useMapSelectionStatus", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		useMapClickedStatusSpy.mockReset();
		useMapClickedStatusSpy.mockImplementation(actualUseMapClickedStatus);
		useFovListSpy.mockReset();
		useSelectedDefectSpy.mockReset();
		useIdwSpy.mockReset();
		useSetMapChipFilterSpy.mockReset();
		useChipDefectsSpy.mockReset();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("useMapSelectionStatus プロパティ初期値確認", async () => {
		const { result } = renderHook(() => useMapSelectionStatus(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.selectedChipIndex).toEqual(
				DEFAULT_SELECTED_CHIP_INDEX,
			);
			expect(result.current.selectedSfovPixelPoint).toBeUndefined();
			expect(result.current.selectedDefectPixelPoint).toBeUndefined();
			expect(result.current.isFirstSelect).toBeFalsy();
		});
	});

	test("useMapSelectionStatus selectedChipIndexに値をセットする", async () => {
		useMapClickedStatusSpy.mockReturnValue(useMapClickedStatusSpyDefault);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectDefault);
		useIdwSpy.mockReturnValue(testUseIdw);
		useChipDefectsSpy.mockReturnValue(chipDefectCount);
		const testSelectedChipIndex = new Point(1, 2);

		const { result } = renderHook(() => useMapSelectionStatus(), {
			wrapper,
		});

		act(() => {
			result.current.setSelectedChipIndex(testSelectedChipIndex);
		});

		await waitFor(() => {
			expect(result.current.selectedChipIndex).toEqual(testSelectedChipIndex);
		});
	});

	test("useMapSelectionStatus isFirstSelectにtrueをセットする", async () => {
		useMapClickedStatusSpy.mockReturnValue(useMapClickedStatusSpyDefault);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectDefault);
		useIdwSpy.mockReturnValue(testUseIdw);
		useChipDefectsSpy.mockReturnValue(chipDefectCount);

		const { result } = renderHook(() => useMapSelectionStatus(), {
			wrapper,
		});

		act(() => {
			result.current.setIsFirstSelect(true);
		});

		await waitFor(() => {
			expect(result.current.isFirstSelect).toBeTruthy();
		});
	});

	test("selectedFov変更時 selectedFov=nullの場合 selectedSfovPixelPointがundefinedに更新されること", async () => {
		useFovListSpy.mockReturnValue({
			...useFovListSpyDefault,
			selectedFov: undefined,
		});
		useMapClickedStatusSpy.mockReturnValue(useMapClickedStatusSpyDefault);
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectDefault);
		useIdwSpy.mockReturnValue(testUseIdw);
		useChipDefectsSpy.mockReturnValue(chipDefectCount);

		const { result } = renderHook(() => useMapSelectionStatus(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.selectedSfovPixelPoint).toBeUndefined();
		});
	});

	test("selectedFov変更時 idw=nullの場合 selectedSfovPixelPointがundefinedに更新されること", async () => {
		useIdwSpy.mockReturnValue({ ...testUseIdw, idw: undefined });
		useMapClickedStatusSpy.mockReturnValue(useMapClickedStatusSpyDefault);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectDefault);
		useChipDefectsSpy.mockReturnValue(chipDefectCount);

		const { result } = renderHook(() => useMapSelectionStatus(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.selectedSfovPixelPoint).toBeUndefined();
		});
	});

	test("selectedFov変更時 selectedSfovPixelPointおよびselectedChipIndexが更新されること", async () => {
		useMapClickedStatusSpy.mockReturnValue(useMapClickedStatusSpyDefault);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectDefault);
		useIdwSpy.mockReturnValue(testUseIdw);
		useChipDefectsSpy.mockReturnValue(chipDefectCount);

		const { result } = renderHook(() => useMapSelectionStatus(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.selectedChipIndex).toEqual(
				new Point(expectSFov.indexX, expectSFov.indexY),
			);
			expect(result.current.selectedSfovPixelPoint).toEqual(
				expectSelectedSfovPixelPoint,
			);
		});
	});

	test("selectedDefect変更時 selectedDefect=nullの場合 selectedDefectPixelPointがundefinedに更新されること", async () => {
		useSelectedDefectSpy.mockReturnValue({
			...useSelectedDefectDefault,
			selectedDefect: undefined,
		});
		useMapClickedStatusSpy.mockReturnValue(useMapClickedStatusSpyDefault);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useIdwSpy.mockReturnValue(testUseIdw);
		useChipDefectsSpy.mockReturnValue(chipDefectCount);

		const { result } = renderHook(() => useMapSelectionStatus(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.selectedDefectPixelPoint).toBeUndefined();
		});
	});

	test("selectedDefect変更時 idw=nullの場合 selectedDefectPixelPointがundefinedに更新されること", async () => {
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectDefault);
		useIdwSpy.mockReturnValue({ ...testUseIdw, idw: undefined });

		useMapClickedStatusSpy.mockReturnValue(useMapClickedStatusSpyDefault);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useChipDefectsSpy.mockReturnValue(chipDefectCount);

		const { result } = renderHook(() => useMapSelectionStatus(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.selectedDefectPixelPoint).toBeUndefined();
		});
	});

	test("selectedDefect変更時 selectedDefectPixelPointおよびselectedChipIndexが更新されること", async () => {
		useMapClickedStatusSpy.mockReturnValue(useMapClickedStatusSpyDefault);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectDefault);
		useIdwSpy.mockReturnValue(testUseIdw);
		useChipDefectsSpy.mockReturnValue(chipDefectCount);

		const { result } = renderHook(() => useMapSelectionStatus(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.selectedChipIndex).toEqual(
				new Point(expectSFov.indexX, expectSFov.indexY),
			);
			expect(result.current.selectedDefectPixelPoint).toEqual(
				expectSelectedDefectPixelPoint,
			);
		});
	});

	test("idwがnullの場合、selectedChipIndexが更新されないこと", async () => {
		useMapClickedStatusSpy.mockReturnValue(useMapClickedStatusSpyDefault);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectDefault);
		useIdwSpy.mockReturnValue({ ...testUseIdw, idw: undefined });
		useChipDefectsSpy.mockReturnValue(chipDefectCount);

		const { result } = renderHook(() => useMapSelectionStatus(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.selectedChipIndex).toEqual(
				DEFAULT_SELECTED_CHIP_INDEX,
			);
		});
	});

	test("chipDefectCountMap.sizeが0の場合、selectedChipIndexが更新されないこと", async () => {
		const setMapChipFilter = vi.fn();
		useMapClickedStatusSpy.mockReturnValue(useMapClickedStatusSpyDefault);
		useSetMapChipFilterSpy.mockReturnValue(setMapChipFilter);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectDefault);
		useIdwSpy.mockReturnValue(testUseIdw);
		useChipDefectsSpy.mockReturnValue({
			enableChipSet: new Set<string>(),
			chipColorMap: new Map<string, string>(),
		});

		const { result } = renderHook(() => useMapSelectionStatus(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.selectedChipIndex).toEqual(
				DEFAULT_SELECTED_CHIP_INDEX,
			);
		});
		expect(setMapChipFilter).not.toHaveBeenCalled();
		expect(setSelectedDefect).not.toHaveBeenCalled();
	});

	test("clickedPointがnullの場合、selectedChipIndexが更新されないこと", async () => {
		useMapClickedStatusSpy.mockReturnValue({
			...useMapClickedStatusSpyDefault,
			clickedPoint: undefined,
		});
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectDefault);
		useIdwSpy.mockReturnValue(testUseIdw);
		useChipDefectsSpy.mockReturnValue({
			enableChipSet: new Set<string>(),
			chipColorMap: new Map<string, string>(),
		});

		const { result } = renderHook(() => useMapSelectionStatus(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.selectedChipIndex).toEqual(
				DEFAULT_SELECTED_CHIP_INDEX,
			);
		});
	});

	test("選択中Chipがクリックされた場合、selectedChipIndexが更新されないこと", async () => {
		const setMapChipFilter = vi.fn();
		const renderCount = { value: 0 };
		useSetMapChipFilterSpy.mockReturnValue(setMapChipFilter);
		useMapClickedStatusSpy.mockReturnValue(useMapClickedStatusSpyDefault);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectDefault);
		useIdwSpy.mockReturnValue({
			...testUseIdw,
			toIdwChipIndex: vi.fn(() => new Point(0, 0)),
		});
		useChipDefectsSpy.mockReturnValue({
			...chipDefectCount,
			enableChipSet: new Set(["7,7"]),
		});

		const { result, rerender } = renderHook(() => {
			renderCount.value += 1;
			return useMapSelectionStatus({ isChipClickHandler: true });
		}, {
			wrapper,
		});

		await waitFor(() => expect(setMapChipFilter).toHaveBeenCalledTimes(1));
		expect(setMapChipFilter).toHaveBeenCalledWith({ chipX: 0, chipY: 0 });
		expect(setSelectedDefect).not.toHaveBeenCalled();
		expect(result.current.selectedChipIndex).toEqual(DEFAULT_SELECTED_CHIP_INDEX);

		useMapClickedStatusSpy.mockReturnValue({
			...useMapClickedStatusSpyDefault,
			clickedPoint: undefined,
		});
		rerender();
		setMapChipFilter.mockClear();
		setSelectedDefect.mockClear();

		const rendersBeforeReselection = renderCount.value;
		useMapClickedStatusSpy.mockReturnValue({
			...useMapClickedStatusSpyDefault,
		});
		rerender();
		await waitFor(() => expect(setMapChipFilter).toHaveBeenCalledTimes(1));

		expect(setMapChipFilter).toHaveBeenCalledWith({ chipX: 0, chipY: 0 });
		expect(setSelectedDefect).not.toHaveBeenCalled();
		expect(result.current.selectedChipIndex).toEqual(DEFAULT_SELECTED_CHIP_INDEX);
		expect(renderCount.value).toBe(rendersBeforeReselection + 1);
	});

	test("clickedPoint変更時 データ無し(defectCount未設定)の場合、selectedChipIndexが更新されないこと", async () => {
		const setMapChipFilter = vi.fn();
		useSetMapChipFilterSpy.mockReturnValue(setMapChipFilter);
		useMapClickedStatusSpy.mockReturnValue(useMapClickedStatusSpyDefault);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectDefault);
		useIdwSpy.mockReturnValue(testUseIdw);
		useChipDefectsSpy.mockReturnValue(chipDefectCount);

		const { result } = renderHook(() => useMapSelectionStatus(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.selectedChipIndex).toEqual(
				DEFAULT_SELECTED_CHIP_INDEX,
			);
		});
		expect(setMapChipFilter).not.toHaveBeenCalled();
		expect(setSelectedDefect).not.toHaveBeenCalled();
		expect(result.current.selectedChipIndex).toEqual(DEFAULT_SELECTED_CHIP_INDEX);
	});

	test("clickedPointが未設定の場合、Map条件が設定されないこと", () => {
		const setMapChipFilter = vi.fn();
		useSetMapChipFilterSpy.mockReturnValue(setMapChipFilter);
		useMapClickedStatusSpy.mockReturnValue({
			...useMapClickedStatusSpyDefault,
			clickedPoint: undefined,
		});
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectDefault);
		useIdwSpy.mockReturnValue(testUseIdw);
		useChipDefectsSpy.mockReturnValue(chipDefectCount);

		renderHook(() => useMapSelectionStatus(), { wrapper });

		expect(setMapChipFilter).not.toHaveBeenCalled();
	});

	test("clickedPoint変更時 selectedChipIndexが更新されること", async () => {
		const setMapChipFilter = vi.fn();
		useSetMapChipFilterSpy.mockReturnValue(setMapChipFilter);
		useMapClickedStatusSpy.mockReturnValue(useMapClickedStatusSpyDefault);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectDefault);
		useIdwSpy.mockReturnValue(testUseIdw);
		const testChipDefectCount = {
			enableChipSet: new Set(["0,0", "0,1", "1,0", "1,1", "7,7", "11,7"]),
			chipColorMap: new Map([
				["0,0", "rgb(255,255,255)"],
				["0,1", "rgb(255,204,204)"],
				["1,0", "rgb(255,0,0)"],
				["1,1", "rgb(255,0,0)"],
				["7,7", "rgb(255,0,0)"],
				["11,7", "rgb(255,0,0)"],
			]),
		};
		useChipDefectsSpy.mockReturnValue(testChipDefectCount);

		const { result, rerender } = renderHook(
			() => useMapSelectionStatus({ isChipClickHandler: true }),
			{ wrapper },
		);

		await waitFor(() =>
				expect(setMapChipFilter).toHaveBeenCalledWith({ chipX: 0, chipY: 0 }),
		);
		// 初期値と同じ(0,0)でもMap条件は設定される
		expect(result.current.selectedChipIndex).toEqual(DEFAULT_SELECTED_CHIP_INDEX);

		setMapChipFilter.mockClear();
		useMapClickedStatusSpy.mockReturnValue({
			...useMapClickedStatusSpyDefault,
			clickedPoint: clickedPointAnotherChip,
			clickEvent: {
				point: clickedPointAnotherChip,
				button: 0,
				targetName: "",
				clientPosition: undefined,
			},
		});
		rerender();

		await waitFor(() =>
			expect(setMapChipFilter).toHaveBeenLastCalledWith({
				chipX: 4,
				chipY: 0,
			}),
		);
		expect(setMapChipFilter).toHaveBeenCalledTimes(1);
		expect(setSelectedDefect).not.toHaveBeenCalled();
		// クリック座標が(710, 468)なので、Chip座標は(4,0)
		expect(result.current.selectedChipIndex).toEqual(new Point(4, 0));
	});

	test("Mapクリック後の再mountでChip選択とMap条件が維持されること", async () => {
		const store = createStore();
		const sharedStoreWrapper = ({ children }: PropsWithChildren) =>
			createElement(Provider, { store }, children);
		const setMapChipFilter = vi.fn();
		useMapClickedStatusSpy.mockImplementation(actualUseMapClickedStatus);
		useSetMapChipFilterSpy.mockReturnValue(setMapChipFilter);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectDefault);
		useIdwSpy.mockReturnValue(testUseIdw);
		useChipDefectsSpy.mockReturnValue({
			...chipDefectCount,
			enableChipSet: new Set(["11,7"]),
		});

		const firstMount = renderHook(
			() => ({
				clickStatus: actualUseMapClickedStatus(),
				selection: useMapSelectionStatus({ isChipClickHandler: true }),
			}),
			{ wrapper: sharedStoreWrapper },
		);
		act(() =>
			firstMount.result.current.clickStatus.setClickedPoint(
				clickedPointAnotherChip,
			),
		);

		await waitFor(() => {
			expect(setMapChipFilter).toHaveBeenCalledWith({ chipX: 4, chipY: 0 });
			expect(firstMount.result.current.clickStatus.clickedPoint).toBeUndefined();
		});
		expect(firstMount.result.current.selection.selectedChipIndex).toEqual(
			new Point(4, 0),
		);
		firstMount.unmount();

		const secondMount = renderHook(() => useMapSelectionStatus(), {
			wrapper: sharedStoreWrapper,
		});

		expect(secondMount.result.current.selectedChipIndex).toEqual(new Point(4, 0));
		expect(setMapChipFilter).toHaveBeenCalledTimes(1);
	});

	test("同じ座標の左クリックごとにcallbackを一度だけ呼ぶ", async () => {
		const setMapChipFilter = vi.fn();
		const onChipFilterApplied = vi.fn();
		useMapClickedStatusSpy.mockImplementation(actualUseMapClickedStatus);
		useSetMapChipFilterSpy.mockReturnValue(setMapChipFilter);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectDefault);
		useIdwSpy.mockReturnValue(testUseIdw);
		useChipDefectsSpy.mockReturnValue({
			...chipDefectCount,
			enableChipSet: new Set(["7,7"]),
		});

		const { result } = renderHook(
			() => {
				const clickStatus = actualUseMapClickedStatus();
				useMapSelectionStatus({
					isChipClickHandler: true,
					onChipFilterApplied,
				});
				useMapSelectionStatus();
				return clickStatus;
			},
			{ wrapper },
		);

		act(() => result.current.setClickedPoint(ClickedPointSameChip, 0, ""));
		await waitFor(() => expect(onChipFilterApplied).toHaveBeenCalledOnce());
		expect(onChipFilterApplied).toHaveBeenLastCalledWith({ chipX: 0, chipY: 0 });
		expect(setMapChipFilter).toHaveBeenCalledTimes(1);

		act(() => result.current.setClickedPoint(ClickedPointSameChip, 0, ""));
		await waitFor(() => expect(onChipFilterApplied).toHaveBeenCalledTimes(2));
		expect(setMapChipFilter).toHaveBeenCalledTimes(2);
	});

	test("Chipクリック後にauto-selectを開始し、同じregionと座標でpopupを固定する", async () => {
		const calls: string[] = [];
		const setMapChipFilter = vi.fn(() => calls.push("filter"));
		const onChipFilterApplied = vi.fn(() => calls.push("auto-select"));
		const onMapRegionClickStart = vi.fn(() => {
			calls.push("region-start");
			return true;
		});
		const onMapRegionSelected = vi.fn(() => calls.push("region-selected"));
		useMapClickedStatusSpy.mockImplementation(actualUseMapClickedStatus);
		useSetMapChipFilterSpy.mockReturnValue(setMapChipFilter);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectDefault);
		useIdwSpy.mockReturnValue(testUseIdw);
		useChipDefectsSpy.mockReturnValue({
			...chipDefectCount,
			enableChipSet: new Set(["7,7"]),
		});

		const { result } = renderHook(
			() => {
				const clickStatus = actualUseMapClickedStatus();
				useMapSelectionStatus({
					isChipClickHandler: true,
					onChipFilterApplied,
					onMapRegionClickStart,
					onMapRegionSelected,
				});
				return clickStatus;
			},
			{ wrapper },
		);

		act(() =>
			result.current.setClickedPoint(ClickedPointSameChip, 0, "", {
				x: 150,
				y: 260,
			}),
		);

		await waitFor(() => expect(onMapRegionClickStart).toHaveBeenCalledOnce());
		expect(setMapChipFilter).toHaveBeenCalledWith({ chipX: 0, chipY: 0 });
		expect(onChipFilterApplied).toHaveBeenCalledWith({ chipX: 0, chipY: 0 });
		expect(onMapRegionClickStart).toHaveBeenCalledWith(
			"chip",
			{ chipX: 0, chipY: 0 },
			{ x: 150, y: 260 },
		);
		expect(onMapRegionSelected).toHaveBeenCalledWith("chip", {
			chipX: 0,
			chipY: 0,
		});
		expect(calls).toEqual([
			"region-start",
			"filter",
			"auto-select",
			"region-selected",
		]);
	});

	test("Chip click consumed by popup transition skips filter and auto-select", async () => {
		const setMapChipFilter = vi.fn();
		const onChipFilterApplied = vi.fn();
		const onMapRegionClickStart = vi.fn(() => false);
		const onMapRegionSelected = vi.fn();
		const setClickedPoint = vi.fn();
		useMapClickedStatusSpy.mockReturnValue({
			...useMapClickedStatusSpyDefault,
			setClickedPoint,
		});
		useSetMapChipFilterSpy.mockReturnValue(setMapChipFilter);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectDefault);
		useIdwSpy.mockReturnValue(testUseIdw);
		useChipDefectsSpy.mockReturnValue({
			...chipDefectCount,
			enableChipSet: new Set(["7,7"]),
		});

		const { result } = renderHook(
			() => {
				const clickStatus = actualUseMapClickedStatus();
				useMapSelectionStatus({
					isChipClickHandler: true,
					onChipFilterApplied,
					onMapRegionClickStart,
					onMapRegionSelected,
				});
				return clickStatus;
			},
			{ wrapper },
		);

		act(() =>
			result.current.setClickedPoint(ClickedPointSameChip, 0, "", {
				x: 150,
				y: 260,
			}),
		);

		await waitFor(() => expect(setClickedPoint).toHaveBeenCalledWith(undefined));
		expect(onMapRegionClickStart).toHaveBeenCalledWith(
			"chip",
			{ chipX: 0, chipY: 0 },
			undefined,
		);
		expect(setMapChipFilter).not.toHaveBeenCalled();
		expect(onChipFilterApplied).not.toHaveBeenCalled();
		expect(onMapRegionSelected).not.toHaveBeenCalled();
	});

	test("ownerのみが共有Chipクリックを処理し、filter・callback・clearを一度ずつ実行する", async () => {
		const setMapChipFilter = vi.fn();
		const onChipFilterApplied = vi.fn();
		const setClickedPoint = vi.fn();
		useMapClickedStatusSpy.mockReturnValue({
			...useMapClickedStatusSpyDefault,
			setClickedPoint,
		});
		useSetMapChipFilterSpy.mockReturnValue(setMapChipFilter);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectDefault);
		useIdwSpy.mockReturnValue(testUseIdw);
		useChipDefectsSpy.mockReturnValue({
			...chipDefectCount,
			enableChipSet: new Set(["7,7"]),
		});

		renderHook(
			() => {
				useMapSelectionStatus({
					isChipClickHandler: true,
					onChipFilterApplied,
				});
			useMapSelectionStatus();
			useMapSelectionStatus();
			},
			{ wrapper },
		);

		await waitFor(() => expect(onChipFilterApplied).toHaveBeenCalledOnce());
		expect(setMapChipFilter).toHaveBeenCalledOnce();
		expect(setClickedPoint).toHaveBeenCalledOnce();
		expect(setClickedPoint).toHaveBeenCalledWith(undefined);
	});

	test.each([
		{ name: "右クリック", button: 2, targetName: "", enabled: true },
		{ name: "名前付きtarget", button: 0, targetName: "other", enabled: true },
		{ name: "disabled Chip", button: 0, targetName: "", enabled: false },
	])("$nameでは自動検索callbackを呼ばない", async ({ button, targetName, enabled }) => {
		const setMapChipFilter = vi.fn();
		const onChipFilterApplied = vi.fn();
		const onMapRegionClickStart = vi.fn();
		useMapClickedStatusSpy.mockImplementation(actualUseMapClickedStatus);
		useSetMapChipFilterSpy.mockReturnValue(setMapChipFilter);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectDefault);
		useIdwSpy.mockReturnValue(testUseIdw);
		useChipDefectsSpy.mockReturnValue({
			...chipDefectCount,
			enableChipSet: enabled ? new Set(["7,7"]) : new Set(),
		});

		const { result } = renderHook(
			() => {
				const clickStatus = actualUseMapClickedStatus();
				useMapSelectionStatus({
					isChipClickHandler: true,
					onChipFilterApplied,
					onMapRegionClickStart,
				});
				return clickStatus;
			},
			{ wrapper },
		);
		act(() =>
			result.current.setClickedPoint(
				ClickedPointSameChip,
				button,
				targetName,
			),
		);

		await waitFor(() => {
			if (enabled) expect(setMapChipFilter).toHaveBeenCalledOnce();
			else expect(setMapChipFilter).not.toHaveBeenCalled();
		});
		expect(onChipFilterApplied).not.toHaveBeenCalled();
		expect(onMapRegionClickStart).not.toHaveBeenCalled();
	});
});
