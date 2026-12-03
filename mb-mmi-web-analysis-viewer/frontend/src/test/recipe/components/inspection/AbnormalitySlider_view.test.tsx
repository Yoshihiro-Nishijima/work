import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { AbnormalitySlider } from "~/features/recipe/components/inspection";

import * as LabeledSlider from "~/features/recipe/components";
import * as useInspectionParam from "~/features/recipe/hooks/useInspectionParam";
import type { DefectFilter } from "~/features/recipe/types";

const useInspectionParamSpy = vi.spyOn(
	useInspectionParam,
	"useInspectionParam",
);
const abnormality = 29;
const width = { min: 0, max: 0 };
const height = { min: 0, max: 0 };
const grayscale = { min: 0, max: 0 };
const grayscaleDiff = { min: 0, max: 0 };
const defectFilter: DefectFilter[] = [
	{
		abnormality,
		width,
		height,
		grayscale,
		grayscaleDiff,
		layer: [],
		layerEnabled: true,
		layerCoverage: 0,
		layerOverlap: 1,
	},
];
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
	grouping: false,
	distance: 0,
	defectFilter,
	abnormality,
	width,
	height,
	grayscale,
	grayscaleDiff,
	clippingFov: 0,
	layerFilter: [],
	layerEnabled: true,
	layerCoverage: 0,
	layerOverlap: 1,
	segSensitivity: [],
};
const useSetInspectionParamSpy = vi.spyOn(
	useInspectionParam,
	"useSetInspectionParam",
);
const setAbnormality = vi.fn();
const setters = {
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
	setGrouping: vi.fn(),
	setAbnormality,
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

const labeledSliderSpy = vi.spyOn(LabeledSlider, "LabeledSlider");
labeledSliderSpy.mockReturnValue(<div>LabledSlider</div>);

describe("AbnormalitySlider Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("AbnormalitySlider 描画確認・設定確認", async () => {
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(setters);

		render(<AbnormalitySlider />);

		const labelSlider = labeledSliderSpy.mock.calls[0][0];
		expect(labelSlider.label).toEqual("Abnormality");
		expect(labelSlider.num).toEqual(abnormality);
		expect(labelSlider.min).toEqual(0.0);
		expect(labelSlider.max).toEqual(30);
		expect(labelSlider.step).toEqual(0.001);
		expect(labelSlider.decimalPlaces).toEqual(3);
	});

	test("AbnormalitySlider labelSliderのsetNum確認", async () => {
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(setters);

		render(<AbnormalitySlider />);

		labeledSliderSpy.mock.calls[0][0].setNum(10);
		expect(setAbnormality).toBeCalledWith(10);
	});
});
