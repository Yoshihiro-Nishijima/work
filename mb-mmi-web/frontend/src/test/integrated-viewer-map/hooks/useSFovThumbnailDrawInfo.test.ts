import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { Point } from "pixi.js";
import {
	afterAll,
	afterEach,
	beforeEach,
	describe,
	expect,
	test,
	vi,
} from "vitest";

import * as useChipMapInfo from "~/features/integrated-viewer-map/hooks/useChipMapInfo";
import * as useMapInfo from "~/features/integrated-viewer-map/hooks/useMapInfo";
import type { MFovDrawInfo } from "~/features/integrated-viewer-map/hooks/useMapInfo";
import * as useMapSFovs from "~/features/integrated-viewer-map/hooks/useMapSFovs";
import { useSFovThumbnailDrawInfo } from "~/features/integrated-viewer-map/hooks/useSFovThumbnailDrawInfo";
import * as useIdw from "~/features/map/hooks/useIdw";
import * as useSFovs from "~/features/map/hooks/useSFovs";
import * as useResultName from "~/features/misc/hooks/useResultName";
import { selectedSFovImageIdSetReadAtom } from "~/features/misc/hooks/useSelectedSFovImageIdList";
import * as useFovList from "~/features/s-fov-list/hooks/useFovList";
import * as usePickedFov from "~/features/s-fov-list/hooks/usePickedFov";
import sfovs from "~/mocks/sfovs.json";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const useIdwSpy = vi.spyOn(useIdw, "useIdw");
const useMapInfoSpy = vi.spyOn(useMapInfo, "useMapInfo");
const useChipMapInfoSpy = vi.spyOn(useChipMapInfo, "useChipMapInfo");
const useMapSFovsSpy = vi.spyOn(useMapSFovs, "useMapSFovs");
const useFovListSpy = vi.spyOn(useFovList, "useFovList");
const useSFovsSpy = vi.spyOn(useSFovs, "useSFovs");

const selectedSFovImageIdSetReadAtomSpy = vi.spyOn(
	selectedSFovImageIdSetReadAtom,
	"read",
);

const resultName = "name";
const setResultName = vi.fn();
const toolData: string = "tooldata";
const useResultNameSpy = vi.spyOn(useResultName, "useResultName");

const getPickedFovImageIdListAtomSpy = vi.spyOn(
	usePickedFov.getPickedFovImageIdListAtom,
	"read",
);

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
				x: 12008,
				y: 10383,
			},
		},
	],
};

const getSFovPixSize = (no: number, point: Point): Point => {
	if (idw == null || idw.inspectionArea.length === 0) return new Point(4, 4);
	const area = idw.inspectionArea.find((area) => no === area.no);

	if (area == null || area.mFOVSize == null) return new Point(4, 4);

	const xPixel = point.x * (area.sFOVSize.x / idw.chipPitch.x);
	const yPixel = point.y * (area.sFOVSize.y / idw.chipPitch.y);

	return new Point(xPixel, yPixel);
};

const testToDrawChipIndex = (idwChipIndex: Point): Point => {
	if (idw == null) return idwChipIndex;

	const xIndex = idwChipIndex.x + idw.mapOrigin.x;
	const yIndex = idw.chipArray.y - 1 - idwChipIndex.y - idw.mapOrigin.y;

	return new Point(xIndex, yIndex);
};
const testToDrawChipPoint = (
	pixelSizeX: number,
	pixelSizeY: number,
	fovPoint: Point,
): Point => {
	const scaleX = pixelSizeX / idw.chipPitch.x;
	const scaleY = pixelSizeY / idw.chipPitch.y;

	// X座標計算 Pixel変換座標
	const x = fovPoint.x * scaleX;
	// Y座標計算 Pixel変換座標
	const y = fovPoint.y * scaleY;

	return new Point(x, y);
};
const drawMFovPoint = {
	mfovX: 3140214,
	mfovY: 7698036,
	areaNo: 1,
} satisfies MFovDrawInfo;

describe("useSFovThumbnailDrawInfo", () => {
	beforeEach(() => {
		useIdwSpy.mockReturnValue({
			idw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: testToDrawChipIndex,
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: testToDrawChipPoint,
			getMFovPixSize: vi.fn(),
			getSFovPixSize,
			getSFovSize: vi.fn(),
		});
		useMapInfoSpy.mockReturnValue({
			scale: 0,
			displayViewArea: {
				leftTopPoint: new Point(),
				rightBottomPoint: new Point(),
			},
			setMapDisplayPoint: vi.fn(),
			setScale: vi.fn(),
			mFovDrawInfoForSFovMap: new Map([[1, drawMFovPoint]]),
			updateDrawMFovPointInfos: vi.fn(),
		});
		useMapSFovsSpy.mockReturnValue({
			sFovListOfDisplayedMFovAtThatMoment: [
				{
					imageid: 1,
					mfovno: 1,
					sfovno: 1,
					areano: 1,
					seqno: 1,
					indexX: 1,
					indexY: 1,
					coordX: 1,
					coordY: 1,
					defectNum: 1,
				},
			],
			drawMFovNos: [],
			setDrawMFovNos: vi.fn(),
			sFovListOfDisplayedMFovAtAllTime: [
				{
					imageid: 1,
					mfovno: 1,
					sfovno: 1,
					areano: 1,
					seqno: 1,
					indexX: 1,
					indexY: 1,
					coordX: 1,
					coordY: 1,
					defectNum: 1,
				},
			],
		});
		useChipMapInfoSpy.mockReturnValue({
			chipMapInfo: {
				pixelSizeX: 62,
				pixelSizeY: 62,
				chipArrayCountX: 15,
				chipArrayCountY: 15,
				chipExist: [],
				scaleX: 10,
				scaleY: 10,
			},
		});
		useResultNameSpy.mockReturnValue({
			resultName,
			toolData,
			setResultName,
		});
		useFovListSpy.mockReturnValue({
			total: 0,
			fovList: [],
			pagination: { page: 0, pageSize: 10000 },
			selectedFov: undefined,
			selectedFovListForTraining: [],
			getFovByFovNo: vi.fn(),
		});
		getPickedFovImageIdListAtomSpy.mockReturnValue([]);

		selectedSFovImageIdSetReadAtomSpy.mockReturnValue(new Set([1]));

		useSFovsSpy.mockReturnValue({ sFovList: undefined });
	});

	afterEach(() => {
		vi.resetAllMocks();
		cleanup();
	});

	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("初期値確認", () => {
		useIdwSpy.mockReturnValue({
			idw: undefined,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: testToDrawChipIndex,
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize,
			getSFovSize: vi.fn(),
		});
		const { result } = renderHook(() => useSFovThumbnailDrawInfo(), {
			wrapper,
		});
		expect(result.current.sFovThumbnailDrawInfos).toStrictEqual([]);
		expect(result.current.getSelectedSFovDrawInfo()).toStrictEqual(undefined);
	});

	test("getSelectedSFovDrawInfoの確認", async () => {
		useMapSFovsSpy.mockReturnValue({
			sFovListOfDisplayedMFovAtThatMoment: [],
			drawMFovNos: [],
			setDrawMFovNos: vi.fn(),
			sFovListOfDisplayedMFovAtAllTime: [],
		});
		const updateData = {
			imageid: 1,
			mfovno: 2,
			sfovno: 1,
			areano: 1,
			seqno: 1,
			indexX: 100,
			indexY: 100,
			coordX: 100,
			coordY: 100,
			defectNum: 100,
		};

		useFovListSpy.mockReturnValue({
			total: 0,
			fovList: [],
			pagination: { page: 0, pageSize: 10000 },
			selectedFov: updateData,
			selectedFovListForTraining: [],
			getFovByFovNo: vi.fn(),
		});
		const { result } = renderHook(
			() => {
				const { getSelectedSFovDrawInfo } = useSFovThumbnailDrawInfo();
				return { getSelectedSFovDrawInfo };
			},
			{ wrapper },
		);

		await waitFor(() => {
			expect(result.current.getSelectedSFovDrawInfo()).toStrictEqual({
				point: new Point(-0.018612399999999998, -0.01609365),
				width: 0.037224799999999995,
				height: 0.0321873,
			});
		});
	});

	test("getSelectedSFovDrawInfoListの確認", () => {
		useMapSFovsSpy.mockReturnValue({
			sFovListOfDisplayedMFovAtThatMoment: [
				{
					imageid: 1,
					mfovno: 1,
					sfovno: 1,
					areano: 1,
					seqno: 1,
					indexX: 1,
					indexY: 1,
					coordX: 1,
					coordY: 1,
					defectNum: 1,
				},
			],
			drawMFovNos: [],
			setDrawMFovNos: vi.fn(),
			sFovListOfDisplayedMFovAtAllTime: [
				{
					imageid: 1,
					mfovno: 1,
					sfovno: 1,
					areano: 1,
					seqno: 1,
					indexX: 1,
					indexY: 1,
					coordX: 1,
					coordY: 1,
					defectNum: 1,
				},
			],
		});
		const { result } = renderHook(
			() => {
				const { getSelectedSFovDrawInfoList } = useSFovThumbnailDrawInfo();
				return { getSelectedSFovDrawInfoList };
			},
			{ wrapper },
		);

		expect(result.current.getSelectedSFovDrawInfoList()).toStrictEqual([
			{
				point: new Point(505.716051, 410.11999475),
				width: 0.037224799999999995,
				height: 0.0321873,
			},
		]);
	});

	test("getSelectedSFovDrawInfoListの確認(Pickedあり)", () => {
		getPickedFovImageIdListAtomSpy.mockReturnValue([1]);
		useMapSFovsSpy.mockReturnValue({
			sFovListOfDisplayedMFovAtThatMoment: [
				{
					imageid: 1,
					mfovno: 1,
					sfovno: 1,
					areano: 1,
					seqno: 1,
					indexX: 1,
					indexY: 1,
					coordX: 1,
					coordY: 1,
					defectNum: 1,
				},
			],
			drawMFovNos: [],
			setDrawMFovNos: vi.fn(),
			sFovListOfDisplayedMFovAtAllTime: [
				{
					imageid: 1,
					mfovno: 1,
					sfovno: 1,
					areano: 1,
					seqno: 1,
					indexX: 1,
					indexY: 1,
					coordX: 1,
					coordY: 1,
					defectNum: 1,
				},
				{
					imageid: 2,
					mfovno: 1,
					sfovno: 2,
					areano: 1,
					seqno: 1,
					indexX: 1,
					indexY: 1,
					coordX: 1,
					coordY: 1,
					defectNum: 1,
				},
			],
		});
		const { result } = renderHook(
			() => {
				const { getSelectedSFovDrawInfoList } = useSFovThumbnailDrawInfo();
				return { getSelectedSFovDrawInfoList };
			},
			{ wrapper },
		);

		expect(result.current.getSelectedSFovDrawInfoList()).toStrictEqual([
			{
				point: new Point(505.716051, 410.11999475),
				width: 0.037224799999999995,
				height: 0.0321873,
			},
		]);
	});

	test("useEffectの確認 Idwなし", () => {
		useIdwSpy.mockReturnValue({
			idw: undefined,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: testToDrawChipIndex,
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize,
			getSFovSize: vi.fn(),
		});
		const { result } = renderHook(() => useSFovThumbnailDrawInfo(), {
			wrapper,
		});
		expect(result.current.sFovThumbnailDrawInfos).toStrictEqual([]);
	});
	test("useEffectの確認 mapSFovsなし", () => {
		useMapSFovsSpy.mockReturnValue({
			sFovListOfDisplayedMFovAtThatMoment: [],
			drawMFovNos: [],
			setDrawMFovNos: vi.fn(),
			sFovListOfDisplayedMFovAtAllTime: [],
		});
		const { result } = renderHook(() => useSFovThumbnailDrawInfo(), {
			wrapper,
		});
		expect(result.current.sFovThumbnailDrawInfos).toStrictEqual([]);
	});
	test("useEffectの確認 mFovDrawInfoForSFovMapなし", () => {
		useMapSFovsSpy.mockReturnValue({
			sFovListOfDisplayedMFovAtThatMoment: [
				{
					imageid: 1,
					mfovno: 1,
					sfovno: 2,
					areano: 1,
					seqno: 1,
					indexX: 1,
					indexY: 1,
					coordX: 1,
					coordY: 1,
					defectNum: 1,
				},
			],
			drawMFovNos: [],
			setDrawMFovNos: vi.fn(),
			sFovListOfDisplayedMFovAtAllTime: [
				{
					imageid: 1,
					mfovno: 1,
					sfovno: 2,
					areano: 1,
					seqno: 1,
					indexX: 1,
					indexY: 1,
					coordX: 1,
					coordY: 1,
					defectNum: 1,
				},
			],
		});
		const { result } = renderHook(
			() => {
				const { sFovThumbnailDrawInfos } = useSFovThumbnailDrawInfo();
				return { sFovThumbnailDrawInfos };
			},
			{ wrapper },
		);
		expect(result.current.sFovThumbnailDrawInfos).toStrictEqual([]);
	});
	test("useEffectの確認 フォルダ形式異なる", () => {
		const { result } = renderHook(
			() => {
				const { sFovThumbnailDrawInfos } = useSFovThumbnailDrawInfo();
				return { sFovThumbnailDrawInfos };
			},
			{ wrapper },
		);
		expect(result.current.sFovThumbnailDrawInfos).toStrictEqual([]);
	});
	test("useEffectの確認 toolData無し", () => {
		const toolData = "";
		useResultNameSpy.mockReturnValue({ resultName, toolData, setResultName });
		const { result } = renderHook(
			() => {
				const { sFovThumbnailDrawInfos } = useSFovThumbnailDrawInfo();
				return { sFovThumbnailDrawInfos };
			},
			{ wrapper },
		);
		expect(result.current.sFovThumbnailDrawInfos).toStrictEqual([]);
	});

	test("useEffectの確認 drawMFovNos(描画対象mFOV)あり", async () => {
		useResultNameSpy.mockReturnValue({ resultName, toolData, setResultName });
		useMapSFovsSpy.mockReturnValue({
			sFovListOfDisplayedMFovAtThatMoment: [
				{
					imageid: 1,
					mfovno: 1,
					sfovno: 1,
					areano: 1,
					seqno: 1,
					indexX: 1,
					indexY: 1,
					coordX: 1,
					coordY: 1,
					defectNum: 1,
				},
			],
			drawMFovNos: [1],
			setDrawMFovNos: vi.fn(),
			sFovListOfDisplayedMFovAtAllTime: [
				{
					imageid: 1,
					mfovno: 1,
					sfovno: 1,
					areano: 1,
					seqno: 1,
					indexX: 1,
					indexY: 1,
					coordX: 1,
					coordY: 1,
					defectNum: 1,
				},
			],
		});
		const useSFovsSpy = vi.spyOn(useSFovs, "useSFovs");
		useSFovsSpy.mockReturnValue({ sFovList: sfovs });

		const { result } = renderHook(
			() => {
				const { sFovThumbnailDrawInfos } = useSFovThumbnailDrawInfo();
				return { sFovThumbnailDrawInfos };
			},
			{ wrapper },
		);

		await waitFor(() => {
			expect(result.current.sFovThumbnailDrawInfos).toStrictEqual([
				{
					imageid: 1,
					height: 0.0321873,
					imageUrl: "/tool-data/tooldata/1-1-sem.png",
					spriteSheetUrl: "/tool-data/tooldata/1-sprite.png",
					isSelected: false,
					mfovImagePoints: new Point(505.716051, 410.11999475),
					mfovno: 1,
					sfovno: 1,
					indexX: 1,
					indexY: 1,
					width: 0.037224799999999995,
				},
			]);
		});
	});

	test("selectedMFovImageListForTrainingの確認", async () => {
		useResultNameSpy.mockReturnValue({ resultName, toolData, setResultName });
		useMapSFovsSpy.mockReturnValue({
			sFovListOfDisplayedMFovAtThatMoment: [
				{
					imageid: 1,
					mfovno: 1,
					sfovno: 1,
					areano: 1,
					seqno: 1,
					indexX: 1,
					indexY: 1,
					coordX: 1,
					coordY: 1,
					defectNum: 1,
				},
				{
					imageid: 2,
					mfovno: 1,
					sfovno: 2,
					areano: 1,
					seqno: 1,
					indexX: 1,
					indexY: 1,
					coordX: 1,
					coordY: 1,
					defectNum: 1,
				},
			],
			drawMFovNos: [1],
			setDrawMFovNos: vi.fn(),
			sFovListOfDisplayedMFovAtAllTime: [
				{
					imageid: 1,
					mfovno: 1,
					sfovno: 1,
					areano: 1,
					seqno: 1,
					indexX: 1,
					indexY: 1,
					coordX: 1,
					coordY: 1,
					defectNum: 1,
				},
				{
					imageid: 2,
					mfovno: 1,
					sfovno: 2,
					areano: 1,
					seqno: 1,
					indexX: 1,
					indexY: 1,
					coordX: 1,
					coordY: 1,
					defectNum: 1,
				},
			],
		});
		const useSFovsSpy = vi.spyOn(useSFovs, "useSFovs");
		useSFovsSpy.mockReturnValue({ sFovList: sfovs });

		const { result } = renderHook(
			() => {
				const { sFovThumbnailDrawInfos, selectedMFovImageListForTraining } =
					useSFovThumbnailDrawInfo();
				return { sFovThumbnailDrawInfos, selectedMFovImageListForTraining };
			},
			{ wrapper },
		);

		await waitFor(() => {
			expect(result.current.selectedMFovImageListForTraining).toStrictEqual([
				{
					imageid: 1,
					height: 0.0321873,
					imageUrl: "/tool-data/tooldata/1-1-sem.png",
					spriteSheetUrl: "/tool-data/tooldata/1-sprite.png",
					isSelected: false,
					mfovImagePoints: new Point(505.716051, 410.11999475),
					mfovno: 1,
					sfovno: 1,
					indexX: 1,
					indexY: 1,
					width: 0.037224799999999995,
				},
			]);
		});
	});
});
