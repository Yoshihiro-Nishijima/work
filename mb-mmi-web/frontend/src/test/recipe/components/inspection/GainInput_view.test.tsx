import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as LabeledNumberInput from "~/features/recipe/components/LabeledNumberInput";
import {
	NegativeGainInput,
	PositiveGainInput,
} from "~/features/recipe/components/inspection";
import * as useInspectionParam from "~/features/recipe/hooks/useInspectionParam";
import * as useJobType from "~/features/recipe/hooks/useRecipeCommonParam";

const useInspectionParamSpy = vi.spyOn(
	useInspectionParam,
	"useInspectionParam",
);
const useSetInspectionParamSpy = vi.spyOn(
	useInspectionParam,
	"useSetInspectionParam",
);
const useJobTypeSpy = vi.spyOn(useJobType, "useJobType");
const labeledNumberInputSpy = vi.spyOn(
	LabeledNumberInput,
	"LabeledNumberInput",
);

// PositiveGainの期待値
const expectedPositiveGainLabel = "Positive Gain [%]";
const expectedPositiveGainMin = 0;
const expectedPositiveGainMax = 1000;

// NegativeGainの期待値
const expectedNegativeGainLabel = "Negative Gain [%]";
const expectedNegativeGainMin = 0;
const expectedNegativeGainMax = 1000;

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

const setPositiveGain = vi.fn();
const setNegativeGain = vi.fn();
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
	setPositiveGain,
	setNegativeGain,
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
	setGrayscaleDiff: vi.fn(),
	setClippingFov: vi.fn(),
	setLayerFilter: vi.fn(),
	setSegSensitivity: vi.fn(),
	setLayerEnabled: vi.fn(),
	setLayerCoverage: vi.fn(),
	setLayerOverlap: vi.fn(),
};

describe("PositiveGain Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("PositiveGain Job TypeがMatchingのとき表示されないこと", () => {
		// Arrange: Matchingでモックを設定
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useJobTypeSpy.mockReturnValue("Matching");

		// Act: コンポーネントをレンダリング
		const { container } = render(<PositiveGainInput />);
		const element = container.getElementsByTagName("input")[0];

		// Assert: input要素が存在しないこと
		expect(element).toBeUndefined();
	});

	test("PositiveGain Job TypeがTrainable D2DBのとき表示されないこと", () => {
		// Arrange: Trainable D2DBでモックを設定
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useJobTypeSpy.mockReturnValue("Trainable D2DB");

		// Act: コンポーネントをレンダリング
		const { container } = render(<PositiveGainInput />);
		const element = container.getElementsByTagName("input")[0];

		// Assert: input要素が存在しないこと
		expect(element).toBeUndefined();
	});

	test("PositiveGain Job TypeがCameraのとき表示されないこと", () => {
		// Arrange: Cameraでモックを設定
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useJobTypeSpy.mockReturnValue("Camera");

		// Act: コンポーネントをレンダリング
		const { container } = render(<PositiveGainInput />);
		const element = container.getElementsByTagName("input")[0];

		// Assert: input要素が存在しないこと
		expect(element).toBeUndefined();
	});

	test("PositiveGain Job TypeがTrainable D2Dのとき表示されること", () => {
		// Arrange: Trainable D2Dでモックを設定
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useJobTypeSpy.mockReturnValue("Trainable D2D");

		// Act: コンポーネントをレンダリング
		const { container } = render(<PositiveGainInput />);
		const element = container.getElementsByTagName("input")[0];

		// Assert: input要素が存在すること
		expect(element).toBeInstanceOf(HTMLInputElement);
	});

	test("PositiveGain Job TypeがD2Dのとき表示されること", () => {
		// Arrange: D2Dでモックを設定
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useJobTypeSpy.mockReturnValue("D2D");

		// Act: コンポーネントをレンダリング
		const { container } = render(<PositiveGainInput />);
		const element = container.getElementsByTagName("input")[0];

		// Assert: input要素が存在すること
		expect(element).toBeInstanceOf(HTMLInputElement);
	});

	test("PositiveGain Job TypeがC2Cのとき表示されること", () => {
		// Arrange: C2Cでモックを設定
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useJobTypeSpy.mockReturnValue("C2C");

		// Act: コンポーネントをレンダリング
		const { container } = render(<PositiveGainInput />);
		const element = container.getElementsByTagName("input")[0];

		// Assert: input要素が存在すること
		expect(element).toBeInstanceOf(HTMLInputElement);
	});

	test("PositiveGain LabeledNumberInputに渡すpropsが正しいこと", () => {
		// Arrange: positiveGain=2 でモックを設定
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			positiveGain: 2,
		});
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useJobTypeSpy.mockReturnValue("Trainable D2D");

		// Act: コンポーネントをレンダリング
		render(<PositiveGainInput />);

		// Assert: LabeledNumberInputに渡されるpropsが期待値であること
		const labeledNumberInput = labeledNumberInputSpy.mock.calls[0][0];
		expect(labeledNumberInput.label).toBe(expectedPositiveGainLabel);
		expect(labeledNumberInput.num).toBe(2);
		expect(labeledNumberInput.min).toBe(expectedPositiveGainMin);
		expect(labeledNumberInput.max).toBe(expectedPositiveGainMax);
	});

	test("PositiveGain 値変更時にsetPositiveGainが呼ばれること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			positiveGain: 2,
		});
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useJobTypeSpy.mockReturnValue("Trainable D2D");

		// Act: コンポーネントをレンダリングしてsetNumを呼ぶ
		render(<PositiveGainInput />);
		labeledNumberInputSpy.mock.calls[0][0].setNum(10);

		// Assert: setPositiveGainが新しい値で呼ばれること
		expect(setPositiveGain).toHaveBeenCalledWith(10);
	});

	test("PositiveGain 表示時にLabeledNumberInputが1回呼ばれること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useJobTypeSpy.mockReturnValue("Trainable D2D");

		// Act: コンポーネントをレンダリング
		render(<PositiveGainInput />);

		// Assert: LabeledNumberInputが1回呼ばれること
		expect(labeledNumberInputSpy).toHaveBeenCalledTimes(1);
	});

	test("PositiveGain 非表示時にLabeledNumberInputが呼ばれないこと", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useJobTypeSpy.mockReturnValue("Trainable D2DB");

		// Act: コンポーネントをレンダリング
		render(<PositiveGainInput />);

		// Assert: LabeledNumberInputが呼ばれないこと
		expect(labeledNumberInputSpy).not.toHaveBeenCalled();
	});
});

describe("NegativeGain Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("NegativeGain Job TypeがMatchingのとき表示されないこと", () => {
		// Arrange: Matchingでモックを設定
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			negativeGain: 0,
		});
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useJobTypeSpy.mockReturnValue("Matching");

		// Act: コンポーネントをレンダリング
		const { container } = render(<NegativeGainInput />);
		const element = container.getElementsByTagName("input")[0];

		// Assert: input要素が存在しないこと
		expect(element).toBeUndefined();
	});

	test("NegativeGain Job TypeがTrainable D2DBのとき表示されないこと", () => {
		// Arrange: Trainable D2DBでモックを設定
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			negativeGain: 0,
		});
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useJobTypeSpy.mockReturnValue("Trainable D2DB");

		// Act: コンポーネントをレンダリング
		const { container } = render(<NegativeGainInput />);
		const element = container.getElementsByTagName("input")[0];

		// Assert: input要素が存在しないこと
		expect(element).toBeUndefined();
	});

	test("NegativeGain Job TypeがCameraのとき表示されないこと", () => {
		// Arrange: Cameraでモックを設定
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			negativeGain: 0,
		});
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useJobTypeSpy.mockReturnValue("Camera");

		// Act: コンポーネントをレンダリング
		const { container } = render(<NegativeGainInput />);
		const element = container.getElementsByTagName("input")[0];

		// Assert: input要素が存在しないこと
		expect(element).toBeUndefined();
	});

	test("NegativeGain Job TypeがTrainable D2Dのとき表示されること", () => {
		// Arrange: Trainable D2Dでモックを設定
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			negativeGain: 0,
		});
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useJobTypeSpy.mockReturnValue("Trainable D2D");

		// Act: コンポーネントをレンダリング
		const { container } = render(<NegativeGainInput />);
		const element = container.getElementsByTagName("input")[0];

		// Assert: input要素が存在すること
		expect(element).toBeInstanceOf(HTMLInputElement);
	});

	test("NegativeGain Job TypeがD2Dのとき表示されること", () => {
		// Arrange: D2Dでモックを設定
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			negativeGain: 0,
		});
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useJobTypeSpy.mockReturnValue("D2D");

		// Act: コンポーネントをレンダリング
		const { container } = render(<NegativeGainInput />);
		const element = container.getElementsByTagName("input")[0];

		// Assert: input要素が存在すること
		expect(element).toBeInstanceOf(HTMLInputElement);
	});

	test("NegativeGain Job TypeがC2Cのとき表示されること", () => {
		// Arrange: C2Cでモックを設定
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			negativeGain: 0,
		});
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useJobTypeSpy.mockReturnValue("C2C");

		// Act: コンポーネントをレンダリング
		const { container } = render(<NegativeGainInput />);
		const element = container.getElementsByTagName("input")[0];

		// Assert: input要素が存在すること
		expect(element).toBeInstanceOf(HTMLInputElement);
	});

	test("NegativeGain LabeledNumberInputに渡すpropsが正しいこと", () => {
		// Arrange: negativeGain=2 でモックを設定
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			negativeGain: 2,
		});
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useJobTypeSpy.mockReturnValue("Trainable D2D");

		// Act: コンポーネントをレンダリング
		render(<NegativeGainInput />);

		// Assert: LabeledNumberInputに渡されるpropsが期待値であること
		const labeledNumberInput = labeledNumberInputSpy.mock.calls[0][0];
		expect(labeledNumberInput.label).toBe(expectedNegativeGainLabel);
		expect(labeledNumberInput.num).toBe(2);
		expect(labeledNumberInput.min).toBe(expectedNegativeGainMin);
		expect(labeledNumberInput.max).toBe(expectedNegativeGainMax);
	});

	test("NegativeGain 値変更時にsetNegativeGainが呼ばれること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			negativeGain: 2,
		});
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useJobTypeSpy.mockReturnValue("Trainable D2D");

		// Act: コンポーネントをレンダリングしてsetNumを呼ぶ
		render(<NegativeGainInput />);
		labeledNumberInputSpy.mock.calls[0][0].setNum(10);

		// Assert: setNegativeGainが新しい値で呼ばれること
		expect(setNegativeGain).toHaveBeenCalledWith(10);
	});

	test("NegativeGain 表示時にLabeledNumberInputが1回呼ばれること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			negativeGain: 0,
		});
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useJobTypeSpy.mockReturnValue("Trainable D2D");

		// Act: コンポーネントをレンダリング
		render(<NegativeGainInput />);

		// Assert: LabeledNumberInputが1回呼ばれること
		expect(labeledNumberInputSpy).toHaveBeenCalledTimes(1);
	});

	test("NegativeGain 非表示時にLabeledNumberInputが呼ばれないこと", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			negativeGain: 0,
		});
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useJobTypeSpy.mockReturnValue("Trainable D2DB");

		// Act: コンポーネントをレンダリング
		render(<NegativeGainInput />);

		// Assert: LabeledNumberInputが呼ばれないこと
		expect(labeledNumberInputSpy).not.toHaveBeenCalled();
	});
});
