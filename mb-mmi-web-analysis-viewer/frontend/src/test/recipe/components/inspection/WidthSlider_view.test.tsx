import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { WidthSlider } from "~/features/recipe/components/inspection";

import * as LabeledRangeSlider from "~/features/recipe/components/LabeledRangeSlider";
import * as useInspectionParam from "~/features/recipe/hooks/useInspectionParam";
import type { DefectFilter } from "~/features/recipe/types";

const useInspectionParamSpy = vi.spyOn(
	useInspectionParam,
	"useInspectionParam",
);
const abnormality = 29;
const width = { min: 0, max: 29 };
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
const setWidth = vi.fn();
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
	setWidth,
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

const labeledRangeSliderSpy = vi.spyOn(
	LabeledRangeSlider,
	"LabeledRangeSlider",
);
labeledRangeSliderSpy.mockReturnValue(<div>LabeledRangeSlider</div>);

describe("WidthSlider", () => {
	beforeEach(() => {
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(setters);
	});
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("LabeledRangeSlider に正しいプロパティが渡されること", () => {
		// Arrange: (モック設定は beforeEach で実施済み)

		// Act: コンポーネントを描画
		render(<WidthSlider />);

		// Assert: LabeledRangeSlider が正しいプロパティで呼ばれることを検証
		expect(labeledRangeSliderSpy).toHaveBeenCalledTimes(1);
		const labelRangeSlider = labeledRangeSliderSpy.mock.calls[0][0];
		expect(labelRangeSlider.label).toBe("Width");
		expect(labelRangeSlider.num).toEqual(width);
		expect(labelRangeSlider.min).toBe(0);
		expect(labelRangeSlider.max).toBe(12000);
		expect(labelRangeSlider.step).toBe(1);
	});

	test("初期値として defectFilter の width 値が表示されること", () => {
		// Arrange: (モック設定は beforeEach で実施済み)

		// Act: コンポーネントを描画
		render(<WidthSlider />);

		// Assert: width の初期値を検証
		const labelRangeSlider = labeledRangeSliderSpy.mock.calls[0][0];
		expect(labelRangeSlider.num).toEqual({ min: 0, max: 29 });
	});

	test("setNum が呼ばれたとき setWidth が正しい引数で呼ばれること", () => {
		// Arrange: (モック設定は beforeEach で実施済み)
		render(<WidthSlider />);

		// Act: setNum を実行
		const labelRangeSlider = labeledRangeSliderSpy.mock.calls[0][0];
		labelRangeSlider.setNum({ min: 0, max: 50 });

		// Assert: setWidth が正しい引数で呼ばれることを検証
		expect(setWidth).toHaveBeenCalledTimes(1);
		expect(setWidth).toHaveBeenCalledWith({ min: 0, max: 50 });
	});

	test("境界値0を設定できること", () => {
		// Arrange: (モック設定は beforeEach で実施済み)
		render(<WidthSlider />);

		// Act: setNum で境界値0を設定
		const labelRangeSlider = labeledRangeSliderSpy.mock.calls[0][0];
		labelRangeSlider.setNum({ min: 0, max: 0 });

		// Assert: setWidth が呼ばれることを検証
		expect(setWidth).toHaveBeenCalledWith({ min: 0, max: 0 });
	});

	test("境界値12000を設定できること", () => {
		// Arrange: (モック設定は beforeEach で実施済み)
		render(<WidthSlider />);

		// Act: setNum で境界値12000を設定
		const labelRangeSlider = labeledRangeSliderSpy.mock.calls[0][0];
		labelRangeSlider.setNum({ min: 12000, max: 12000 });

		// Assert: setWidth が呼ばれることを検証
		expect(setWidth).toHaveBeenCalledWith({ min: 12000, max: 12000 });
	});

	test("中間値を設定できること", () => {
		// Arrange: (モック設定は beforeEach で実施済み)
		render(<WidthSlider />);

		// Act: setNum で中間値を設定
		const labelRangeSlider = labeledRangeSliderSpy.mock.calls[0][0];
		labelRangeSlider.setNum({ min: 5000, max: 7000 });

		// Assert: setWidth が呼ばれることを検証
		expect(setWidth).toHaveBeenCalledWith({ min: 5000, max: 7000 });
	});

	test("全範囲を選択できること", () => {
		// Arrange: (モック設定は beforeEach で実施済み)
		render(<WidthSlider />);

		// Act: setNum で全範囲を設定
		const labelRangeSlider = labeledRangeSliderSpy.mock.calls[0][0];
		labelRangeSlider.setNum({ min: 0, max: 12000 });

		// Assert: setWidth が呼ばれることを検証
		expect(setWidth).toHaveBeenCalledWith({ min: 0, max: 12000 });
	});

	test("minがmaxより大きい値でも設定できること", () => {
		// Arrange: (モック設定は beforeEach で実施済み)
		render(<WidthSlider />);

		// Act: setNum で min > max の値を設定
		const labelRangeSlider = labeledRangeSliderSpy.mock.calls[0][0];
		labelRangeSlider.setNum({ min: 1000, max: 500 });

		// Assert: setWidth が呼ばれることを検証（範囲の正規化は LabeledRangeSlider 側で処理）
		expect(setWidth).toHaveBeenCalledWith({ min: 1000, max: 500 });
	});

	test("複数回連続して値を変更できること", () => {
		// Arrange: (モック設定は beforeEach で実施済み)
		render(<WidthSlider />);

		// Act: 複数回 setNum を実行
		const labelRangeSlider = labeledRangeSliderSpy.mock.calls[0][0];
		labelRangeSlider.setNum({ min: 10, max: 100 });
		labelRangeSlider.setNum({ min: 200, max: 300 });
		labelRangeSlider.setNum({ min: 500, max: 1000 });

		// Assert: setWidth が複数回正しく呼ばれることを検証
		expect(setWidth).toHaveBeenCalledTimes(3);
		expect(setWidth).toHaveBeenNthCalledWith(1, { min: 10, max: 100 });
		expect(setWidth).toHaveBeenNthCalledWith(2, { min: 200, max: 300 });
		expect(setWidth).toHaveBeenNthCalledWith(3, { min: 500, max: 1000 });
	});

	test("width 値が動的に変更されたとき正しく反映されること", () => {
		// Arrange: 初期値で描画
		const { rerender } = render(<WidthSlider />);
		const initialCall = labeledRangeSliderSpy.mock.calls[0][0];
		expect(initialCall.num).toEqual({ min: 0, max: 29 });

		// Act: width 値を変更して再描画
		const updatedWidth = { min: 50, max: 150 };
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			width: updatedWidth,
		});
		rerender(<WidthSlider />);

		// Assert: 新しい width 値が反映されることを検証
		const updatedCall = labeledRangeSliderSpy.mock.calls[1][0];
		expect(updatedCall.num).toEqual(updatedWidth);
	});
});
