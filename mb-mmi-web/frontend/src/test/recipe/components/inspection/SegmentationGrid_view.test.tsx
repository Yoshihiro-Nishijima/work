import { cleanup, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { SegmentationGrid } from "~/features/recipe/components/inspection";

import * as useInspectionParam from "~/features/recipe/hooks/useInspectionParam";
import * as useSegmentation from "~/features/recipe/hooks/useSegmentation";

const testInspectionParam = {
	brightnessContrastCorrection: false,
	clipLimit: 2,
	blockSize: 256,
	blur: false,
	sigmaColor: 8,
	sigmaSpace: 1,
	zoom: false,
	zoomRatio: 1.0,
	model: "test",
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
	segSensitivity: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0],
};

const setSegSensitivity = vi.fn();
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
	setSegSensitivity,
	setLayerEnabled: vi.fn(),
	setLayerCoverage: vi.fn(),
	setLayerOverlap: vi.fn(),
};

const testSegmentationParam = {
	exec: true,
	numberOfSegments: 10,
	sensitivity: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0],
};

const useInspectionParamSpy = vi.spyOn(
	useInspectionParam,
	"useInspectionParam",
);
const useSetInspectionParamSpy = vi.spyOn(
	useInspectionParam,
	"useSetInspectionParam",
);
const useSegmentationSpy = vi.spyOn(useSegmentation, "useSegmentation");

describe("SegmentationGrid", () => {
	beforeEach(() => {
		useInspectionParamSpy.mockReturnValue(testInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useSegmentationSpy.mockReturnValue(testSegmentationParam);
	});

	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("セグメント数が10件の場合は1列のDataGridが表示されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue(testInspectionParam);
		useSegmentationSpy.mockReturnValue(testSegmentationParam);

		// Act
		render(<SegmentationGrid />);

		// Assert
		expect(screen.getAllByText("Segment")).toHaveLength(1);
		expect(screen.getAllByText("Sensitivity [%]")).toHaveLength(1);
	});

	test("セグメント数が11件の場合は2列のDataGridが表示されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			...testInspectionParam,
			segSensitivity: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.1],
		});
		useSegmentationSpy.mockReturnValue({
			...testSegmentationParam,
			numberOfSegments: 11,
			sensitivity: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.1],
		});

		// Act
		render(<SegmentationGrid />);

		// Assert
		expect(screen.getAllByText("Segment")).toHaveLength(2);
		expect(screen.getAllByText("Sensitivity [%]")).toHaveLength(2);
	});

	test("セグメント数が21件以上の場合は20件のみ表示されること", () => {
		// Arrange
		const sensitivity25items = Array.from(
			{ length: 25 },
			(_, i) => (i + 1) / 10,
		);
		useInspectionParamSpy.mockReturnValue({
			...testInspectionParam,
			segSensitivity: sensitivity25items,
		});
		useSegmentationSpy.mockReturnValue({
			...testSegmentationParam,
			numberOfSegments: 25,
			sensitivity: sensitivity25items,
		});

		// Act
		render(<SegmentationGrid />);

		// Assert
		// 2列表示されること
		expect(screen.getAllByText("Segment")).toHaveLength(2);
		expect(screen.getAllByText("Sensitivity [%]")).toHaveLength(2);

		// 20件目(2.0)は表示される
		expect(screen.getByText("2.0")).not.toBeNull();

		// 21件目(2.1)以降は表示されない
		expect(screen.queryByText("2.1")).toBeNull();
		expect(screen.queryByText("2.5")).toBeNull();
	});

	test("Sensitivityの値が正しく表示されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue(testInspectionParam);
		useSegmentationSpy.mockReturnValue(testSegmentationParam);

		// Act
		render(<SegmentationGrid />);

		// Assert
		expect(screen.getByText("0.1")).toBeDefined();
		expect(screen.getByText("0.2")).toBeDefined();
		expect(screen.getByText("1.0")).toBeDefined();
	});

	test("セグメントの色チップが表示されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue(testInspectionParam);
		useSegmentationSpy.mockReturnValue(testSegmentationParam);

		// Act
		render(<SegmentationGrid />);

		// Assert
		// MuiChipクラスを持つ要素が表示されていることを確認
		const chips = document.querySelectorAll(".MuiChip-root");
		expect(chips.length).toBeGreaterThan(0);
	});

	test("各セグメントのカラムヘッダーとデータ行が表示されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue(testInspectionParam);
		useSegmentationSpy.mockReturnValue(testSegmentationParam);

		// Act
		render(<SegmentationGrid />);

		// Assert
		expect(screen.getByText("Segment")).toBeDefined();
		expect(screen.getByText("Sensitivity [%]")).toBeDefined();
		// データが10行あることを確認（Sensitivity0.1から1.0まで）
		const rows = screen.getAllByRole("row");
		expect(rows.length).toBeGreaterThan(10); // ヘッダー行 + データ行
	});

	test("Sensitivityの値を編集するとsetSegSensitivityが正しい配列で呼び出されること", async () => {
		// Arrange
		const user = userEvent.setup();
		useInspectionParamSpy.mockReturnValue(testInspectionParam);
		useSegmentationSpy.mockReturnValue(testSegmentationParam);
		render(<SegmentationGrid />);

		// Act
		const cells = screen.getAllByRole("cell");
		const sensitivityCell = cells.find((cell) => cell.textContent === "0.1");

		if (sensitivityCell) {
			await user.dblClick(sensitivityCell);
			const input = screen.getByRole("spinbutton");
			await user.clear(input);
			await user.type(input, "5.5");
			await user.keyboard("{Enter}");
		}

		// Assert
		expect(setSegSensitivity).toHaveBeenCalledTimes(1);
		expect(setSegSensitivity).toHaveBeenCalledWith([
			5.5, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0,
		]);
	});

	test("範囲外の値（マイナス）を入力すると0に補正されること", async () => {
		// Arrange
		const user = userEvent.setup();
		useInspectionParamSpy.mockReturnValue(testInspectionParam);
		useSegmentationSpy.mockReturnValue(testSegmentationParam);
		render(<SegmentationGrid />);

		// Act
		const cells = screen.getAllByRole("cell");
		const sensitivityCell = cells.find((cell) => cell.textContent === "0.1");

		if (sensitivityCell) {
			await user.dblClick(sensitivityCell);
			const input = screen.getByRole("spinbutton");
			await user.clear(input);
			await user.type(input, "-5");
			await user.keyboard("{Enter}");
		}

		// Assert
		expect(setSegSensitivity).toHaveBeenCalledWith([
			0, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0,
		]);
	});

	test("範囲外の値（100超え）を入力すると100に補正されること", async () => {
		// Arrange
		const user = userEvent.setup();
		useInspectionParamSpy.mockReturnValue(testInspectionParam);
		useSegmentationSpy.mockReturnValue(testSegmentationParam);
		render(<SegmentationGrid />);

		// Act
		const cells = screen.getAllByRole("cell");
		const sensitivityCell = cells.find((cell) => cell.textContent === "0.1");

		if (sensitivityCell) {
			await user.dblClick(sensitivityCell);
			const input = screen.getByRole("spinbutton");
			await user.clear(input);
			await user.type(input, "150");
			await user.keyboard("{Enter}");
		}

		// Assert
		expect(setSegSensitivity).toHaveBeenCalledWith([
			100, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0,
		]);
	});

	test("小数第2位以下の値は小数第1位に丸められること", async () => {
		// Arrange
		const user = userEvent.setup();
		useInspectionParamSpy.mockReturnValue(testInspectionParam);
		useSegmentationSpy.mockReturnValue(testSegmentationParam);
		render(<SegmentationGrid />);

		// Act
		const cells = screen.getAllByRole("cell");
		const sensitivityCell = cells.find((cell) => cell.textContent === "0.1");

		if (sensitivityCell) {
			await user.dblClick(sensitivityCell);
			const input = screen.getByRole("spinbutton");
			await user.clear(input);
			await user.type(input, "5.67");
			await user.keyboard("{Enter}");
		}

		// Assert
		expect(setSegSensitivity).toHaveBeenCalledWith([
			5.6, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0,
		]);
	});
});
