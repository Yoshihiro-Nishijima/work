import { cleanup, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { Zoom } from "~/features/recipe/components/inspection/Zoom";

import * as ZoomRatioInput from "~/features/recipe/components/inspection/ZoomRatioInput";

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

const setZoom = vi.fn();
const defaultSetInspectionParam = {
	setInspectionParam: vi.fn(),
	setBrightnessContrastCorrection: vi.fn(),
	setClipLimit: vi.fn(),
	setBlockSize: vi.fn(),
	setBlur: vi.fn(),
	setSigmaColor: vi.fn(),
	setSigmaSpace: vi.fn(),
	setZoom,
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
const zoomRatioInputSpy = vi.spyOn(ZoomRatioInput, "ZoomRatioInput");
zoomRatioInputSpy.mockReturnValue(<div>ZoomRatioInput</div>);

describe("Zoom", () => {
	beforeEach(() => {
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
	});

	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("ZoomRatioInput コンポーネントが表示されること", () => {
		// Arrange: (モック設定は beforeEach で実施済み)

		// Act: コンポーネントを描画
		render(<Zoom />);

		// Assert: ZoomRatioInput が呼ばれることを検証
		expect(zoomRatioInputSpy).toHaveBeenCalledTimes(1);
	});

	test("Zoom チェックボックスとラベルが表示されること", () => {
		// Arrange: (モック設定は beforeEach で実施済み)

		// Act: コンポーネントを描画
		render(<Zoom />);

		// Assert: Zoom チェックボックスとラベルが表示されることを検証
		const checkboxZoom = screen.getByRole("checkbox", { name: "Zoom" });
		expect(checkboxZoom).not.toBeNull();
		expect(screen.getByText("Zoom")).not.toBeNull();
	});

	test("Zoom が true のとき チェックボックスがオンであること", () => {
		// Arrange: zoom を true に設定
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			zoom: true,
		});

		// Act: コンポーネントを描画
		render(<Zoom />);

		// Assert: チェックボックスがチェックされていることを検証
		const checkboxZoom = screen.getByRole("checkbox", { name: "Zoom" });
		expect((checkboxZoom as HTMLInputElement).checked).toBe(true);
	});

	test("Zoom が false のとき チェックボックスがオフであること", () => {
		// Arrange: zoom を false に設定
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			zoom: false,
		});

		// Act: コンポーネントを描画
		render(<Zoom />);

		// Assert: チェックボックスがチェックされていないことを検証
		const checkboxZoom = screen.getByRole("checkbox", { name: "Zoom" });
		expect((checkboxZoom as HTMLInputElement).checked).toBe(false);
	});

	test("チェックボックスをクリックしたとき setZoom が true で呼ばれること", async () => {
		// Arrange: (モック設定は beforeEach で実施済み)
		const user = userEvent.setup();
		render(<Zoom />);
		const checkboxZoom = screen.getByRole("checkbox", { name: "Zoom" });

		// Act: チェックボックスをクリック
		await user.click(checkboxZoom);

		// Assert: setZoom が true で呼ばれることを検証
		expect(setZoom).toHaveBeenCalledTimes(1);
		expect(setZoom).toHaveBeenCalledWith(true);
	});

	test("チェックボックスがオンの状態でクリックしたとき setZoom が false で呼ばれること", async () => {
		// Arrange: zoom を true に設定
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			zoom: true,
		});
		const user = userEvent.setup();
		render(<Zoom />);
		const checkboxZoom = screen.getByRole("checkbox", { name: "Zoom" });

		// Act: チェックボックスをクリック
		await user.click(checkboxZoom);

		// Assert: setZoom が false で呼ばれることを検証
		expect(setZoom).toHaveBeenCalledTimes(1);
		expect(setZoom).toHaveBeenCalledWith(false);
	});

	test("zoom の状態が動的に変更されたとき正しく反映されること", () => {
		// Arrange: 初期状態で描画
		const { rerender } = render(<Zoom />);
		const checkboxZoomInitial = screen.getByRole("checkbox", { name: "Zoom" });
		expect((checkboxZoomInitial as HTMLInputElement).checked).toBe(false);

		// Act: zoom を true に変更して再描画
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			zoom: true,
		});
		rerender(<Zoom />);

		// Assert: チェックボックスがチェックされることを検証
		const checkboxZoomUpdated = screen.getByRole("checkbox", { name: "Zoom" });
		expect((checkboxZoomUpdated as HTMLInputElement).checked).toBe(true);
	});
});
