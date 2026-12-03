import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import {
	MAP_DEFAULT_SCALE,
	type MFovDrawInfo,
	isChipMapDisplayLevel,
	isMFovHexDisplayLevel,
	isSFovThumbnailDisplayLevel,
	scaleAtom,
	useDefectMapInfo,
	useMFovMapInfo,
	useMapDisplay,
	useMapInfo,
	useWaferMapInfo,
} from "~/features/integrated-viewer-map/hooks/useMapInfo";
import type { DisplayPoint } from "~/features/integrated-viewer-map/types";
import * as useMapSelectionStatus from "~/features/misc/hooks/useMapSelectionStatus";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

// useMapInfo　のローカル定数
const MAP_DRAW_MFOV_SCALE = 12;
const MAP_DRAW_SFOV_THUMBNAIL = 1500;
const MAP_DEFECT_LV2_SCALE = 50;
const COLORMAP_SHOW_THRESHOLD = 5;
const BASE_MFOV_HEX_LINE_THICKNESS = 0.1;
const BASE_MFOV_HEX_LINE_RATIO = 3;
const CHANGE_THICKNESS_MFOV_HEX_LINE_RATIO = 50;
const DEFECTS_POINT_RADIUS = 1;
const BASE_CHIP_LINE_THICKNESS = 2;
const BASE_CHIP_LINE_RATIO = 2;
const CHANGE_THICKNESS_CHIP_LINE_RATIO = 50;

const scaleAtomSpy = vi.spyOn(scaleAtom, "read");

const useMapSelectionStatusSpy = vi.spyOn(
	useMapSelectionStatus,
	"useMapSelectionStatus",
);
const defaultMapSeectionStatus = {
	selectedChipIndex: new Point(),
	setSelectedChipIndex: vi.fn(),
	selectedSfovPixelPoint: undefined,
	selectedDefectPixelPoint: undefined,
	isFirstSelect: false,
	setIsFirstSelect: vi.fn(),
};
const renderMapDisplay = () =>
	renderHook(
		() => {
			const { setMapDisplayPoint } = useMapInfo();
			return { setMapDisplayPoint, ...useMapDisplay() };
		},
		{
			wrapper,
		},
	);
const displayViewArea = {
	canvasMinX: 10,
	canvasMaxX: 20,
	canvasMinY: 30,
	canvasMaxY: 40,
};

describe("useMapInfo", () => {
	afterEach(() => {
		useMapSelectionStatusSpy.mockReset();
		scaleAtomSpy.mockReset();
		cleanup();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("useMapInfo-初期値確認", async () => {
		const expectDisplayViewArea = {
			leftTopPoint: new Point(),
			rightBottomPoint: new Point(),
		};
		const expectMFovDrawInfoForSFov = new Map<number, MFovDrawInfo>();
		const { result } = renderHook(() => useMapInfo(), { wrapper });
		await waitFor(() => {
			expect(result.current.scale).toStrictEqual(MAP_DEFAULT_SCALE);
			expect(result.current.displayViewArea).toStrictEqual(
				expectDisplayViewArea,
			);
			expect(result.current.mFovDrawInfoForSFovMap).toStrictEqual(
				expectMFovDrawInfoForSFov,
			);
		});
	});

	test("useMapInfo-updateDrawMFovPointInfos確認", async () => {
		const { result, rerender } = renderHook(() => useMapInfo(), { wrapper });
		const testMFovDrawInfoForSFov = new Map<number, MFovDrawInfo>([
			[1, { mfovX: 1, mfovY: 1, areaNo: 1 }],
			[3, { mfovX: 3, mfovY: 3, areaNo: 3 }],
			[2, { mfovX: 2, mfovY: 2, areaNo: 2 }],
		]);
		result.current.updateDrawMFovPointInfos(testMFovDrawInfoForSFov);
		rerender();
		await waitFor(() => {
			expect(result.current.mFovDrawInfoForSFovMap).toStrictEqual(
				testMFovDrawInfoForSFov,
			);
		});
	});
	test("useMapInfo-setMapDisplayPoint確認", async () => {
		const { result, rerender } = renderHook(() => useMapInfo(), { wrapper });
		const testMapDisplayPoint: DisplayPoint = {
			canvasMinX: 10,
			canvasMaxX: 20,
			canvasMinY: 30,
			canvasMaxY: 40,
		};
		const expectDisplayViewArea = {
			leftTopPoint: new Point(
				testMapDisplayPoint.canvasMinX,
				testMapDisplayPoint.canvasMinY,
			),
			rightBottomPoint: new Point(
				testMapDisplayPoint.canvasMaxX,
				testMapDisplayPoint.canvasMaxY,
			),
		};

		result.current.setMapDisplayPoint(testMapDisplayPoint);
		rerender();
		await waitFor(() => {
			expect(result.current.displayViewArea).toStrictEqual(
				expectDisplayViewArea,
			);
		});
	});

	test("useDefectMapInfo-DefectPointRadius scaleがMAP_DEFECT_LV2_SCALE以下 ", () => {
		const scale = MAP_DEFECT_LV2_SCALE - 10;
		scaleAtomSpy.mockReturnValue(scale);
		const expectDefectPointRadius = (DEFECTS_POINT_RADIUS * 0.8) / scale;
		const expectDefectEmphasisPointRadius = 1.5 * expectDefectPointRadius;
		const { result } = renderHook(() => useDefectMapInfo(), { wrapper });
		expect(result.current.defectPointRadius).toEqual(expectDefectPointRadius);
		expect(result.current.defectEmphasisPointRadius).toEqual(
			expectDefectEmphasisPointRadius,
		);
	});

	test("useDefectMapInfo-DefectPointRadius scaleがMAP_DRAW_SFOV_THUMBNAIL以下 ", () => {
		const scale = MAP_DRAW_SFOV_THUMBNAIL - 10;
		scaleAtomSpy.mockReturnValue(scale);
		const expectDefectPointRadius = (DEFECTS_POINT_RADIUS * 1.5) / scale;
		const expectDefectEmphasisPointRadius = 1.5 * expectDefectPointRadius;
		const { result } = renderHook(() => useDefectMapInfo(), { wrapper });
		expect(result.current.defectPointRadius).toEqual(expectDefectPointRadius);
		expect(result.current.defectEmphasisPointRadius).toEqual(
			expectDefectEmphasisPointRadius,
		);
	});

	test("useDefectMapInfo-DefectPointRadius scaleがMAP_DRAW_SFOV_THUMBNAILより大きい ", () => {
		const scale = MAP_DRAW_SFOV_THUMBNAIL + 10;
		scaleAtomSpy.mockReturnValue(scale);
		const expectDefectPointRadius = DEFECTS_POINT_RADIUS / scale;
		const expectDefectEmphasisPointRadius = 1.5 * expectDefectPointRadius;
		const { result } = renderHook(() => useDefectMapInfo(), { wrapper });
		expect(result.current.defectPointRadius).toEqual(expectDefectPointRadius);
		expect(result.current.defectEmphasisPointRadius).toEqual(
			expectDefectEmphasisPointRadius,
		);
	});

	test.each([
		{ scale: COLORMAP_SHOW_THRESHOLD, multiplier: 0.5 },
		{ scale: COLORMAP_SHOW_THRESHOLD + 0.01, multiplier: 0.8 },
		{ scale: MAP_DEFECT_LV2_SCALE, multiplier: 0.8 },
		{ scale: MAP_DEFECT_LV2_SCALE + 0.01, multiplier: 2 },
		{ scale: MAP_DEFECT_LV2_SCALE * 3, multiplier: 2 },
		{ scale: MAP_DEFECT_LV2_SCALE * 3 + 0.01, multiplier: 1.5 },
		{ scale: MAP_DRAW_SFOV_THUMBNAIL, multiplier: 1.5 },
		{ scale: MAP_DRAW_SFOV_THUMBNAIL + 0.01, multiplier: 1 },
	])(
		"useDefectMapInfo-DefectPointRadius 境界scale $scale",
		({ scale, multiplier }) => {
			scaleAtomSpy.mockReturnValue(scale);
			const expectDefectPointRadius =
				(DEFECTS_POINT_RADIUS * multiplier) / scale;
			const { result } = renderHook(() => useDefectMapInfo(), { wrapper });
			expect(result.current.defectPointRadius).toEqual(expectDefectPointRadius);
			expect(result.current.defectEmphasisPointRadius).toEqual(
				1.5 * expectDefectPointRadius,
			);
		},
	);

	test("defectRoundSelector確認 useMFovMapInfo-mFovHexLineThickness確認", () => {
		const scale = 100;
		scaleAtomSpy.mockReturnValue(scale);
		const expectThickness =
			BASE_MFOV_HEX_LINE_THICKNESS /
			(BASE_MFOV_HEX_LINE_RATIO *
				Math.ceil(scale / CHANGE_THICKNESS_MFOV_HEX_LINE_RATIO));
		const { result } = renderHook(() => useMFovMapInfo(), {
			wrapper,
		});
		expect(result.current.mFovHexLineThickness).toEqual(expectThickness);
	});

	test("useMapDisplay-初期値確認", () => {
		useMapSelectionStatusSpy.mockReturnValue(defaultMapSeectionStatus);
		const { result } = renderMapDisplay();
		expect(result.current.displayCenterPoint).toStrictEqual(new Point());
	});

	test("useMapDisplay-enableMoveSelectedObjPoint確認 選択中なし", async () => {
		useMapSelectionStatusSpy.mockReturnValue(defaultMapSeectionStatus);
		const { result } = renderMapDisplay();
		result.current.setMapDisplayPoint(displayViewArea);
		await waitFor(() => {
			expect(result.current.enableMoveSelectedObjPoint).toBeFalsy();
		});
	});

	test("useMapDisplay-enableMoveSelectedObjPoint確認 選択中sFov表示中", async () => {
		useMapSelectionStatusSpy.mockReturnValue({
			...defaultMapSeectionStatus,
			selectedSfovPixelPoint: new Point(15, 35),
		});
		const { result } = renderMapDisplay();
		result.current.setMapDisplayPoint(displayViewArea);
		await waitFor(() => {
			expect(result.current.enableMoveSelectedObjPoint).toBeFalsy();
		});
	});

	test("useMapDisplay-enableMoveSelectedObjPoint確認 選択中sFov表示外", async () => {
		useMapSelectionStatusSpy.mockReturnValue({
			...defaultMapSeectionStatus,
			selectedSfovPixelPoint: new Point(25, 35),
		});
		const { result } = renderMapDisplay();
		result.current.setMapDisplayPoint(displayViewArea);
		await waitFor(() => {
			expect(result.current.enableMoveSelectedObjPoint).toBeTruthy();
		});
	});

	test("useMapDisplay-enableMoveSelectedObjPoint確認 選択中Defect表示中", async () => {
		useMapSelectionStatusSpy.mockReturnValue({
			...defaultMapSeectionStatus,
			selectedDefectPixelPoint: new Point(15, 35),
		});
		const { result } = renderMapDisplay();
		result.current.setMapDisplayPoint(displayViewArea);
		await waitFor(() => {
			expect(result.current.enableMoveSelectedObjPoint).toBeFalsy();
		});
	});

	test("useMapDisplay-enableMoveSelectedObjPoint確認 選択中Defect表示外", async () => {
		useMapSelectionStatusSpy.mockReturnValue({
			...defaultMapSeectionStatus,
			selectedDefectPixelPoint: new Point(25, 35),
		});
		const { result } = renderMapDisplay();
		result.current.setMapDisplayPoint(displayViewArea);
		await waitFor(() => {
			expect(result.current.enableMoveSelectedObjPoint).toBeTruthy();
		});
	});

	test("useMapDisplay-moveSelectedObjPoint確認 選択中表示外", async () => {
		useMapSelectionStatusSpy.mockReturnValue({
			...defaultMapSeectionStatus,
			selectedDefectPixelPoint: new Point(25, 35),
		});
		const { result } = renderMapDisplay();
		result.current.moveSelectedObjPoint();
		await waitFor(() => {
			// 初期値のまま
			expect(result.current.displayCenterPoint).toStrictEqual(new Point());
		});
	});

	test("useMapDisplay-moveSelectedObjPoint確認 選択中表示中", async () => {
		const selectedSfovPixelPoint = new Point(15, 35);
		useMapSelectionStatusSpy.mockReturnValue({
			...defaultMapSeectionStatus,
			selectedSfovPixelPoint,
		});
		const { result } = renderMapDisplay();
		result.current.moveSelectedObjPoint();
		await waitFor(() => {
			// 初期値のまま
			expect(result.current.displayCenterPoint).toStrictEqual(
				selectedSfovPixelPoint,
			);
		});
	});

	test("isSFovThumbnailDisplayLevel確認 sFovサムネイル表示レベルと同じ", () => {
		const scale = MAP_DRAW_SFOV_THUMBNAIL;
		scaleAtomSpy.mockReturnValue(scale);
		const { result } = renderHook(() => isSFovThumbnailDisplayLevel(), {
			wrapper,
		});
		expect(result.current).toBeTruthy();
	});

	test("isSFovThumbnailDisplayLevel確認　sFovサムネイル表示レベルとより大きい", () => {
		const scale = MAP_DRAW_SFOV_THUMBNAIL + 10;
		scaleAtomSpy.mockReturnValue(scale);
		const { result } = renderHook(() => isSFovThumbnailDisplayLevel(), {
			wrapper,
		});
		expect(result.current).toBeTruthy();
	});

	test("isSFovThumbnailDisplayLevel確認 sFovサムネイル表示レベル未満", () => {
		const scale = MAP_DRAW_SFOV_THUMBNAIL - 10;
		scaleAtomSpy.mockReturnValue(scale);
		const { result } = renderHook(() => isSFovThumbnailDisplayLevel(), {
			wrapper,
		});
		expect(result.current).toBeFalsy();
	});

	test("isMFovHexDisplayLevel確認 mFovHex表示レベルと同じ", () => {
		const scale = MAP_DRAW_MFOV_SCALE;
		scaleAtomSpy.mockReturnValue(scale);
		const { result } = renderHook(() => isMFovHexDisplayLevel(), {
			wrapper,
		});
		expect(result.current).toBeTruthy();
	});

	test("isMFovHexDisplayLevel確認 mFovHex表示レベルとより大きい", () => {
		const scale = MAP_DRAW_MFOV_SCALE + 10;
		scaleAtomSpy.mockReturnValue(scale);
		const { result } = renderHook(() => isMFovHexDisplayLevel(), {
			wrapper,
		});
		expect(result.current).toBeTruthy();
	});

	test("isMFovHexDisplayLevel確認 mFovHex表示レベル未満", () => {
		const scale = MAP_DRAW_MFOV_SCALE - 10;
		scaleAtomSpy.mockReturnValue(scale);
		const { result } = renderHook(() => isMFovHexDisplayLevel(), {
			wrapper,
		});
		expect(result.current).toBeFalsy();
	});

	test("isChipMapDisplayLevel確認 MFovMap表示レベル", () => {
		const scale = MAP_DRAW_SFOV_THUMBNAIL;
		scaleAtomSpy.mockReturnValue(scale);
		const { result } = renderHook(() => isChipMapDisplayLevel(), {
			wrapper,
		});
		expect(result.current).toBeFalsy();
	});

	test("isChipMapDisplayLevel確認 ChipMapLv2表示レベル", () => {
		const scale = MAP_DEFECT_LV2_SCALE;
		scaleAtomSpy.mockReturnValue(scale);
		const { result } = renderHook(() => isChipMapDisplayLevel(), {
			wrapper,
		});
		expect(result.current).toBeTruthy();
	});

	test("isChipMapDisplayLevel確認 ChipMapLv1表示レベル", () => {
		const scale = COLORMAP_SHOW_THRESHOLD;
		scaleAtomSpy.mockReturnValue(scale);
		const { result } = renderHook(() => isChipMapDisplayLevel(), {
			wrapper,
		});
		expect(result.current).toBeTruthy();
	});

	test("isChipMapDisplayLevel確認 WaferMap表示レベル", () => {
		const scale = COLORMAP_SHOW_THRESHOLD - 10;
		scaleAtomSpy.mockReturnValue(scale);
		const { result } = renderHook(() => isChipMapDisplayLevel(), {
			wrapper,
		});
		expect(result.current).toBeFalsy();
	});

	test("useWaferMapInfo確認 ChipMapLv1表示レベル", () => {
		const scale = COLORMAP_SHOW_THRESHOLD;
		scaleAtomSpy.mockReturnValue(scale);
		const expectThickness =
			BASE_CHIP_LINE_THICKNESS /
			(BASE_CHIP_LINE_RATIO *
				Math.ceil(scale / CHANGE_THICKNESS_CHIP_LINE_RATIO));
		const { result } = renderHook(() => useWaferMapInfo(), {
			wrapper,
		});
		expect(result.current.chipLineThickness).toEqual(expectThickness);
		expect(result.current.enabledWaferColorMap).toBeFalsy();
	});

	test("useWaferMapInfo確認 WaferMap表示レベル", () => {
		const scale = COLORMAP_SHOW_THRESHOLD - 10;
		scaleAtomSpy.mockReturnValue(scale);
		const expectThickness = BASE_CHIP_LINE_THICKNESS;
		const { result } = renderHook(() => useWaferMapInfo(), {
			wrapper,
		});
		expect(result.current.chipLineThickness).toEqual(expectThickness);
		expect(result.current.enabledWaferColorMap).toBeTruthy();
	});
});
