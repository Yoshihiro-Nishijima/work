import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

// pixi.Point をテストで簡易モック化して同期的に利用する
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
import { Provider } from "jotai";
import { Point } from "pixi.js";
import { afterEach, describe, expect, test, vi } from "vitest";
import { WaferMap } from "~/features/map/components";
import * as useWaferMap from "~/features/map/hooks";
import * as useIdw from "~/features/map/hooks";
import * as useChipDefects from "~/features/map/hooks";
import type { Idw } from "~/features/map/types";
import * as useMapSelectionStatus from "~/features/misc/hooks/useMapSelectionStatus";

const useWaferMapSpy = vi.spyOn(useWaferMap, "useWaferMap");
const updateSelectedChip = vi.fn();
useWaferMapSpy.mockReturnValue({
	updateSelectedChip,
});

const useChipDefectsSpy = vi.spyOn(useChipDefects, "useChipDefects");
useChipDefectsSpy.mockReturnValue({
	enableChipSet: new Set<string>(),
	chipColorMap: new Map<string, string>(),
});

const useSelectedChipValueSpy = vi.spyOn(
	useMapSelectionStatus,
	"useSelectedChipValue",
);

const getContextSpy = vi.spyOn(HTMLCanvasElement.prototype, "getContext");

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
	chipExist: [],
	inspectionArea: [],
};
const toDrawChipIndex = (drawChipIndex: Point): Point => {
	const xIndex = drawChipIndex.x - testDataIdw.mapOrigin.x;
	const yIndex =
		testDataIdw.chipArray.y - 1 - drawChipIndex.y - testDataIdw.mapOrigin.y;
	return new Point(xIndex, yIndex);
};

const idwObj = {
	idw: testDataIdw,
	toIdwChipIndex: vi.fn(),
	toDrawChipIndex,
	calcDrawChipIndex: vi.fn(),
	toDrawChipPoint: vi.fn(),
	getMFovPixSize: vi.fn(),
	getSFovPixSize: vi.fn(),
	getSFovSize: vi.fn(),
};

const mapAreaWidth = 245;
const mapAreaHeight = 245;

// Canvas のコンテキストをシンプルにモックするヘルパー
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

// ref関連はuseRef設定が必要なためskip
describe("WaferMap Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("idwが存在する場合", async () => {
		// Arrange: idwを返すようにモック
		const mockCtx = createMockContext();
		getContextSpy.mockReturnValue(mockCtx);
		useIdwSpy.mockReturnValue(idwObj);

		// Act: コンポーネントを描画
		render(
			<WaferMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
			{ wrapper },
		);

		// Assert: Wafer/Chipキャンバスが存在し、選択更新は呼ばれていない
		const wafer = screen.getByTestId("WaferCanvas");
		const chip = screen.getByTestId("ChipCanvas");
		expect(wafer).not.toBeNull();
		expect(chip).not.toBeNull();

		// Assert: drawCanvasが呼ばれ、canvasの描画メソッドが実行される
		await waitFor(() => {
			expect(mockCtx.beginPath).toHaveBeenCalled();
			expect(mockCtx.arc).toHaveBeenCalled();
			expect(mockCtx.stroke).toHaveBeenCalled();
			expect(mockCtx.strokeRect).toHaveBeenCalled();
		});
	});

	test("idwがundefinedの場合", async () => {
		// Arrange: idwがundefinedを返す
		const mockCtx = createMockContext();
		getContextSpy.mockReturnValue(mockCtx);
		useIdwSpy.mockReturnValue({ ...idwObj, idw: undefined });

		// Act: 描画
		render(
			<WaferMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
			{ wrapper },
		);

		// Assert
		const wafer = screen.getByTestId("WaferCanvas");
		const chip = screen.getByTestId("ChipCanvas");
		expect(wafer).not.toBeNull();
		expect(chip).not.toBeNull();

		// Assert: drawCanvasが呼ばれず、canvasの描画メソッドが実行されない
		await waitFor(() => {
			expect(mockCtx.beginPath).not.toHaveBeenCalled();
			expect(mockCtx.arc).not.toHaveBeenCalled();
			expect(mockCtx.stroke).not.toHaveBeenCalled();
			expect(mockCtx.strokeRect).not.toHaveBeenCalled();
		});
	});

	test("waferCanvas.getContext('2d')がnullの場合", async () => {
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

		useIdwSpy.mockReturnValue({ ...idwObj });
		useChipDefectsSpy.mockReturnValue({
			enableChipSet: new Set<string>(["1,1"]),
			chipColorMap: new Map<string, string>(),
		});

		// Act
		render(
			<WaferMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
			{ wrapper },
		);

		// Assert: waferCanvas.getContext が null を返すと drawCanvas は早期 return
		await waitFor(() => {
			expect(mockGetContext).toHaveBeenCalledTimes(1);
			expect(ctxWafer.beginPath).not.toHaveBeenCalled();
			expect(ctxChip.beginPath).not.toHaveBeenCalled();
		});
	});

	test("chipCanvas.getContext('2d')がnullの場合", async () => {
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

		useIdwSpy.mockReturnValue({ ...idwObj });
		useChipDefectsSpy.mockReturnValue({
			enableChipSet: new Set<string>(["1,1"]),
			chipColorMap: new Map<string, string>(),
		});

		// Act
		render(
			<WaferMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
			{ wrapper },
		);

		// Assert: chipCanvas.getContext が null を返すと drawCanvas は早期 return
		await waitFor(() => {
			expect(mockGetContext).toHaveBeenCalledTimes(2);
			expect(ctxWafer.beginPath).not.toHaveBeenCalled();
			expect(ctxChip.beginPath).not.toHaveBeenCalled();
		});
	});

	test("chipExistが'1'でenableChipSetに含まれる場合", async () => {
		// Arrange: chipExistに値を設定し、enableChipSetに座標を含める
		const testIdw = {
			...testDataIdw,
			chipExist: ["111", "111", "111"],
			chipArray: { x: 3, y: 3 },
		} as Idw;
		const mockCtx = createMockContext();
		getContextSpy.mockReturnValue(mockCtx);
		useIdwSpy.mockReturnValue({
			...idwObj,
			idw: testIdw,
			toDrawChipIndex: vi.fn(
				(p: Point) =>
					new Point(p.x - testIdw.mapOrigin.x, p.y - testIdw.mapOrigin.y),
			),
		});
		useChipDefectsSpy.mockReturnValue({
			enableChipSet: new Set<string>(["1,1"]),
			chipColorMap: new Map(),
		});
		useSelectedChipValueSpy.mockReturnValue(undefined as unknown as Point);
		// Act
		render(
			<WaferMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
			{ wrapper },
		);

		// Assert: fillStyleがyellowに設定される
		await waitFor(() => {
			expect(mockCtx.fillStyle).toBe("yellow");
			expect(mockCtx.fillRect).toHaveBeenCalled();
		});
	});

	test("chipExistが'1'だがenableChipSetに含まれない場合", async () => {
		// Arrange: chipExistに'1'を設定するが、enableChipSetは空
		const testIdw = {
			...testDataIdw,
			chipExist: ["111", "111", "111"],
			chipArray: { x: 3, y: 3 },
		} as Idw;
		const mockCtx = createMockContext();
		getContextSpy.mockReturnValue(mockCtx);
		useIdwSpy.mockReturnValue({
			...idwObj,
			idw: testIdw,
			toDrawChipIndex: vi.fn(
				(p: Point) =>
					new Point(p.x - testIdw.mapOrigin.x, p.y - testIdw.mapOrigin.y),
			),
		});
		useChipDefectsSpy.mockReturnValue({
			enableChipSet: new Set<string>(),
			chipColorMap: new Map(),
		});
		useSelectedChipValueSpy.mockReturnValue(undefined as unknown as Point);

		// Act
		render(
			<WaferMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
			{ wrapper },
		);

		// Assert: fillStyleがyellowに設定されない
		await waitFor(() => {
			expect(mockCtx.fillStyle).not.toBe("yellow");
			expect(mockCtx.fillRect).not.toHaveBeenCalled();
		});
	});

	test("chipExistが'1'でない場合", async () => {
		// Arrange: chipExistに'0'を設定
		const testIdw = {
			...testDataIdw,
			chipExist: ["000", "000", "000"],
			chipArray: { x: 3, y: 3 },
		} as Idw;
		const mockCtx = createMockContext();
		getContextSpy.mockReturnValue(mockCtx);
		useIdwSpy.mockReturnValue({
			...idwObj,
			idw: testIdw,
			toDrawChipIndex: vi.fn(
				(p: Point) =>
					new Point(p.x - testIdw.mapOrigin.x, p.y - testIdw.mapOrigin.y),
			),
		});
		useChipDefectsSpy.mockReturnValue({
			enableChipSet: new Set<string>(),
			chipColorMap: new Map(),
		});
		useSelectedChipValueSpy.mockReturnValue(undefined as unknown as Point);

		// Act
		render(
			<WaferMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
			{ wrapper: ({ children }) => <Provider>{children}</Provider> },
		);

		// Assert
		await waitFor(() => {
			expect(mockCtx.fillStyle).toBe("rgba(0, 0, 0, 0.3)");
			expect(mockCtx.fillRect).toHaveBeenCalled();
		});
	});

	test("selectedChipがnullの場合", async () => {
		// Arrange: selectedChipがundefined
		const testIdw = {
			...testDataIdw,
			chipExist: ["111", "111", "111"],
			chipArray: { x: 3, y: 3 },
		} as Idw;
		const mockCtx = createMockContext();
		getContextSpy.mockReturnValue(mockCtx);
		useIdwSpy.mockReturnValue({
			...idwObj,
			idw: testIdw,
			toDrawChipIndex: vi.fn(
				(p: Point) =>
					new Point(p.x - testIdw.mapOrigin.x, p.y - testIdw.mapOrigin.y),
			),
		});
		useChipDefectsSpy.mockReturnValue({
			enableChipSet: new Set<string>(["1,1"]),
			chipColorMap: new Map(),
		});
		useSelectedChipValueSpy.mockReturnValue(undefined as unknown as Point);

		// Act
		render(
			<WaferMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
			{ wrapper },
		);

		// Assert: limeやgreenに設定されない
		await waitFor(() => {
			expect(mockCtx.fillStyle).not.toBe("lime");
			expect(mockCtx.strokeStyle).not.toBe("green");
		});
	});

	test("selectedChipがnullでない場合", async () => {
		// Arrange: selectedChipが存在する
		const testIdw = {
			...testDataIdw,
			chipExist: ["111", "111", "111"],
			chipArray: { x: 3, y: 3 },
		} as Idw;
		const mockCtx = createMockContext();
		getContextSpy.mockReturnValue(mockCtx);
		useIdwSpy.mockReturnValue({
			...idwObj,
			idw: testIdw,
			toDrawChipIndex: vi.fn(
				(p: Point) =>
					new Point(p.x - testIdw.mapOrigin.x, p.y - testIdw.mapOrigin.y),
			),
		});
		useChipDefectsSpy.mockReturnValue({
			enableChipSet: new Set<string>(["1,1"]),
			chipColorMap: new Map(),
		});
		useSelectedChipValueSpy.mockReturnValue(new Point(1, 1));

		// Act
		render(
			<WaferMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
			{ wrapper },
		);

		// Assert: limeとgreenに設定され、fillRect/strokeRectが呼ばれる
		await waitFor(() => {
			expect(mockCtx.fillStyle).toBe("lime");
			expect(mockCtx.strokeStyle).toBe("green");
			expect(mockCtx.fillRect).toHaveBeenCalled();
			expect(mockCtx.strokeRect).toHaveBeenCalled();
		});
	});

	test("onClickChipを動作させたときにidwがundefinedの場合", async () => {
		// Arrange: idwがundefined
		const mockCtx = createMockContext();
		getContextSpy.mockReturnValue(mockCtx);
		useIdwSpy.mockReturnValue({ ...idwObj, idw: undefined });

		// Act
		render(
			<WaferMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
			{ wrapper: ({ children }) => <Provider>{children}</Provider> },
		);

		const canvas = screen.getByTestId("ChipCanvas");
		const user = userEvent.setup();
		await user.click(canvas);

		// Assert: updateSelectedChipが呼ばれない
		expect(updateSelectedChip).not.toHaveBeenCalled();
	});

	test("onClickChipを動作させたときにidwがundefinedでない場合", async () => {
		// Arrange
		const testIdw = {
			...testDataIdw,
			chipExist: ["111", "111", "111"],
			chipArray: { x: 3, y: 3 },
		} as Idw;
		const mockCtx = createMockContext();
		getContextSpy.mockReturnValue(mockCtx);
		useIdwSpy.mockReturnValue({
			...idwObj,
			idw: testIdw,
			toDrawChipIndex: vi.fn(
				(p: Point) =>
					new Point(p.x - testIdw.mapOrigin.x, p.y - testIdw.mapOrigin.y),
			),
		});

		// Act
		render(
			<WaferMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
			{ wrapper: ({ children }) => <Provider>{children}</Provider> },
		);

		const canvas = screen.getByTestId("ChipCanvas");
		const user = userEvent.setup();
		await user.click(canvas);

		// Assert: updateSelectedChipが座標(0, 0)で呼ばれる
		expect(updateSelectedChip).toHaveBeenCalledWith(new Point(0, 0));
	});
});
