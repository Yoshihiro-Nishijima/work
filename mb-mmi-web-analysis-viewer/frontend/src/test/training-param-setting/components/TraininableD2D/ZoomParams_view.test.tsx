import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as LabeledNumberInput from "~/features/recipe/components/LabeledNumberInput";
import * as CheckboxFieldSet from "~/features/training-param-setting/components/CheckboxFieldSet";
import { ZoomParams } from "~/features/training-param-setting/components/TraininableD2D/ZoomParams";
import * as useTrainingParameterD2D from "~/features/training-param-setting/hooks/useTrainingParametersD2D";
import type { TrainingCountType } from "~/features/training-param-setting/hooks/useTrainingParametersD2D";

const setIsZoom = vi.fn();
const setRatioValue = vi.fn();
const useTrainingParameterD2DSpy = vi.spyOn(
	useTrainingParameterD2D,
	"useTrainingParameterD2D",
);
const useModelDetailDefault = {
	trainingCountType: "Epoch" as TrainingCountType,
	segmentsTrainingCountType: "Epoch" as TrainingCountType,
	trainingCount: 0,
	segmentsTrainingCount: 0,
	clipLimitValue: 0,
	blockSizeValue: 0,
	sigmaColorValue: 0,
	sigmaSpaceValue: 0,
	ratioValue: 1.0,
	numberOfSegmentsValue: 0,
	dummyRatioValue: 0,
	isBrightness: false,
	isBlur: false,
	isZoom: true,
	isSegmentation: false,
	setTrainingCountType: vi.fn(),
	setSegmentsTrainingCountType: vi.fn(),
	setTrainingCount: vi.fn(),
	setSegmentsTrainingCount: vi.fn(),
	setClipLimitValue: vi.fn(),
	setBlockSizeValue: vi.fn(),
	setSigmaColorValue: vi.fn(),
	setSigmaSpaceValue: vi.fn(),
	setRatioValue,
	setNumberOfSegmentsValue: vi.fn(),
	setDummyRatioValue: vi.fn(),
	setIsBrightness: vi.fn(),
	setIsBlur: vi.fn(),
	setIsZoom,
	setIsSegmentation: vi.fn(),
	setDefaultValueTrainingParameterD2D: vi.fn(),
	setMinValueTrainingParameterD2D: vi.fn(),
};

const checkboxFieldSetSpy = vi.spyOn(CheckboxFieldSet, "CheckboxFieldSet");

const labeledNumberInputSpy = vi.spyOn(
	LabeledNumberInput,
	"LabeledNumberInput",
);

describe("ZoomParams", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		useTrainingParameterD2DSpy.mockReset();
	});
	test("isZoom=trueの場合", () => {
		// Arrange
		useTrainingParameterD2DSpy.mockReturnValue({
			...useModelDetailDefault,
		});

		// Act
		render(<ZoomParams />);

		// Assert
		expect(checkboxFieldSetSpy).toBeCalledWith(
			expect.objectContaining({
				label: "Zoom",
				checked: true,
				setChecked: setIsZoom,
			}),
			{},
		);

		expect(labeledNumberInputSpy).toBeCalledWith(
			expect.objectContaining({
				label: "Ratio:",
				num: useModelDetailDefault.ratioValue,
				setNum: setRatioValue,
				decimalPlaces: 3,
				disabled: false,
				min: 0.1,
				max: 5.0,
				step: 0.001,
			}),
			{},
		);
	});

	test("isZoom=falseの場合", () => {
		// Arrange
		useTrainingParameterD2DSpy.mockReturnValue({
			...useModelDetailDefault,
			isZoom: false,
		});

		// Act
		render(<ZoomParams />);

		// Assert
		expect(checkboxFieldSetSpy).toBeCalledWith(
			expect.objectContaining({
				label: "Zoom",
				checked: false,
				setChecked: setIsZoom,
			}),
			{},
		);

		expect(labeledNumberInputSpy).toBeCalledWith(
			expect.objectContaining({
				label: "Ratio:",
				num: useModelDetailDefault.ratioValue,
				setNum: setRatioValue,
				decimalPlaces: 3,
				disabled: true,
				min: 0.1,
				max: 5.0,
				step: 0.001,
			}),
			{},
		);
	});

	test("Zoom クリック(on→off)", async () => {
		// Arrange
		useTrainingParameterD2DSpy.mockReturnValue({
			...useModelDetailDefault,
		});

		// Act
		render(<ZoomParams />);
		const user = userEvent.setup();
		await user.click(screen.getByText("Zoom"));

		// Assert
		expect(setIsZoom).toBeCalledWith(false);
	});

	test("Zoom クリック(off→on)", async () => {
		// Arrange
		useTrainingParameterD2DSpy.mockReturnValue({
			...useModelDetailDefault,
			isZoom: false,
		});

		// Act
		render(<ZoomParams />);
		const user = userEvent.setup();
		await user.click(screen.getByText("Zoom"));

		// Assert
		expect(setIsZoom).toBeCalledWith(true);
	});
});
