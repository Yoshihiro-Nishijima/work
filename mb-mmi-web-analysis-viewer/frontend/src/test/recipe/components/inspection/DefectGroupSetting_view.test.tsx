import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as LabeledNumberInput from "~/features/recipe/components/LabeledNumberInput";
import { DefectGroupSetting } from "~/features/recipe/components/inspection";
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
const distance = 29;
const grouping = true;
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
	grouping,
	distance,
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
const setDistance = vi.fn();
const setGrouping = vi.fn();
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
	setGrouping,
	setAbnormality: vi.fn(),
	setDistance,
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

const labeledNumberInputSpy = vi.spyOn(
	LabeledNumberInput,
	"LabeledNumberInput",
);

// Distance入力の期待値
const expectedDistanceLabel = "Distance [nm]";
const expectedDistanceMin = 0;
const expectedDistanceMax = 100000;
const expectedDistanceStep = 0.1;
const expectedDistanceDecimalPlaces = 1;
const expectedDistanceLabelXs = 7;

describe("DefectGroupSetting Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("DefectGroupSetting grouping有効時にDistance入力が有効になること", () => {
		// Arrange: grouping=true のモックをセット
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(setters);

		// Act: コンポーネントをレンダリング
		render(<DefectGroupSetting />);

		// Assert: LabeledNumberInput に渡されるpropsが期待値であること
		const labeledNumberInput = labeledNumberInputSpy.mock.calls[0][0];
		expect(labeledNumberInput.label).toBe(expectedDistanceLabel);
		expect(labeledNumberInput.num).toBe(distance);
		expect(labeledNumberInput.min).toBe(expectedDistanceMin);
		expect(labeledNumberInput.max).toBe(expectedDistanceMax);
		expect(labeledNumberInput.step).toBe(expectedDistanceStep);
		expect(labeledNumberInput.decimalPlaces).toBe(
			expectedDistanceDecimalPlaces,
		);
		expect(labeledNumberInput.disabled).toBe(false);
		expect(labeledNumberInput.labelXs).toBe(expectedDistanceLabelXs);
	});

	test("DefectGroupSetting grouping無効時にDistance入力が無効になること", () => {
		// Arrange: grouping=false のモックをセット
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			grouping: false,
		});
		useSetInspectionParamSpy.mockReturnValue(setters);

		// Act: コンポーネントをレンダリング
		render(<DefectGroupSetting />);

		// Assert: disabled=true になること
		const labeledNumberInput = labeledNumberInputSpy.mock.calls[0][0];
		expect(labeledNumberInput.label).toBe(expectedDistanceLabel);
		expect(labeledNumberInput.num).toBe(distance);
		expect(labeledNumberInput.min).toBe(expectedDistanceMin);
		expect(labeledNumberInput.max).toBe(expectedDistanceMax);
		expect(labeledNumberInput.step).toBe(expectedDistanceStep);
		expect(labeledNumberInput.decimalPlaces).toBe(
			expectedDistanceDecimalPlaces,
		);
		expect(labeledNumberInput.disabled).toBe(true);
		expect(labeledNumberInput.labelXs).toBe(expectedDistanceLabelXs);
	});

	test("DefectGroupSetting チェックボックスクリック時にsetGroupingが呼ばれること", async () => {
		// Arrange: grouping=true のモックをセット
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(setters);
		const user = userEvent.setup();

		// Act: コンポーネントをレンダリングしてスイッチをクリック
		render(<DefectGroupSetting />);
		const switchElement = screen.getByRole("checkbox", { name: /Grouping/i });
		await user.click(switchElement);

		// Assert: setGrouping が checked=false で呼ばれること
		expect(setGrouping).toHaveBeenCalledWith(false);
	});

	test("DefectGroupSetting Distance変更時にsetDistanceが呼ばれること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(setters);

		// Act
		render(<DefectGroupSetting />);
		const labeledNumberInput = labeledNumberInputSpy.mock.calls[0][0];
		const newDistance = 50;
		labeledNumberInput.setNum(newDistance);

		// Assert
		expect(setDistance).toHaveBeenCalledWith(newDistance);
	});

	test("DefectGroupSetting Fieldsetのlegendが正しく表示されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(setters);

		// Act: コンポーネントをレンダリング
		render(<DefectGroupSetting />);

		// Assert: "Defect Group Setting"のテキストが表示されること
		expect(screen.queryByText("Defect Group Setting")).not.toBeNull();
	});

	test("DefectGroupSetting Groupingラベルが表示されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(setters);

		// Act: コンポーネントをレンダリング
		render(<DefectGroupSetting />);

		// Assert: "Grouping"のテキストが表示されること
		expect(screen.queryByText("Grouping")).not.toBeNull();
	});

	test("DefectGroupSetting LabeledNumberInputが1回呼ばれること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(setters);

		// Act: コンポーネントをレンダリング
		render(<DefectGroupSetting />);

		// Assert: LabeledNumberInputのspyが1回呼ばれること
		expect(labeledNumberInputSpy).toHaveBeenCalledTimes(1);
	});

	test("DefectGroupSetting grouping=falseからtrueに変更した際にsetGroupingが呼ばれること", async () => {
		// Arrange: grouping=false のモックをセット
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			grouping: false,
		});
		useSetInspectionParamSpy.mockReturnValue(setters);
		const user = userEvent.setup();

		// Act: コンポーネントをレンダリングしてスイッチをクリック
		render(<DefectGroupSetting />);
		const switchElement = screen.getByRole("checkbox", { name: /Grouping/i });
		await user.click(switchElement);

		// Assert: setGrouping が checked=true で呼ばれること
		expect(setGrouping).toHaveBeenCalledWith(true);
	});
});
