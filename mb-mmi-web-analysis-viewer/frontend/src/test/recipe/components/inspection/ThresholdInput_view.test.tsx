import { cleanup, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { ThresholdInput } from "~/features/recipe/components/inspection";
import * as useInspectionParam from "~/features/recipe/hooks/useInspectionParam";

const defaultInspectionParam = {
	brightnessContrastCorrection: false,
	clipLimit: 2,
	blockSize: 256,
	blur: false,
	sigmaColor: 8,
	sigmaSpace: 1,
	zoom: false,
	zoomRatio: 1.0,
	model: "",
	threshold: 0,
	toleranceDistance: 0,
	positiveGain: 0,
	negativeGain: 0,
	searchArea: 0,
	matchingDownscaleFactor: 3,
	algolithmVersion: 2,
	featureAngles: [0.0, 45.0, 90.0, 135.0],
	adc: false,
	adcModel: "",
	grouping: false,
	distance: 0,
	defectFilter: [],
	abnormality: 0,
	width: { min: 0, max: 0 },
	height: { min: 0, max: 29 },
	grayscale: { min: 0, max: 0 },
	grayscaleDiff: { min: 0, max: 0 },
	clippingFov: 0,
	layerFilter: [],
	layerEnabled: true,
	layerCoverage: 0,
	layerOverlap: 1,

	segSensitivity: [],
};

const defaultSetInspectionParam = {
	setInspectionParam: vi.fn(),
	setBrightnessContrastCorrection: vi.fn(),
	setClipLimit: vi.fn(),
	setBlockSize: vi.fn(),
	setBlur: vi.fn(),
	setSigmaColor: vi.fn(),
	setSigmaSpace: vi.fn(),
	setZoom: vi.fn(),
	setZoomRatio: vi.fn(),
	setModel: vi.fn(),
	setThreshold: vi.fn(),
	setToleranceDistance: vi.fn(),
	setPositiveGain: vi.fn(),
	setNegativeGain: vi.fn(),
	setSearchArea: vi.fn(),
	setMatchingDownscaleFactor: vi.fn(),
	setAlgolithmVersion: vi.fn(),
	setFeatureAngles: vi.fn(),
	setAdc: vi.fn(),
	setAdcModel: vi.fn(),
	setGrouping: vi.fn(),
	setAbnormality: vi.fn(),
	setDistance: vi.fn(),
	setWidth: vi.fn(),
	setHeight: vi.fn(),
	setGrayscale: vi.fn(),
	setGrayscaleDiff: vi.fn(),
	setClippingFov: vi.fn(),
	setLayerFilter: vi.fn(),
	setSegSensitivity: vi.fn(),
	setLayerEnabled: vi.fn(),
	setLayerCoverage: vi.fn(),
	setLayerOverlap: vi.fn(),
};

const useInspectionParamSpy = vi.spyOn(
	useInspectionParam,
	"useInspectionParam",
);
const useSetInspectionParamSpy = vi.spyOn(
	useInspectionParam,
	"useSetInspectionParam",
);

describe("ThresholdInput", () => {
	beforeEach(() => {
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
	});
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("ラベル'Threshold'が正しく表示されること", () => {
		// Arrange: (モック設定は beforeEach で実施済み)

		// Act
		render(<ThresholdInput />);

		// Assert
		expect(screen.getByText("Threshold")).not.toBeNull();
	});

	test("入力フィールドの属性が正しく設定されていること", () => {
		// Arrange: (モック設定は beforeEach で実施済み)

		// Act
		render(<ThresholdInput />);

		// Assert
		const input = screen.getByRole("spinbutton") as HTMLInputElement;
		expect(input.getAttribute("max")).toBe("100");
		expect(input.getAttribute("min")).toBe("0");
		expect(input.getAttribute("step")).toBe("0.1");
	});

	test("thresholdの値が範囲内の場合は正しく表示されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			threshold: 29,
		});

		// Act
		render(<ThresholdInput />);

		// Assert
		const input = screen.getByDisplayValue("29.0") as HTMLInputElement;
		expect(input).not.toBeNull();
	});

	test("thresholdの値が0の場合は0.0として表示されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			threshold: 0,
		});

		// Act
		render(<ThresholdInput />);

		// Assert
		const input = screen.getByDisplayValue("0.0") as HTMLInputElement;
		expect(input).not.toBeNull();
	});

	test("thresholdの値が100の場合は100.0として表示されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			threshold: 100,
		});

		// Act
		render(<ThresholdInput />);

		// Assert
		const input = screen.getByDisplayValue("100.0") as HTMLInputElement;
		expect(input).not.toBeNull();
	});

	test("thresholdの初期値が最小値0未満の場合は0.0として表示されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			threshold: -1,
		});

		// Act
		render(<ThresholdInput />);

		// Assert
		const input = screen.getByDisplayValue("0.0") as HTMLInputElement;
		expect(input).not.toBeNull();
	});

	test("thresholdの初期値が最大値100を超える場合は100.0として表示されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			threshold: 101,
		});

		// Act
		render(<ThresholdInput />);

		// Assert
		const input = screen.getByDisplayValue("100.0") as HTMLInputElement;
		expect(input).not.toBeNull();
	});

	test("入力フィールドに値を入力するとsetThresholdが正しい値で呼び出されること", async () => {
		// Arrange
		const user = userEvent.setup();
		const setThreshold = vi.fn();
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			threshold: 10,
		});
		useSetInspectionParamSpy.mockReturnValue({
			...defaultSetInspectionParam,
			setThreshold,
		});
		render(<ThresholdInput />);
		const input = screen.getByRole("spinbutton") as HTMLInputElement;

		// Act
		await user.clear(input);
		await user.type(input, "50.5");
		await user.tab();

		// Assert
		expect(setThreshold).toHaveBeenCalledWith(50.5);
	});

	test("境界値0を入力した場合はsetThresholdが正しく呼び出されること", async () => {
		// Arrange
		const user = userEvent.setup();
		const setThreshold = vi.fn();
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			threshold: 50,
		});
		useSetInspectionParamSpy.mockReturnValue({
			...defaultSetInspectionParam,
			setThreshold,
		});
		render(<ThresholdInput />);
		const input = screen.getByRole("spinbutton") as HTMLInputElement;

		// Act
		await user.clear(input);
		await user.type(input, "0");
		await user.tab();

		// Assert
		expect(setThreshold).toHaveBeenCalledWith(0);
	});

	test("境界値100を入力した場合はsetThresholdが正しく呼び出されること", async () => {
		// Arrange
		const user = userEvent.setup();
		const setThreshold = vi.fn();
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			threshold: 50,
		});
		useSetInspectionParamSpy.mockReturnValue({
			...defaultSetInspectionParam,
			setThreshold,
		});
		render(<ThresholdInput />);
		const input = screen.getByRole("spinbutton") as HTMLInputElement;

		// Act
		await user.clear(input);
		await user.type(input, "100");
		await user.tab();

		// Assert
		expect(setThreshold).toHaveBeenCalledWith(100);
	});

	test("入力で範囲外の負の値を入力した場合は0に補正されてsetThresholdが呼び出されること", async () => {
		// Arrange
		const user = userEvent.setup();
		const setThreshold = vi.fn();
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			threshold: 50,
		});
		useSetInspectionParamSpy.mockReturnValue({
			...defaultSetInspectionParam,
			setThreshold,
		});
		render(<ThresholdInput />);
		const input = screen.getByRole("spinbutton") as HTMLInputElement;

		// Act
		await user.clear(input);
		await user.type(input, "-10");
		await user.tab();

		// Assert
		expect(setThreshold).toHaveBeenCalledWith(0);
	});

	test("入力で範囲外の100を超える値を入力した場合は100に補正されてsetThresholdが呼び出されること", async () => {
		// Arrange
		const user = userEvent.setup();
		const setThreshold = vi.fn();
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			threshold: 50,
		});
		useSetInspectionParamSpy.mockReturnValue({
			...defaultSetInspectionParam,
			setThreshold,
		});
		render(<ThresholdInput />);
		const input = screen.getByRole("spinbutton") as HTMLInputElement;

		// Act
		await user.clear(input);
		await user.type(input, "150");
		await user.tab();

		// Assert
		expect(setThreshold).toHaveBeenCalledWith(100);
	});

	test("小数点第2位以降が入力された場合は小数点第1位に丸められてsetThresholdが呼び出されること", async () => {
		// Arrange
		const user = userEvent.setup();
		const setThreshold = vi.fn();
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			threshold: 10,
		});
		useSetInspectionParamSpy.mockReturnValue({
			...defaultSetInspectionParam,
			setThreshold,
		});
		render(<ThresholdInput />);
		const input = screen.getByRole("spinbutton") as HTMLInputElement;

		// Act
		await user.clear(input);
		await user.type(input, "25.67");
		await user.tab();

		// Assert
		expect(setThreshold).toHaveBeenCalledWith(25.6);
	});
});
