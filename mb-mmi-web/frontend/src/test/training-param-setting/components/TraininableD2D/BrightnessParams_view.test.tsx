import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as LabeledNumberInput from "~/features/recipe/components/LabeledNumberInput";
import { BrightnessParams } from "~/features/training-param-setting/components/TraininableD2D/BrightnessParams";
import * as useTrainingParameterD2D from "~/features/training-param-setting/hooks/useTrainingParametersD2D";
import type { TrainingCountType } from "~/features/training-param-setting/hooks/useTrainingParametersD2D";

const useTrainingParameterD2DSpy = vi.spyOn(
	useTrainingParameterD2D,
	"useTrainingParameterD2D",
);

const setIsBrightness = vi.fn();
const setClipLimitValue = vi.fn();
const setBlockSizeValue = vi.fn();
const labeledNumberInputSpy = vi.spyOn(
	LabeledNumberInput,
	"LabeledNumberInput",
);
const useModelDetailDefault = {
	trainingCountType: "Epoch" as TrainingCountType,
	segmentsTrainingCountType: "Epoch" as TrainingCountType,
	trainingCount: 0,
	segmentsTrainingCount: 0,
	clipLimitValue: 10,
	blockSizeValue: 256,
	sigmaColorValue: 0,
	sigmaSpaceValue: 0,
	ratioValue: 0,
	numberOfSegmentsValue: 0,
	dummyRatioValue: 0,
	isBrightness: true,
	isBlur: false,
	isZoom: false,
	isSegmentation: false,
	setTrainingCountType: vi.fn(),
	setSegmentsTrainingCountType: vi.fn(),
	setTrainingCount: vi.fn(),
	setSegmentsTrainingCount: vi.fn(),
	setClipLimitValue: setClipLimitValue,
	setBlockSizeValue: setBlockSizeValue,
	setSigmaColorValue: vi.fn(),
	setSigmaSpaceValue: vi.fn(),
	setRatioValue: vi.fn(),
	setNumberOfSegmentsValue: vi.fn(),
	setDummyRatioValue: vi.fn(),
	setIsBrightness,
	setIsBlur: vi.fn(),
	setIsZoom: vi.fn(),
	setIsSegmentation: vi.fn(),
	setDefaultValueTrainingParameterD2D: vi.fn(),
	setMinValueTrainingParameterD2D: vi.fn(),
};

describe("BrightnessParams", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		useTrainingParameterD2DSpy.mockReset();
	});

	test("isBrightness:true のとき入力が活性となる", () => {
		// Arrange
		useTrainingParameterD2DSpy.mockReturnValue({
			...useModelDetailDefault,
		});

		// Act: コンポーネントをレンダリング
		render(<BrightnessParams />);

		// Assert
		expect(labeledNumberInputSpy).toHaveBeenNthCalledWith(
			1,
			expect.objectContaining({
				label: "Clip Limit:",
				num: useModelDetailDefault.clipLimitValue,
				setNum: setClipLimitValue,
				disabled: false,
				min: 1,
				max: 999,
			}),
			{},
		);
		expect(labeledNumberInputSpy).toHaveBeenNthCalledWith(
			2,
			expect.objectContaining({
				label: "Block Size:",
				num: useModelDetailDefault.blockSizeValue,
				setNum: setBlockSizeValue,
				disabled: false,
				min: 128,
				max: 9999,
			}),
			{},
		);

		// Checkbox が checked であることを検証
		const checkbox = screen.queryByRole("checkbox", {
			name: "Brightness Contrast Correction",
		});
		expect(checkbox).not.toBeNull();
		expect(checkbox?.getAttribute("checked")).not.toBeNull();
	});

	test("isBrightness:false のとき入力が非活性となる", () => {
		// Arrange
		useTrainingParameterD2DSpy.mockReturnValue({
			...useModelDetailDefault,
			isBrightness: false,
		});

		// Act
		render(<BrightnessParams />);

		// Assert: 各入力が disabled 属性を持つことを検証
		expect(labeledNumberInputSpy).toHaveBeenNthCalledWith(
			1,
			expect.objectContaining({
				label: "Clip Limit:",
				num: useModelDetailDefault.clipLimitValue,
				setNum: setClipLimitValue,
				disabled: true,
				min: 1,
				max: 999,
			}),
			{},
		);
		expect(labeledNumberInputSpy).toHaveBeenNthCalledWith(
			2,
			expect.objectContaining({
				label: "Block Size:",
				num: useModelDetailDefault.blockSizeValue,
				setNum: setBlockSizeValue,
				disabled: true,
				min: 128,
				max: 9999,
			}),
			{},
		);

		// Checkbox が unchecked であることを検証
		const checkbox = screen.queryByRole("checkbox", {
			name: "Brightness Contrast Correction",
		});
		expect(checkbox).not.toBeNull();
		expect(checkbox?.getAttribute("checked")).toBeNull();
	});

	test("BrightnessParams Brightness クリック(on→off) setIsBrightness が false で呼ばれる", async () => {
		// Arrange
		useTrainingParameterD2DSpy.mockReturnValue({
			...useModelDetailDefault,
		});

		// Act
		render(<BrightnessParams />);
		const user = userEvent.setup();
		await user.click(screen.getByText("Brightness Contrast Correction"));

		// Assert
		expect(setIsBrightness).toBeCalledWith(false);
	});

	test("BrightnessParams Brightness クリック(off→on) setIsBrightness が true で呼ばれる", async () => {
		// Arrange
		useTrainingParameterD2DSpy.mockReturnValue({
			...useModelDetailDefault,
			isBrightness: false,
		});

		// Act
		render(<BrightnessParams />);
		const user = userEvent.setup();
		await user.click(screen.getByText("Brightness Contrast Correction"));

		// Assert
		expect(setIsBrightness).toBeCalledWith(true);
	});
});
