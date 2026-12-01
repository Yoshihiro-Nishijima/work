import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { Blur } from "~/features/recipe/components/inspection/Blur";

import * as SigmaColorInput from "~/features/recipe/components/inspection/SigmaColorInput";
import * as SigmaSpaceInput from "~/features/recipe/components/inspection/SigmaSpaceInput";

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

const setBlur = vi.fn();
const defaultSetInspectionParam = {
	setInspectionParam: vi.fn(),
	setBrightnessContrastCorrection: vi.fn(),
	setClipLimit: vi.fn(),
	setBlockSize: vi.fn(),
	setBlur,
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
const sigmaColorInputSpy = vi.spyOn(SigmaColorInput, "SigmaColorInput");
const sigmaSpaceInputSpy = vi.spyOn(SigmaSpaceInput, "SigmaSpaceInput");

useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
sigmaColorInputSpy.mockReturnValue(<div>SigmaColorInput</div>);
sigmaSpaceInputSpy.mockReturnValue(<div>SigmaSpaceInput</div>);

describe("Blur Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("Blur 初期描画確認", () => {
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		render(<Blur />);

		const checkboxBlur = screen.queryByRole("checkbox", {
			name: "Blur",
		});
		expect(checkboxBlur).not.toBeNull();
		expect(checkboxBlur?.getAttribute("checked")).toBeNull();

		expect(sigmaColorInputSpy).toBeCalled();
		expect(sigmaSpaceInputSpy).toBeCalled();
	});

	test("Blur blur=true時にチェックボックスがチェック状態になることを確認", () => {
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			blur: true,
		});

		render(<Blur />);

		const checkboxBlur = screen.queryByRole("checkbox", {
			name: "Blur",
		});

		expect(checkboxBlur).not.toBeNull();
		expect(checkboxBlur?.getAttribute("checked")).not.toBeNull();

		expect(sigmaColorInputSpy).toBeCalled();
		expect(sigmaSpaceInputSpy).toBeCalled();
	});

	test("Blur 操作確認(CheckBoxオン)", () => {
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		render(<Blur />);

		const checkboxBlur = screen.queryByRole("checkbox", {
			name: "Blur",
		}) as HTMLInputElement;
		expect(checkboxBlur).not.toBeNull();
		expect(checkboxBlur?.getAttribute("checked")).toBeNull();

		fireEvent.click(checkboxBlur);
		expect(setBlur).toBeCalledWith(true);
	});

	test("Blur 操作確認(CheckBoxオフ)", () => {
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			blur: true,
		});

		render(<Blur />);

		const checkboxBlur = screen.queryByRole("checkbox", {
			name: "Blur",
		}) as HTMLInputElement;
		expect(checkboxBlur).not.toBeNull();
		expect(checkboxBlur?.getAttribute("checked")).not.toBeNull();

		fireEvent.click(checkboxBlur);
		expect(setBlur).toHaveBeenCalledWith(false);
	});
});
