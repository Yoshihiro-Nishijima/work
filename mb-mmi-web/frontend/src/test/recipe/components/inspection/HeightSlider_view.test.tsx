import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { HeightSlider } from "~/features/recipe/components/inspection";

import * as LabeledRangeSlider from "~/features/recipe/components/LabeledRangeSlider";
import * as useInspectionParam from "~/features/recipe/hooks/useInspectionParam";
import type { DefectFilter } from "~/features/recipe/types";

const useInspectionParamSpy = vi.spyOn(
	useInspectionParam,
	"useInspectionParam",
);
const abnormality = 29;
const width = { min: 0, max: 0 };
const height = { min: 0, max: 29 };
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
const setHeight = vi.fn();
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
	setHeight,
	setGrayscale: vi.fn(),
	setGrayscaleDiff: vi.fn(),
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

// HeightSliderの期待値
const expectedLabel = "Height";
const expectedMin = 0;
const expectedMax = 12000;
const expectedStep = 1;

describe("HeightSlider Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("HeightSlider LabeledRangeSliderに渡すpropsが正しいこと", () => {
		// Arrange: モックを設定
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(setters);

		// Act: コンポーネントをレンダリング
		render(<HeightSlider />);

		// Assert: LabeledRangeSliderに渡されるpropsが期待値であること
		const labelRangeSlider = labeledRangeSliderSpy.mock.calls[0][0];
		expect(labelRangeSlider.label).toBe(expectedLabel);
		expect(labelRangeSlider.num).toEqual(height);
		expect(labelRangeSlider.min).toBe(expectedMin);
		expect(labelRangeSlider.max).toBe(expectedMax);
		expect(labelRangeSlider.step).toBe(expectedStep);
	});
	test("HeightSlider 値変更時にsetHeightが呼ばれること", () => {
		// Arrange: モックを設定
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(setters);

		// Act: コンポーネントをレンダリングしてsetNumを呼ぶ
		render(<HeightSlider />);
		const newRange = { min: 0, max: 50 };
		labeledRangeSliderSpy.mock.calls[0][0].setNum(newRange);

		// Assert: setHeightが新しい値で呼ばれること
		expect(setHeight).toHaveBeenCalledWith(newRange);
	});

	test("HeightSlider LabeledRangeSliderが1回呼ばれること", () => {
		// Arrange: モックを設定
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(setters);

		// Act: コンポーネントをレンダリング
		render(<HeightSlider />);

		// Assert: LabeledRangeSliderが1回呼ばれること
		expect(labeledRangeSliderSpy).toHaveBeenCalledTimes(1);
	});

	test("HeightSlider 境界値(0, 12000)でsetHeightが呼ばれること", () => {
		// Arrange: モックを設定
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(setters);

		// Act: コンポーネントをレンダリングして境界値を設定
		render(<HeightSlider />);
		const boundaryRange = { min: expectedMin, max: expectedMax };
		labeledRangeSliderSpy.mock.calls[0][0].setNum(boundaryRange);

		// Assert: setHeightが境界値で呼ばれること
		expect(setHeight).toHaveBeenCalledWith(boundaryRange);
	});

	test("HeightSlider 異なるheight値でレンダリングされること", () => {
		// Arrange: 異なるheight値でモックを設定
		const customHeight = { min: 100, max: 5000 };
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			height: customHeight,
		});
		useSetInspectionParamSpy.mockReturnValue(setters);

		// Act: コンポーネントをレンダリング
		render(<HeightSlider />);

		// Assert: LabeledRangeSliderに渡されるnum値がカスタム値であること
		const labelRangeSlider = labeledRangeSliderSpy.mock.calls[0][0];
		expect(labelRangeSlider.num).toEqual(customHeight);
	});
});
