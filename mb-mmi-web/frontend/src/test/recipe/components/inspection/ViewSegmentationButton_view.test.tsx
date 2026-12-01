import { cleanup, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { getSegmentationURL } from "~/config";
import { ViewSegmentationButton } from "~/features/recipe/components/inspection/ViewSegmentationButton";
import * as useInspectionParam from "~/features/recipe/hooks/useInspectionParam";

const testInspectionParam = {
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

const useInspectionParamSpy = vi.spyOn(
	useInspectionParam,
	"useInspectionParam",
);

describe("ViewSegmentationButton", () => {
	let originalWindowOpen: typeof window.open;

	beforeEach(() => {
		useInspectionParamSpy.mockReturnValue(testInspectionParam);
		originalWindowOpen = window.open;
		window.open = vi.fn();
	});
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		window.open = originalWindowOpen;
	});

	test("ボタンのラベルが正しく表示されること", () => {
		// Arrange: (モック設定は beforeEach で実施済み)

		// Act
		render(<ViewSegmentationButton />);

		// Assert
		expect(screen.getByText("View Segmentation")).not.toBeNull();
	});

	test("modelが空文字の場合はボタンが無効化されていること", () => {
		// Arrange: (モック設定は beforeEach で実施済み)

		// Act
		render(<ViewSegmentationButton />);

		// Assert
		const button = screen.getByRole("button", {
			name: "View Segmentation",
		});
		expect(button).not.toBeNull();
		expect(button.getAttribute("disabled")).toBe("");
	});

	test("modelが設定されている場合はボタンが有効化されていること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			...testInspectionParam,
			model: "test-model",
		});

		// Act
		render(<ViewSegmentationButton />);

		// Assert
		const button = screen.getByRole("button", {
			name: "View Segmentation",
		});
		expect(button).not.toBeNull();
		expect(button.getAttribute("disabled")).toBeNull();
	});

	test("ボタンをクリックするとwindow.openが正しいURLで呼び出されること", async () => {
		// Arrange
		const model = "test-model";
		useInspectionParamSpy.mockReturnValue({
			...testInspectionParam,
			model,
		});
		render(<ViewSegmentationButton />);
		const user = userEvent.setup();

		// Act
		await user.click(screen.getByRole("button", { name: "View Segmentation" }));

		// Assert
		expect(window.open).toHaveBeenCalledTimes(1);
		expect(window.open).toHaveBeenCalledWith(getSegmentationURL(model));
	});

	test("modelが変更されると無効化状態が更新されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue(testInspectionParam);
		const { rerender } = render(<ViewSegmentationButton />);

		// Act - 最初は無効化されている
		let button = screen.getByRole("button", { name: "View Segmentation" });
		expect(button.getAttribute("disabled")).toBe("");

		// modelを設定して再レンダリング
		useInspectionParamSpy.mockReturnValue({
			...testInspectionParam,
			model: "new-model",
		});
		rerender(<ViewSegmentationButton />);

		// Assert - 有効化されている
		button = screen.getByRole("button", { name: "View Segmentation" });
		expect(button.getAttribute("disabled")).toBeNull();
	});

	test("有効なmodelから空文字に変更されるとボタンが無効化されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			...testInspectionParam,
			model: "existing-model",
		});
		const { rerender } = render(<ViewSegmentationButton />);

		// Act - 最初は有効化されている
		let button = screen.getByRole("button", { name: "View Segmentation" });
		expect(button.getAttribute("disabled")).toBeNull();

		// modelを空文字にして再レンダリング
		useInspectionParamSpy.mockReturnValue(testInspectionParam);
		rerender(<ViewSegmentationButton />);

		// Assert - 無効化されている
		button = screen.getByRole("button", { name: "View Segmentation" });
		expect(button.getAttribute("disabled")).toBe("");
	});

	test("無効化されたボタンをクリックしてもwindow.openが呼ばれないこと", async () => {
		// Arrange: (モック設定は beforeEach で実施済み)
		render(<ViewSegmentationButton />);
		const user = userEvent.setup();

		// Act: 無効化されたボタンのクリックを試みる
		try {
			await user.click(
				screen.getByRole("button", { name: "View Segmentation" }),
			);
		} catch {
			// 無効化されたボタンはクリックできない可能性がある
		}

		// Assert: window.open が呼ばれないことを検証
		expect(window.open).not.toHaveBeenCalled();
	});
});
