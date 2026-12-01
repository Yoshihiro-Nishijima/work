import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { GrayscaleDiffSlider } from "~/features/recipe/components/inspection";

import * as LabeledRangeSlider from "~/features/recipe/components/LabeledRangeSlider";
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
const grayscaleDiff = { min: 0, max: 29 };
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
const setGrayscaleDiff = vi.fn();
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
	setAbnormality: vi.fn(),
	setDistance: vi.fn(),
	setWidth: vi.fn(),
	setHeight: vi.fn(),
	setGrayscale: vi.fn(),
	setGrayscaleDiff,
	setClippingFov: vi.fn(),
	setLayerFilter: vi.fn(),
	setSegSensitivity: vi.fn(),
	setLayerEnabled: vi.fn(),
	setLayerCoverage: vi.fn(),
	setLayerOverlap: vi.fn(),
};

const labeledRangeSliderSpy = vi.spyOn(
	LabeledRangeSlider,
	"LabeledRangeSlider",
);
labeledRangeSliderSpy.mockReturnValue(<div>LabeledRangeSlider</div>);

// GrayscaleDiffSliderの期待値
const expectedLabel = "Grayscale Diff";
const expectedMin = -255;
const expectedMax = 255;
const expectedStep = 1;

describe("GrayscaleDiffSlider Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("GrayscaleDiffSlider LabeledRangeSliderに渡すpropsが正しいこと", () => {
		// Arrange: モックを設定
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(setters);

		// Act: コンポーネントをレンダリング
		render(<GrayscaleDiffSlider />);

		// Assert: LabeledRangeSliderに渡されるpropsが期待値であること
		const labelRangeSlider = labeledRangeSliderSpy.mock.calls[0][0];
		expect(labelRangeSlider.label).toBe(expectedLabel);
		expect(labelRangeSlider.num).toEqual(grayscaleDiff);
		expect(labelRangeSlider.min).toBe(expectedMin);
		expect(labelRangeSlider.max).toBe(expectedMax);
		expect(labelRangeSlider.step).toBe(expectedStep);
	});

	test("GrayscaleDiffSlider 値変更時にsetGrayscaleDiffが呼ばれること", () => {
		// Arrange: モックを設定
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(setters);

		// Act: コンポーネントをレンダリングしてsetNumを呼ぶ
		render(<GrayscaleDiffSlider />);
		const newRange = { min: 0, max: 50 };
		labeledRangeSliderSpy.mock.calls[0][0].setNum(newRange);

		// Assert: setGrayscaleDiffが新しい値で呼ばれること
		expect(setGrayscaleDiff).toHaveBeenCalledWith(newRange);
	});

	test("GrayscaleDiffSlider LabeledRangeSliderが1回呼ばれること", () => {
		// Arrange: モックを設定
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(setters);

		// Act: コンポーネントをレンダリング
		render(<GrayscaleDiffSlider />);

		// Assert: LabeledRangeSliderが1回呼ばれること
		expect(labeledRangeSliderSpy).toHaveBeenCalledTimes(1);
	});

	test("GrayscaleDiffSlider 境界値(-255, 255)でsetGrayscaleDiffが呼ばれること", () => {
		// Arrange: モックを設定
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(setters);

		// Act: コンポーネントをレンダリングして境界値を設定
		render(<GrayscaleDiffSlider />);
		const boundaryRange = { min: expectedMin, max: expectedMax };
		labeledRangeSliderSpy.mock.calls[0][0].setNum(boundaryRange);

		// Assert: setGrayscaleDiffが境界値で呼ばれること
		expect(setGrayscaleDiff).toHaveBeenCalledWith(boundaryRange);
	});

	test("GrayscaleDiffSlider 異なるgrayscaleDiff値でレンダリングされること", () => {
		// Arrange: 異なるgrayscaleDiff値でモックを設定
		const customGrayscaleDiff = { min: -100, max: 100 };
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			grayscaleDiff: customGrayscaleDiff,
		});
		useSetInspectionParamSpy.mockReturnValue(setters);

		// Act: コンポーネントをレンダリング
		render(<GrayscaleDiffSlider />);

		// Assert: LabeledRangeSliderに渡されるnum値がカスタム値であること
		const labelRangeSlider = labeledRangeSliderSpy.mock.calls[0][0];
		expect(labelRangeSlider.num).toEqual(customGrayscaleDiff);
	});
});
