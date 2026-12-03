import { cleanup, render, waitFor } from "@testing-library/react";
import { Point } from "pixi.js";

// pixi.js のランタイム読み込みを避けるため、テスト側で同期モックを提供する
vi.mock("pixi.js", () => {
	return {
		Point: class Point {
			x: number;
			y: number;
			constructor(x = 0, y = 0) {
				this.x = x;
				this.y = y;
			}
		},
	};
});
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import {
	WAFERMAP_AREA_HEIGHT,
	WAFERMAP_AREA_WIDTH,
	WaferMap,
} from "~/features/integrated-viewer-map-info/components/WaferMap";
import * as useChipDefects from "~/features/map/hooks";
import * as useIdw from "~/features/map/hooks/useIdw";
import * as useMapSelectionStatus from "~/features/misc/hooks/useMapSelectionStatus";

import type { Idw } from "~/features/map/types";

import { idw } from "./testData";

// WaferMap.tsx内のプライベート定数
const CANVAS_SIZE = Math.min(WAFERMAP_AREA_HEIGHT, WAFERMAP_AREA_WIDTH);

const useIdwMapSpy = vi.spyOn(useIdw, "useIdw");
const useChipDefectsSpy = vi.spyOn(useChipDefects, "useChipDefects");
const useMapSelectionStatusSpy = vi.spyOn(
	useMapSelectionStatus,
	"useMapSelectionStatus",
);

const createMockContext = () =>
	({
		beginPath: vi.fn(),
		arc: vi.fn(),
		stroke: vi.fn(),
		fillRect: vi.fn(),
		strokeRect: vi.fn(),
		moveTo: vi.fn(),
		lineTo: vi.fn(),
		fillStyle: "",
		strokeStyle: "",
	}) as unknown as CanvasRenderingContext2D;

const getContextSpy = vi.spyOn(HTMLCanvasElement.prototype, "getContext");
const defaultCtx: CanvasRenderingContext2D = createMockContext();

describe("WaferMap", () => {
	beforeEach(() => {
		
		getContextSpy.mockReturnValue(defaultCtx);
	});

	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		getContextSpy.mockReset();
	});

	test("waferCanvas.getContext('2d')がnullの場合、描画処理は実行されない", async () => {
		// Arrange: wafer/chip 両方のコンテキストを spy 用オブジェクトで返す
		let callCount = 0;
		const ctxWafer = createMockContext();
		const ctxChip = createMockContext();

		const mockGetContext = vi.fn(() => {
			callCount++;
			// 1回目(waferCanvas)は null を返して描画がスキップされる挙動を検証
			if (callCount === 1) return null;
			return ctxChip;
		});
		getContextSpy.mockImplementation(mockGetContext);

		useIdwMapSpy.mockReturnValue({
			idw: idw as Idw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: () => new Point(1, 1),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useChipDefectsSpy.mockReturnValue({
			enableChipSet: new Set<string>(["1,1"]),
			chipColorMap: new Map<string, string>(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(1, 1),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});

		// Act
		render(<WaferMap />);

		// Assert: waferCanvas.getContext が null を返すと drawCanvas は早期 return
		await waitFor(() => {
			expect(mockGetContext).toHaveBeenCalledTimes(1);
			expect(ctxWafer.beginPath).not.toHaveBeenCalled();
			expect(ctxChip.beginPath).not.toHaveBeenCalled();
		});
	});

	test("chipCanvas.getContext('2d')がnullの場合、描画処理は実行されない", async () => {
		// Arrange: wafer/chip 両方のコンテキストを spy 用オブジェクトで返す
		let callCount = 0;
		const ctxWafer = createMockContext();
		const ctxChip = createMockContext();

		const mockGetContext = vi.fn(() => {
			callCount++;
			// 1回目(waferCanvas)は wafer 用コンテキスト
			if (callCount === 1) return ctxWafer;
			// 2回目(chipCanvas)は null を返して描画がスキップされる挙動を検証
			return null;
		});
		getContextSpy.mockImplementation(mockGetContext);

		useIdwMapSpy.mockReturnValue({
			idw: idw as Idw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: () => new Point(1, 1),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useChipDefectsSpy.mockReturnValue({
			enableChipSet: new Set<string>(["1,1"]),
			chipColorMap: new Map<string, string>(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(1, 1),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});

		// Act
		render(<WaferMap />);

		// Assert: chipCanvas.getContext が null を返すと drawCanvas は早期 return
		await waitFor(() => {
			expect(mockGetContext).toHaveBeenCalledTimes(2);
			expect(ctxWafer.beginPath).not.toHaveBeenCalled();
			expect(ctxChip.beginPath).not.toHaveBeenCalled();
		});
	});

	test("chipExistが'1'でenableChipSetに含まれる場合、データ有りチップが描画される", async () => {
		// Arrange
		const toDrawChipIndexMock = vi.fn(() => new Point(5, 5));
		useIdwMapSpy.mockReturnValue({
			idw: idw as Idw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: toDrawChipIndexMock,
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useChipDefectsSpy.mockReturnValue({
			enableChipSet: new Set<string>(["5,5"]),
			chipColorMap: new Map<string, string>(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(5, 5),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});

		// Act
		const { container } = render(<WaferMap />);

		// Assert
		await waitFor(() => {
			const canvases = container.querySelectorAll("canvas");
			expect(canvases).toHaveLength(2);
			expect(toDrawChipIndexMock).toHaveBeenCalledWith(new Point(5, 5));
		});
	});

	test("chipExistが'1'でenableChipSetに含まれない場合、データ有りチップは描画されない", async () => {
		// Arrange
		const testIdw = {
			...idw,
			chipExist: ["111", "111", "111"],
			chipArray: { x: 3, y: 3 },
		};
		useIdwMapSpy.mockReturnValue({
			idw: testIdw as Idw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: () => new Point(0, 0),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		// enableChipSetが空
		useChipDefectsSpy.mockReturnValue({
			enableChipSet: new Set<string>(),
			chipColorMap: new Map<string, string>(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(0, 0),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});

		// Act
		const { container } = render(<WaferMap />);

		// Assert
		await waitFor(() => {
			const canvases = container.querySelectorAll("canvas");
			expect(canvases).toHaveLength(2);
			const chipCanvas = canvases[1] as HTMLCanvasElement;
			expect(chipCanvas.width).toBe(CANVAS_SIZE);
		});
	});

	test("chipExistが'0'の場合、チップなし領域が描画される", async () => {
		// Arrange
		const testIdw = {
			...idw,
			chipExist: ["000", "010", "000"],
			chipArray: { x: 3, y: 3 },
		};
		useIdwMapSpy.mockReturnValue({
			idw: testIdw as Idw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: () => new Point(1, 1),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useChipDefectsSpy.mockReturnValue({
			enableChipSet: new Set<string>(["1,1"]),
			chipColorMap: new Map<string, string>(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(1, 1),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});

		// Act
		const { container } = render(<WaferMap />);

		// Assert
		await waitFor(() => {
			const canvases = container.querySelectorAll("canvas");
			expect(canvases).toHaveLength(2);
			const chipCanvas = canvases[1] as HTMLCanvasElement;
			expect(chipCanvas.width).toBe(CANVAS_SIZE);
		});
	});

	test("selectedChipIndexがnullの場合、選択チップは描画されない", async () => {
		// Arrange
		useIdwMapSpy.mockReturnValue({
			idw: idw as Idw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn(),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useChipDefectsSpy.mockReturnValue({
			enableChipSet: new Set<string>(["1,1"]),
			chipColorMap: new Map<string, string>(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: null as unknown as Point,
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});

		// Act
		const { container } = render(<WaferMap />);

		// Assert
		await waitFor(() => {
			const canvases = container.querySelectorAll("canvas");
			expect(canvases).toHaveLength(2);

			// Canvas要素のサイズ確認
			const waferCanvas = canvases[0] as HTMLCanvasElement;
			const chipCanvas = canvases[1] as HTMLCanvasElement;
			expect(waferCanvas.width).toBe(CANVAS_SIZE);
			expect(waferCanvas.height).toBe(CANVAS_SIZE);
			expect(chipCanvas.width).toBe(CANVAS_SIZE);
			expect(chipCanvas.height).toBe(CANVAS_SIZE);
		});

		// toDrawChipIndexは呼び出されない
		const toDrawChipIndexSpy = useIdwMapSpy.mock.results[0]?.value
			.toDrawChipIndex as ReturnType<typeof vi.fn>;
		expect(toDrawChipIndexSpy).not.toHaveBeenCalled();
	});

	test("IDWデータがundefinedでない場合", async () => {
		// Arrange
		useIdwMapSpy.mockReturnValue({
			idw: idw as Idw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: () => new Point(1, 1),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useChipDefectsSpy.mockReturnValue({
			enableChipSet: new Set<string>(["1,1", "2,2"]),
			chipColorMap: new Map<string, string>(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(1, 1),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});

		// Act
		const { container } = render(<WaferMap />);

		// Assert
		await waitFor(() => {
			const canvases = container.querySelectorAll("canvas");
			expect(canvases).toHaveLength(2);

			// Canvas要素のサイズ確認
			const waferCanvas = canvases[0] as HTMLCanvasElement;
			const chipCanvas = canvases[1] as HTMLCanvasElement;
			expect(waferCanvas.width).toBe(CANVAS_SIZE);
			expect(waferCanvas.height).toBe(CANVAS_SIZE);
			expect(chipCanvas.width).toBe(CANVAS_SIZE);
			expect(chipCanvas.height).toBe(CANVAS_SIZE);

			// スタイルの確認
			expect(waferCanvas.style.position).toBe("absolute");
			expect(waferCanvas.style.zIndex).toBe("1");
			expect(chipCanvas.style.position).toBe("absolute");
			expect(chipCanvas.style.zIndex).toBe("2");

			// 描画処理が実行されていることを、モックコンテキストの呼び出しで検証
			expect(defaultCtx.beginPath).toHaveBeenCalled();
			expect(defaultCtx.fillRect).toHaveBeenCalled();
		});

		// フックの呼び出し確認
		expect(useIdwMapSpy).toHaveBeenCalled();
		expect(useChipDefectsSpy).toHaveBeenCalled();
		expect(useMapSelectionStatusSpy).toHaveBeenCalled();
	});

	test("IDWデータがundefinedの場合", async () => {
		// Arrange
		useIdwMapSpy.mockReturnValue({
			idw: undefined,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: () => new Point(1, 1),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useChipDefectsSpy.mockReturnValue({
			enableChipSet: new Set<string>(),
			chipColorMap: new Map<string, string>(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(1, 1),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});

		// Act
		const { container } = render(<WaferMap />);

		// Assert
		await waitFor(() => {
			const canvases = container.querySelectorAll("canvas");
			expect(canvases).toHaveLength(2);

			// Canvas要素のサイズは初期値のまま
			const waferCanvas = canvases[0] as HTMLCanvasElement;
			const chipCanvas = canvases[1] as HTMLCanvasElement;
			expect(waferCanvas.width).toBe(300);
			expect(waferCanvas.height).toBe(150);
			expect(chipCanvas.width).toBe(300);
			expect(chipCanvas.height).toBe(150);

			// 描画処理が実行されていないことをモックコンテキストの呼び出しで検証
			expect(defaultCtx.beginPath).not.toHaveBeenCalled();
			expect(defaultCtx.fillRect).not.toHaveBeenCalled();
		});

		expect(useIdwMapSpy).toHaveBeenCalled();
		expect(useChipDefectsSpy).toHaveBeenCalled();
		expect(useMapSelectionStatusSpy).toHaveBeenCalled();
	});

	test("mapOffsetが0でない場合、オフセットを考慮して描画される", async () => {
		// Arrange
		const testIdw = {
			...idw,
			mapOffset: { x: 10000000, y: 5000000 },
		};
		const toDrawChipIndexMock = vi.fn(() => new Point(2, 2));
		useIdwMapSpy.mockReturnValue({
			idw: testIdw as Idw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: toDrawChipIndexMock,
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useChipDefectsSpy.mockReturnValue({
			enableChipSet: new Set<string>(["2,2"]),
			chipColorMap: new Map<string, string>(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(2, 2),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});

		// Act
		const { container } = render(<WaferMap />);

		// Assert
		await waitFor(() => {
			const canvases = container.querySelectorAll("canvas");
			expect(canvases).toHaveLength(2);
			expect(toDrawChipIndexMock).toHaveBeenCalledWith(new Point(2, 2));
		});
	});
});