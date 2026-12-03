import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as LabeledNumberInput from "~/features/recipe/components/LabeledNumberInput";
import { ClipLimitInput } from "~/features/recipe/components/inspection/ClipLimitInput";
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
const labeledNumberInputSpy = vi.spyOn(
	LabeledNumberInput,
	"LabeledNumberInput",
);

useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);

describe("ClipLimitInput確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("ClipLimitInput 設定値確認", async () => {
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		render(<ClipLimitInput />);

		const labeledNumber = labeledNumberInputSpy.mock.calls[0][0];
		expect(labeledNumber.num).toBe(2);
		expect(labeledNumber.max).toBe(999);
		expect(labeledNumber.min).toBe(1);
		expect(labeledNumber.step).toBe(1);
		expect(labeledNumber.label).toBe("Clip Limit");
		expect(useInspectionParamSpy).toBeCalledTimes(1);
	});

	test("ClipLimitInput brightnessContrastCorrection=false時にdisabled=trueになることを確認", () => {
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			brightnessContrastCorrection: false,
		});

		render(<ClipLimitInput />);

		const labeledNumber = labeledNumberInputSpy.mock.calls[0][0];
		expect(labeledNumber.disabled).toBe(true);
	});

	test("ClipLimitInput brightnessContrastCorrection=true時にdisabled=falseになることを確認", () => {
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			brightnessContrastCorrection: true,
		});

		render(<ClipLimitInput />);

		const labeledNumber = labeledNumberInputSpy.mock.calls[0][0];
		expect(labeledNumber.disabled).toBe(false);
	});

	test("ClipLimitInput setClipLimitコールバックが呼ばれることを確認", () => {
		const setClipLimit = vi.fn();
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue({
			...defaultSetInspectionParam,
			setClipLimit,
		});

		render(<ClipLimitInput />);

		const labeledNumber = labeledNumberInputSpy.mock.calls[0][0];
		labeledNumber.setNum(100);

		expect(setClipLimit).toHaveBeenCalledWith(100);
	});
});
