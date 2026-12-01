import { cleanup, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { SearchAreaInput } from "~/features/recipe/components/inspection/SearchAreaInput";
import * as useInspectionParam from "~/features/recipe/hooks";
import * as useJobType from "~/features/recipe/hooks";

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

const setSearchArea = vi.fn();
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
	setSearchArea,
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
const useJobTypeSpy = vi.spyOn(useJobType, "useJobType");

describe("SearchAreaInput", () => {
	beforeEach(() => {
		useJobTypeSpy.mockReturnValue("D2D");
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
	});

	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("jobTypeがMatchingの場合はnullを返すこと", () => {
		// Arrange
		useJobTypeSpy.mockReturnValue("Matching");

		// Act
		const container = SearchAreaInput();

		// Assert
		expect(container).toBeNull();
	});

	test("jobTypeがTrainable D2DBの場合はnullを返すこと", () => {
		// Arrange
		useJobTypeSpy.mockReturnValue("Trainable D2DB");

		// Act
		const container = SearchAreaInput();

		// Assert
		expect(container).toBeNull();
	});

	test("jobTypeがTrainable D2Dの場合はnullを返すこと", () => {
		// Arrange
		useJobTypeSpy.mockReturnValue("Trainable D2D");

		// Act
		const container = SearchAreaInput();

		// Assert
		expect(container).toBeNull();
	});

	test("jobTypeがC2Cの場合はnullを返すこと", () => {
		// Arrange
		useJobTypeSpy.mockReturnValue("C2C");

		// Act
		const container = SearchAreaInput();

		// Assert
		expect(container).toBeNull();
	});

	test("jobTypeがCameraの場合はnullを返すこと", () => {
		// Arrange
		useJobTypeSpy.mockReturnValue("Camera");

		// Act
		const container = SearchAreaInput();

		// Assert
		expect(container).toBeNull();
	});

	test("jobTypeがD2Dの場合はラベル付き入力フィールドが表示されること", () => {
		// Arrange
		useJobTypeSpy.mockReturnValue("D2D");

		// Act
		render(<SearchAreaInput />);

		// Assert
		expect(screen.getByText("Search Area [nm]")).toBeDefined();
		expect(screen.getByRole("spinbutton")).toBeDefined();
	});

	test("searchAreaの値が0の場合は0が表示されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			searchArea: 0,
		});

		// Act
		render(<SearchAreaInput />);

		// Assert
		const input = screen.getByRole("spinbutton") as HTMLInputElement;
		expect(input.value).toBe("0");
	});

	test("searchAreaの値が100の場合は100が表示されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			searchArea: 100,
		});

		// Act
		render(<SearchAreaInput />);

		// Assert
		const input = screen.getByRole("spinbutton") as HTMLInputElement;
		expect(input.value).toBe("100");
	});

	test("searchAreaの値が最大値5000の場合は5000が表示されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			searchArea: 5000,
		});

		// Act
		render(<SearchAreaInput />);

		// Assert
		const input = screen.getByRole("spinbutton") as HTMLInputElement;
		expect(input.value).toBe("5000");
	});

	test("入力フィールドに値を入力するとsetSearchAreaが正しい値で呼び出されること", async () => {
		// Arrange
		const user = userEvent.setup();
		render(<SearchAreaInput />);
		const input = screen.getByRole("spinbutton") as HTMLInputElement;

		// Act
		await user.clear(input);
		await user.type(input, "250");
		await user.tab();

		// Assert
		expect(setSearchArea).toHaveBeenCalledWith(250);
	});
});
