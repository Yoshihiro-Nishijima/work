import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as LabeledNumberInput from "~/features/recipe/components/LabeledNumberInput";
import { SegmentationParams } from "~/features/training-param-setting/components/TraininableD2D/SegmentationParams";
import * as TrainingCountTypeParamsModule from "~/features/training-param-setting/components/TraininableD2D/TrainingCountTypeParams";
import * as useTrainingParameterD2D from "~/features/training-param-setting/hooks/useTrainingParametersD2D";
import type { TrainingCountType } from "~/features/training-param-setting/hooks/useTrainingParametersD2D";

const setIsSegmentation = vi.fn();
const setSegmentsTrainingCountType = vi.fn();
const setSegmentsTrainingCount = vi.fn();
const setNumberOfSegmentsValue = vi.fn();
const setDummyRatioValue = vi.fn();
const useTrainingParameterD2DSpy = vi.spyOn(
	useTrainingParameterD2D,
	"useTrainingParameterD2D",
);
const useTrainingParameterD2DDefault = {
	trainingCountType: "Epoch" as TrainingCountType,
	segmentsTrainingCountType: "Epoch" as TrainingCountType,
	trainingCount: 0,
	segmentsTrainingCount: 1000,
	clipLimitValue: 0,
	blockSizeValue: 0,
	sigmaColorValue: 0,
	sigmaSpaceValue: 0,
	ratioValue: 0,
	numberOfSegmentsValue: 5,
	dummyRatioValue: 1,
	isBrightness: false,
	isBlur: false,
	isZoom: false,
	isSegmentation: true,
	setTrainingCountType: vi.fn(),
	setSegmentsTrainingCountType,
	setTrainingCount: vi.fn(),
	setSegmentsTrainingCount,
	setClipLimitValue: vi.fn(),
	setBlockSizeValue: vi.fn(),
	setSigmaColorValue: vi.fn(),
	setSigmaSpaceValue: vi.fn(),
	setRatioValue: vi.fn(),
	setNumberOfSegmentsValue,
	setDummyRatioValue,
	setIsBrightness: vi.fn(),
	setIsBlur: vi.fn(),
	setIsZoom: vi.fn(),
	setIsSegmentation,
	setDefaultValueTrainingParameterD2D: vi.fn(),
	setMinValueTrainingParameterD2D: vi.fn(),
};

const trainingCountTypeParamsSpy = vi.spyOn(
	TrainingCountTypeParamsModule,
	"TrainingCountTypeParams",
);
trainingCountTypeParamsSpy.mockImplementation(() => (
	<div>TrainingCountTypeParams</div>
));

const labeledNumberInputSpy = vi.spyOn(
	LabeledNumberInput,
	"LabeledNumberInput",
);
labeledNumberInputSpy.mockImplementation(() => <div>LabeledNumberInput</div>);

describe("SegmentationParams", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		useTrainingParameterD2DSpy.mockReset();
	});
	test("isSegmentation=trueならば、活性となる", () => {
		// Arrange
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});

		// Act
		render(<SegmentationParams />);

		// Assert
		expect(trainingCountTypeParamsSpy).toBeCalledWith(
			expect.objectContaining({
				countType: useTrainingParameterD2DDefault.segmentsTrainingCountType,
				count: useTrainingParameterD2DDefault.segmentsTrainingCount,
				setCountType: setSegmentsTrainingCountType,
				setCount: setSegmentsTrainingCount,
				disabled: false,
				min: 1,
				max: 100000,
			}),
			{},
		);

		expect(labeledNumberInputSpy).toHaveBeenNthCalledWith(
			1,
			expect.objectContaining({
				label: "Number Of Segments:",
				num: useTrainingParameterD2DDefault.numberOfSegmentsValue,
				setNum: setNumberOfSegmentsValue,
				labelXs: 8,
				disabled: false,
				min: 1,
				max: 10,
			}),
			{},
		);

		expect(labeledNumberInputSpy).toHaveBeenNthCalledWith(
			2,
			expect.objectContaining({
				label: "Dummy Ratio:",
				num: useTrainingParameterD2DDefault.dummyRatioValue,
				setNum: setDummyRatioValue,
				labelXs: 8,
				disabled: false,
				min: 1,
				max: 2,
			}),
			{},
		);

		// Checkbox が checked であることを検証
		const checkbox = screen.queryByRole("checkbox", {
			name: "Segmentation",
		});
		expect(checkbox).not.toBeNull();
		expect(checkbox?.getAttribute("checked")).not.toBeNull();
	});

	test("isSegmentation=falseならば、非活性となる", () => {
		// Arrange
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
			isSegmentation: false,
		});

		// Act
		render(<SegmentationParams />);

		// Assert
		expect(trainingCountTypeParamsSpy).toBeCalledWith(
			expect.objectContaining({
				countType: useTrainingParameterD2DDefault.segmentsTrainingCountType,
				count: useTrainingParameterD2DDefault.segmentsTrainingCount,
				setCountType: setSegmentsTrainingCountType,
				setCount: setSegmentsTrainingCount,
				disabled: true,
				min: 1,
				max: 100000,
			}),
			{},
		);

		expect(labeledNumberInputSpy).toHaveBeenNthCalledWith(
			1,
			expect.objectContaining({
				label: "Number Of Segments:",
				num: useTrainingParameterD2DDefault.numberOfSegmentsValue,
				setNum: setNumberOfSegmentsValue,
				labelXs: 8,
				disabled: true,
				min: 1,
				max: 10,
			}),
			{},
		);

		expect(labeledNumberInputSpy).toHaveBeenNthCalledWith(
			2,
			expect.objectContaining({
				label: "Dummy Ratio:",
				num: useTrainingParameterD2DDefault.dummyRatioValue,
				setNum: setDummyRatioValue,
				labelXs: 8,
				disabled: true,
				min: 1,
				max: 2,
			}),
			{},
		);
	});

	test("Segmentation クリック(on→off)", async () => {
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});

		render(<SegmentationParams />);
		const user = userEvent.setup();
		await user.click(screen.getByText("Segmentation"));
		expect(setIsSegmentation).toBeCalledWith(false);
	});
	test("Segmentation クリック(off→on)", async () => {
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
			isSegmentation: false,
		});

		render(<SegmentationParams />);
		const user = userEvent.setup();
		await user.click(screen.getByText("Segmentation"));
		expect(setIsSegmentation).toBeCalledWith(true);
	});
});
