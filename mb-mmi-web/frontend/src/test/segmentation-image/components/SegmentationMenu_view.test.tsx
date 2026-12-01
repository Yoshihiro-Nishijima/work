import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import {
	SegmentationMenu,
	maxMagnification,
	minMagnification,
} from "~/features/segmentation-image/components/SegmentationMenu";
import * as useSegmentationImageViewProp from "~/features/segmentation-image/hooks/useSegmentationImageViewProp";
import type { SegmentationImageViewProps } from "~/features/segmentation-image/types";

const testDataImageView: SegmentationImageViewProps = {
	showSegmentation: true,
	segmentationAlpha: 0,
	magnification: 0.2,
	showScale: false,
	viewW: 6200,
	viewH: 5400,
	centerX: 1500,
	centerY: 1500,
};

const setShowSegmentation = vi.fn();
const setSegmentationAlpha = vi.fn();
const setMagnification = vi.fn();
const useSegmentationImageViewPropSpy = vi.spyOn(
	useSegmentationImageViewProp,
	"useSegmentationImageViewProp",
);

describe("SegmentationMenu", () => {
	beforeEach(() => {
		useSegmentationImageViewPropSpy.mockReturnValue({
			imageViewProp: testDataImageView,
			setShowSegmentation,
			setSegmentationAlpha,
			setMagnification,
			setViewWH: vi.fn(),
			setCenterXY: vi.fn(),
			setShowScale: vi.fn(),
		});
	});
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	describe("初期表示", () => {
		test("Segmentationチェックボックス、SegmentationAlphaスライダー、Magnificationスライダーが表示される", () => {
			// Arrange - Act
			render(<SegmentationMenu />);

			// Assert
			const checkboxSegmentation = screen.queryByRole("checkbox", {
				name: "Segmentation",
			}) as HTMLInputElement;
			expect(checkboxSegmentation).not.toBeNull();
			expect(checkboxSegmentation.checked).toBe(true);

			const sliderAry = screen.getAllByRole("slider");
			expect(sliderAry).toHaveLength(2);
			expect(sliderAry[0].getAttribute("max")).toBe(String(100));
			expect(sliderAry[0].getAttribute("min")).toBe(String(0));
			expect(sliderAry[0].getAttribute("step")).toBe(String(1));
			expect(sliderAry[0].getAttribute("value")).toBe(String(0));

			expect(sliderAry[1].getAttribute("max")).toBe(
				String(maxMagnification * 100),
			);
			expect(sliderAry[1].getAttribute("min")).toBe(
				String(minMagnification * 100),
			);
			expect(sliderAry[1].getAttribute("step")).toBe(String(10));
			expect(sliderAry[1].getAttribute("value")).toBe(String(20));
		});

		test("showSegmentation=true の場合 チェックボックスがチェック状態", () => {
			// Arrange - Act
			render(<SegmentationMenu />);

			// Assert
			const checkboxSegmentation = screen.getByRole("checkbox", {
				name: "Segmentation",
			}) as HTMLInputElement;
			expect(checkboxSegmentation.checked).toBe(true);
		});

		test("showSegmentation=false の場合 チェックボックスが未チェック状態", () => {
			// Arrange
			useSegmentationImageViewPropSpy.mockReturnValue({
				imageViewProp: { ...testDataImageView, showSegmentation: false },
				setShowSegmentation,
				setSegmentationAlpha,
				setMagnification,
				setViewWH: vi.fn(),
				setCenterXY: vi.fn(),
				setShowScale: vi.fn(),
			});

			// Act
			render(<SegmentationMenu />);

			// Assert
			const checkboxSegmentation = screen.getByRole("checkbox", {
				name: "Segmentation",
			}) as HTMLInputElement;
			expect(checkboxSegmentation.checked).toBe(false);
		});
	});

	describe("チェックボックス操作", () => {
		test("チェックボックスをクリック チェックONの場合 setShowSegmentationがfalseで呼ばれる", async () => {
			// Arrange
			render(<SegmentationMenu />);
			const checkboxSegmentation = screen.getByRole("checkbox", {
				name: "Segmentation",
			});

			// Act
			const user = userEvent.setup();
			await user.click(checkboxSegmentation);

			// Assert
			expect(setShowSegmentation).toHaveBeenCalledWith(false);
		});

		test("チェックボックスをクリック チェックOFFの場合 setShowSegmentationがtrueで呼ばれる", async () => {
			// Arrange
			useSegmentationImageViewPropSpy.mockReturnValue({
				imageViewProp: { ...testDataImageView, showSegmentation: false },
				setShowSegmentation,
				setSegmentationAlpha,
				setMagnification,
				setViewWH: vi.fn(),
				setCenterXY: vi.fn(),
				setShowScale: vi.fn(),
			});
			render(<SegmentationMenu />);
			const checkboxSegmentation = screen.getByRole("checkbox", {
				name: "Segmentation",
			});

			// Act
			const user = userEvent.setup();
			await user.click(checkboxSegmentation);

			// Assert
			expect(setShowSegmentation).toHaveBeenCalledWith(true);
		});
	});

	describe("スライダー操作", () => {
		test("SegmentationAlphaスライダー変更 setSegmentationAlphaが呼ばれる", () => {
			// Arrange
			render(<SegmentationMenu />);
			const sliderAry = screen.getAllByRole("slider");

			// Act
			fireEvent.change(sliderAry[0], {
				target: { value: 99 },
			});

			// Assert
			expect(setSegmentationAlpha).toHaveBeenCalledWith(99);
		});

		test("SegmentationAlphaスライダー変更 (配列) setSegmentationAlphaが呼ばれる", () => {
			// Arrange
			render(<SegmentationMenu />);
			const sliderAry = screen.getAllByRole("slider");

			// Act: value を配列で渡す
			fireEvent.change(sliderAry[0], {
				target: { value: [77] },
			});

			// Assert
			expect(setSegmentationAlpha).toHaveBeenCalledWith(77);
		});

		test("Magnificationスライダー変更 setMagnificationが呼ばれる", () => {
			// Arrange
			render(<SegmentationMenu />);
			const sliderAry = screen.getAllByRole("slider");

			// Act
			fireEvent.change(sliderAry[1], {
				target: { value: 2990 },
			});

			// Assert
			expect(setMagnification).toHaveBeenCalledWith(29.9);
		});

		test("Magnificationスライダー変更 (配列) setMagnificationが呼ばれる", () => {
			// Arrange
			render(<SegmentationMenu />);
			const sliderAry = screen.getAllByRole("slider");

			// Act: value を配列で渡す
			fireEvent.change(sliderAry[1], {
				target: { value: [2500] },
			});

			// Assert
			expect(setMagnification).toHaveBeenCalledWith(25);
		});
	});
});
