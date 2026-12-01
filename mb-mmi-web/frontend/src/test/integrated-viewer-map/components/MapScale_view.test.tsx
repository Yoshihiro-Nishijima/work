import { cleanup, render, screen } from "@testing-library/react";
import { Point } from "pixi.js";
import {
	afterAll,
	afterEach,
	describe,
	expect,
	test,
	vi,
	vitest,
} from "vitest";
import * as useMapAreaInfo from "~/features/integrated-viewer-map/hooks/useMapAreaInfo";
import * as useMapInfo from "~/features/integrated-viewer-map/hooks/useMapInfo";
import * as useIdw from "~/features/map/hooks/useIdw";
import type { Idw } from "~/features/map/types";

import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

const namespace = "MapScale_view.test";

vi.mock("@mui/system", () => {
	const handle = defineComponentCapture("Box", {
		testId: "box-mock",
		renderLabel: (props) => {
			const p = props as { children?: React.ReactNode };
			return p.children ?? "BOX";
		},
		namespace: "MapScale_view.test",
	});
	registerToGlobalRegistry(handle);
	return { Box: handle.comp };
});

import { MapScale } from "~/features/integrated-viewer-map/components/MapScale";

// MapScale.tsxのPrivate定数
const DISP_MILLI_MAGNIFICATION = 51;
const ONE_TENTH_MICRO_COEFFICOENT = 1000;
const bottom = "50px";
const right = "100px";

// spy を定義してグローバルに使うスタイルに変更
const useIdwSpy = vi.spyOn(useIdw, "useIdw");
const useMapInfoSpy = vi.spyOn(useMapInfo, "useMapInfo");
const useMapAreaInfoSpy = vi.spyOn(useMapAreaInfo, "useMapAreaInfo");

const pixSize = 2;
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
	inspectionArea: [
		{
			no: 1,
			chips: [new Point(0, 0)],
			coordinate: [],
			pixSize,
			mFOVSize: {
				x: 0,
				y: 0,
			},
			sFOVSize: {
				x: 1000,
				y: 1000,
			},
		},
	],
};
const idwObj = {
	idw: testDataIdw,
	toIdwChipIndex: vi.fn(),
	toDrawChipIndex: vi.fn(),
	calcDrawChipIndex: vi.fn(),
	toDrawChipPoint: vi.fn(),
	getMFovPixSize: vi.fn(),
	getSFovPixSize: vi.fn(),
	getSFovSize: vi.fn(),
};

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

useMapAreaInfoSpy.mockReturnValue({
	integratedMapAreaWidth: 0,
	integratedMapAreaHeight: 1000,
});

/** 確認用にMapScale内で先頭1桁を算出するためのScaleを計算 */
const calcScaelByFirstDigit = (firstDigit: number): number => {
	const scale = pixSize / (firstDigit * 5);
	return scale;
};

const computeExpectedBarLength = (
	scale: number,
	nmPerPixel: number,
	integratedMapAreaHeight: number,
): number => {
	// MapScale.tsxから引用
	const correctNmPerPx = nmPerPixel / scale;
	const baseValue = 20 * correctNmPerPx;
	const digitCount = Math.floor(Math.log10(baseValue)) + 1;
	const convStr = baseValue.toString();
	const firstDigit = convStr.match(/[1-9]/)?.[0] ?? "1";
	const convNum = Number(firstDigit);
	const convertFstDisgit =
		convNum >= 7 ? 10 : convNum >= 4 ? 5 : convNum >= 2 ? 2 : 1;
	const convertedMicronValue = convertFstDisgit * 10 ** (digitCount - 1);
	const barCorrectionFactor = (6 / 998) * integratedMapAreaHeight;
	return (convertedMicronValue / correctNmPerPx) * barCorrectionFactor;
};

const expectBarLength = (
	container: HTMLElement,
	scale: number,
	nmPerPixel: number,
	integratedMapAreaHeight: number,
	precision = 3,
) => {
	const sel = "[data-testid='box-mock'] > div";
	const barDiv = container.querySelector(sel) as HTMLElement | null;

	const expected = computeExpectedBarLength(
		scale,
		nmPerPixel,
		integratedMapAreaHeight,
	);
	const actualWidth = Number.parseFloat(barDiv?.style.width || "0");
	expect(actualWidth).toBeCloseTo(expected, precision);
};

describe("MapScale Render確認", () => {
	afterEach(() => {
		vitest.clearAllMocks();
		useIdwSpy.mockReset();
		useMapInfoSpy.mockReset();

		resetGlobalCaptureRegistry(namespace);

		cleanup();
	});

	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("inspectionAreaの pixSizeが未定義の場合は空表示", () => {
		useIdwSpy.mockReturnValue({ ...idwObj, idw: undefined });
		useMapInfoSpy.mockReturnValue(testUseMapInfo);

		const { container, queryByTestId } = render(<MapScale />);
		expect(container.firstChild).toBeNull();
		expect(queryByTestId("box-mock")).toBeNull();
	});

	test("scaleがDISP_MILLI_MAGNIFICATION 未満の場合はmm表示", () => {
		useIdwSpy.mockReturnValue(idwObj);
		useMapInfoSpy.mockReturnValue({
			...testUseMapInfo,
			scale: DISP_MILLI_MAGNIFICATION - 10,
		});
		const expectNum = "1mm";

		const { queryByTestId } = render(<MapScale />);

		// Box コンポーネントに渡された props を確認
		expect(queryByTestId("box-mock")).not.toBeNull();
		const box = getFromGlobalRegistry("Box", namespace);
		const captured = box?.getCaptured() ?? [];
		expect(captured).toHaveLength(1);
		const props = captured[0] as Record<string, unknown>;
		expect(props).toMatchObject({
			sx: {
				right: { right: right },
				bottom: { bottom: bottom },
			},
		});

		expect(screen.queryByText(expectNum)).not.toBeNull();
	});

	test("scaleがDISP_MILLI_MAGNIFICATION 以上の場合はum表示", () => {
		useIdwSpy.mockReturnValue(idwObj);
		useMapInfoSpy.mockReturnValue({
			...testUseMapInfo,
			scale: DISP_MILLI_MAGNIFICATION + 10,
		});
		const expectNum = "500um";

		const { queryByTestId } = render(<MapScale />);

		// Box コンポーネントに渡された props を確認
		expect(queryByTestId("box-mock")).not.toBeNull();
		const box = getFromGlobalRegistry("Box", namespace);
		const captured = box?.getCaptured() ?? [];
		expect(captured).toHaveLength(1);
		const props = captured[0] as Record<string, unknown>;
		expect(props).toMatchObject({
			sx: {
				right: { right: right },
				bottom: { bottom: bottom },
			},
		});

		expect(screen.queryByText(expectNum)).not.toBeNull();
	});

	test("スケール桁変換確認 先頭1 -> 1", () => {
		useIdwSpy.mockReturnValue(idwObj);
		const scale = calcScaelByFirstDigit(1);
		useMapInfoSpy.mockReturnValue({
			...testUseMapInfo,
			scale: scale,
		});

		const expectNum = "100mm";

		const { container, queryByTestId } = render(<MapScale />);

		expect(queryByTestId("box-mock")).not.toBeNull();
		expect(screen.queryByText(expectNum)).not.toBeNull();

		expectBarLength(container, scale, pixSize, ONE_TENTH_MICRO_COEFFICOENT);
	});

	test("スケール桁変換確認 先頭2 -> 2", () => {
		useIdwSpy.mockReturnValue(idwObj);
		const scale = calcScaelByFirstDigit(2);
		useMapInfoSpy.mockReturnValue({
			...testUseMapInfo,
			scale: scale,
		});

		const expectNum = "200mm";

		const { container, queryByTestId } = render(<MapScale />);

		expect(queryByTestId("box-mock")).not.toBeNull();
		expect(screen.queryByText(expectNum)).not.toBeNull();

		expectBarLength(container, scale, pixSize, ONE_TENTH_MICRO_COEFFICOENT);
	});

	test("スケール桁変換確認 先頭3 -> 2", () => {
		useIdwSpy.mockReturnValue(idwObj);
		const scale = calcScaelByFirstDigit(3);
		useMapInfoSpy.mockReturnValue({
			...testUseMapInfo,
			scale: scale,
		});

		const expectNum = "200mm";

		const { container, queryByTestId } = render(<MapScale />);

		expect(queryByTestId("box-mock")).not.toBeNull();
		expect(screen.queryByText(expectNum)).not.toBeNull();

		expectBarLength(container, scale, pixSize, ONE_TENTH_MICRO_COEFFICOENT);
	});

	test("スケール桁変換確認 先頭4 -> 5", () => {
		useIdwSpy.mockReturnValue(idwObj);
		const scale = calcScaelByFirstDigit(4);
		useMapInfoSpy.mockReturnValue({
			...testUseMapInfo,
			scale: scale,
		});

		const expectNum = "500mm";

		const { container, queryByTestId } = render(<MapScale />);

		expect(queryByTestId("box-mock")).not.toBeNull();
		expect(screen.queryByText(expectNum)).not.toBeNull();

		expectBarLength(container, scale, pixSize, ONE_TENTH_MICRO_COEFFICOENT);
	});

	test("スケール桁変換確認 先頭5 -> 5", () => {
		useIdwSpy.mockReturnValue(idwObj);
		const scale = calcScaelByFirstDigit(5);
		useMapInfoSpy.mockReturnValue({
			...testUseMapInfo,
			scale: scale,
		});

		const expectNum = "500mm";

		const { container, queryByTestId } = render(<MapScale />);

		expect(queryByTestId("box-mock")).not.toBeNull();
		expect(screen.queryByText(expectNum)).not.toBeNull();

		expectBarLength(container, scale, pixSize, ONE_TENTH_MICRO_COEFFICOENT);
	});

	test("スケール桁変換確認 先頭6 -> 5", () => {
		useIdwSpy.mockReturnValue(idwObj);
		const scale = calcScaelByFirstDigit(6);
		useMapInfoSpy.mockReturnValue({
			...testUseMapInfo,
			scale: scale,
		});

		const expectNum = "500mm";

		const { container, queryByTestId } = render(<MapScale />);

		expect(queryByTestId("box-mock")).not.toBeNull();
		expect(screen.queryByText(expectNum)).not.toBeNull();

		expectBarLength(container, scale, pixSize, ONE_TENTH_MICRO_COEFFICOENT);
	});

	test("スケール桁変換確認 先頭7 -> 10", () => {
		useIdwSpy.mockReturnValue(idwObj);
		const scale = calcScaelByFirstDigit(7);
		useMapInfoSpy.mockReturnValue({
			...testUseMapInfo,
			scale: scale,
		});

		const expectNum = "1000mm";

		const { container, queryByTestId } = render(<MapScale />);

		expect(queryByTestId("box-mock")).not.toBeNull();
		expect(screen.queryByText(expectNum)).not.toBeNull();

		expectBarLength(container, scale, pixSize, ONE_TENTH_MICRO_COEFFICOENT);
	});

	test("スケール桁変換確認 先頭8 -> 10", () => {
		useIdwSpy.mockReturnValue(idwObj);
		const scale = calcScaelByFirstDigit(8);
		useMapInfoSpy.mockReturnValue({
			...testUseMapInfo,
			scale: scale,
		});

		const expectNum = "1000mm";

		const { container, queryByTestId } = render(<MapScale />);

		expect(queryByTestId("box-mock")).not.toBeNull();
		expect(screen.queryByText(expectNum)).not.toBeNull();

		expectBarLength(container, scale, pixSize, ONE_TENTH_MICRO_COEFFICOENT);
	});

	test("スケール桁変換確認 先頭9 -> 10", () => {
		useIdwSpy.mockReturnValue(idwObj);
		const scale = calcScaelByFirstDigit(9);
		useMapInfoSpy.mockReturnValue({
			...testUseMapInfo,
			scale: scale,
		});

		const expectNum = "1000mm";

		const { container, queryByTestId } = render(<MapScale />);

		expect(queryByTestId("box-mock")).not.toBeNull();
		expect(screen.queryByText(expectNum)).not.toBeNull();

		expectBarLength(container, scale, pixSize, ONE_TENTH_MICRO_COEFFICOENT);
	});
});
