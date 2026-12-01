import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import * as LabeledNumberInput from "~/features/recipe/components/LabeledNumberInput";
import { ZoomRatioInput } from "~/features/recipe/components/inspection/ZoomRatioInput";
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

const setZoomRatio = vi.fn();

const defaultSetInspectionParam = {
	setInspectionParam: vi.fn(),
	setBrightnessContrastCorrection: vi.fn(),
	setClipLimit: vi.fn(),
	setBlockSize: vi.fn(),
	setBlur: vi.fn(),
	setSigmaColor: vi.fn(),
	setSigmaSpace: vi.fn(),
	setZoom: vi.fn(),
	setZoomRatio,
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
labeledNumberInputSpy.mockReturnValue(<div>LabeledNumberInput</div>);

describe("ZoomRatioInput", () => {
	beforeEach(() => {
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
	});
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("ラベル'Ratio'が正しく表示されること", () => {
		// Arrange: (モック設定は beforeEach で実施済み)

		// Act: コンポーネントを描画
		render(<ZoomRatioInput />);

		// Assert: ラベルが正しく設定されることを検証
		const labeledNumber = labeledNumberInputSpy.mock.calls[0][0];
		expect(labeledNumber.label).toBe("Ratio");
	});

	test("入力フィールドの属性が正しく設定されていること", () => {
		// Arrange: (モック設定は beforeEach で実施済み)

		// Act: コンポーネントを描画
		render(<ZoomRatioInput />);

		// Assert: LabeledNumberInput が正しいプロパティで呼ばれることを検証
		expect(labeledNumberInputSpy).toHaveBeenCalledTimes(1);
		const labeledNumber = labeledNumberInputSpy.mock.calls[0][0];
		expect(labeledNumber.min).toBe(0.1);
		expect(labeledNumber.max).toBe(5.0);
		expect(labeledNumber.step).toBe(0.1);
		expect(labeledNumber.decimalPlaces).toBe(1);
	});

	test("zoomRatioの値が範囲内の場合は正しく表示されること", () => {
		// Arrange: zoomRatio を 2.5 に設定
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			zoomRatio: 2.5,
		});

		// Act: コンポーネントを描画
		render(<ZoomRatioInput />);

		// Assert: zoomRatio の値を検証
		const labeledNumber = labeledNumberInputSpy.mock.calls[0][0];
		expect(labeledNumber.num).toBe(2.5);
	});

	test("zoomRatioの値が最小値0.1の場合は0.1として表示されること", () => {
		// Arrange: zoomRatio を 0.1 に設定
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			zoomRatio: 0.1,
		});

		// Act: コンポーネントを描画
		render(<ZoomRatioInput />);

		// Assert: zoomRatio の値を検証
		const labeledNumber = labeledNumberInputSpy.mock.calls[0][0];
		expect(labeledNumber.num).toBe(0.1);
	});

	test("zoomRatioの値が最大値5.0の場合は5.0として表示されること", () => {
		// Arrange: zoomRatio を 5.0 に設定
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			zoomRatio: 5.0,
		});

		// Act: コンポーネントを描画
		render(<ZoomRatioInput />);

		// Assert: zoomRatio の値を検証
		const labeledNumber = labeledNumberInputSpy.mock.calls[0][0];
		expect(labeledNumber.num).toBe(5.0);
	});

	test("zoom が false のとき入力が無効化されること", () => {
		// Arrange: zoom を false に設定
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			zoom: false,
		});

		// Act: コンポーネントを描画
		render(<ZoomRatioInput />);

		// Assert: disabled が true であることを検証
		const labeledNumber = labeledNumberInputSpy.mock.calls[0][0];
		expect(labeledNumber.disabled).toBe(true);
	});

	test("zoom が true のとき入力が有効化されること", () => {
		// Arrange: zoom を true に設定
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			zoom: true,
		});

		// Act: コンポーネントを描画
		render(<ZoomRatioInput />);

		// Assert: disabled が false であることを検証
		const labeledNumber = labeledNumberInputSpy.mock.calls[0][0];
		expect(labeledNumber.disabled).toBe(false);
	});

	test("setNum が呼ばれたとき setZoomRatio が正しい引数で呼ばれること", () => {
		// Arrange: (モック設定は beforeEach で実施済み)
		render(<ZoomRatioInput />);
		const labeledNumber = labeledNumberInputSpy.mock.calls[0][0];

		// Act: setNum を実行
		labeledNumber.setNum(2.5);

		// Assert: setZoomRatio が正しい引数で呼ばれることを検証
		expect(setZoomRatio).toHaveBeenCalledWith(2.5);
	});

	test("境界値0.1を入力した場合はsetZoomRatioが正しく呼び出されること", () => {
		// Arrange: (モック設定は beforeEach で実施済み)
		render(<ZoomRatioInput />);
		const labeledNumber = labeledNumberInputSpy.mock.calls[0][0];

		// Act: setNum で最小値を設定
		labeledNumber.setNum(0.1);

		// Assert: setZoomRatio が呼ばれることを検証
		expect(setZoomRatio).toHaveBeenCalledWith(0.1);
	});

	test("境界値5.0を入力した場合はsetZoomRatioが正しく呼び出されること", () => {
		// Arrange: (モック設定は beforeEach で実施済み)
		render(<ZoomRatioInput />);
		const labeledNumber = labeledNumberInputSpy.mock.calls[0][0];

		// Act: setNum で最大値を設定
		labeledNumber.setNum(5.0);

		// Assert: setZoomRatio が呼ばれることを検証
		expect(setZoomRatio).toHaveBeenCalledWith(5.0);
	});

	test("中間値を入力した場合はsetZoomRatioが正しく呼び出されること", () => {
		// Arrange: (モック設定は beforeEach で実施済み)
		render(<ZoomRatioInput />);
		const labeledNumber = labeledNumberInputSpy.mock.calls[0][0];

		// Act: setNum で中間値を設定
		labeledNumber.setNum(2.7);

		// Assert: setZoomRatio が呼ばれることを検証
		expect(setZoomRatio).toHaveBeenCalledWith(2.7);
	});
});
