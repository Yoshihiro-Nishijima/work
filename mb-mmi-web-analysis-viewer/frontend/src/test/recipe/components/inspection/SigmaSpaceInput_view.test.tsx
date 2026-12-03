import { cleanup, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { SigmaSpaceInput } from "~/features/recipe/components/inspection/SigmaSpaceInput";
import * as useInspectionParam from "~/features/recipe/hooks";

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

const setSigmaSpace = vi.fn();

const defaultSetInspectionParam = {
	setInspectionParam: vi.fn(),
	setBrightnessContrastCorrection: vi.fn(),
	setClipLimit: vi.fn(),
	setBlockSize: vi.fn(),
	setBlur: vi.fn(),
	setSigmaColor: vi.fn(),
	setSigmaSpace,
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

describe("SigmaSpaceInput", () => {
	beforeEach(() => {
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
	});

	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("sigmaSpaceの値が最小値1の場合は1が表示されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			sigmaSpace: 1,
		});

		// Act
		render(<SigmaSpaceInput />);

		// Assert
		const input = screen.getByRole("spinbutton") as HTMLInputElement;
		expect(input.value).toBe("1");
	});

	test("sigmaSpaceの値が最大値4の場合は4が表示されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			sigmaSpace: 4,
		});

		// Act
		render(<SigmaSpaceInput />);

		// Assert
		const input = screen.getByRole("spinbutton") as HTMLInputElement;
		expect(input.value).toBe("4");
	});

	test("blurがfalseの場合は入力フィールドが無効化されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			blur: false,
		});

		// Act
		render(<SigmaSpaceInput />);

		// Assert
		const input = screen.getByRole("spinbutton") as HTMLInputElement;
		expect(input.getAttribute("disabled")).toBe("");
	});

	test("blurがtrueの場合は入力フィールドが有効化されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			blur: true,
		});

		// Act
		render(<SigmaSpaceInput />);

		// Assert
		const input = screen.getByRole("spinbutton") as HTMLInputElement;
		expect(input.getAttribute("disabled")).toBeNull();
	});

	test("入力フィールドに値を入力するとsetSigmaSpaceが正しい値で呼び出されること", async () => {
		// Arrange
		const user = userEvent.setup();
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			blur: true,
		});
		render(<SigmaSpaceInput />);
		const input = screen.getByRole("spinbutton") as HTMLInputElement;

		// Act
		await user.clear(input);
		await user.type(input, "3");
		await user.tab();

		// Assert
		expect(setSigmaSpace).toHaveBeenCalledWith(3);
	});
});
