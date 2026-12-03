import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as LabeledNumberInput from "~/features/recipe/components/LabeledNumberInput";
import { BlurParams } from "~/features/training-param-setting/components/TraininableD2D/BlurParams";
import * as useTrainingParameterD2D from "~/features/training-param-setting/hooks/useTrainingParametersD2D";
import type { TrainingCountType } from "~/features/training-param-setting/hooks/useTrainingParametersD2D";

const useTrainingParameterD2DSpy = vi.spyOn(
	useTrainingParameterD2D,
	"useTrainingParameterD2D",
);

const setIsBlur = vi.fn();
const setSigmaColorValue = vi.fn();
const setSigmaSpaceValue = vi.fn();
const labeledNumberInputSpy = vi.spyOn(
	LabeledNumberInput,
	"LabeledNumberInput",
);
const useModelDetailDefault = {
	trainingCountType: "Epoch" as TrainingCountType,
	segmentsTrainingCountType: "Epoch" as TrainingCountType,
	trainingCount: 0,
	segmentsTrainingCount: 0,
	clipLimitValue: 0,
	blockSizeValue: 0,
	sigmaColorValue: 5,
	sigmaSpaceValue: 2,
	ratioValue: 0,
	numberOfSegmentsValue: 0,
	dummyRatioValue: 0,
	isBrightness: false,
	isBlur: true,
	isZoom: false,
	isSegmentation: false,
	setTrainingCountType: vi.fn(),
	setSegmentsTrainingCountType: vi.fn(),
	setTrainingCount: vi.fn(),
	setSegmentsTrainingCount: vi.fn(),
	setClipLimitValue: vi.fn(),
	setBlockSizeValue: vi.fn(),
	setSigmaColorValue,
	setSigmaSpaceValue,
	setRatioValue: vi.fn(),
	setNumberOfSegmentsValue: vi.fn(),
	setDummyRatioValue: vi.fn(),
	setIsBrightness: vi.fn(),
	setIsBlur,
	setIsZoom: vi.fn(),
	setIsSegmentation: vi.fn(),
	setDefaultValueTrainingParameterD2D: vi.fn(),
	setMinValueTrainingParameterD2D: vi.fn(),
};

describe("BlurParams", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		useTrainingParameterD2DSpy.mockReset();
	});

	test("isBlur:true のとき入力が活性となる", () => {
		// Arrange: デフォルト値でフックを返す
		useTrainingParameterD2DSpy.mockReturnValue({
			...useModelDetailDefault,
		});

		// Act: コンポーネントをレンダリング
		render(<BlurParams />);

		// Assert
		expect(labeledNumberInputSpy).toHaveBeenNthCalledWith(
			1,
			expect.objectContaining({
				label: "Sigma Color:",
				num: useModelDetailDefault.sigmaColorValue,
				setNum: setSigmaColorValue,
				disabled: false,
				min: 1,
				max: 9,
			}),
			{},
		);
		expect(labeledNumberInputSpy).toHaveBeenNthCalledWith(
			2,
			expect.objectContaining({
				label: "Sigma Space:",
				num: useModelDetailDefault.sigmaSpaceValue,
				setNum: setSigmaSpaceValue,
				disabled: false,
				min: 1,
				max: 4,
			}),
			{},
		);

		// Checkbox が checked であることを検証
		const checkboxBlur = screen.queryByRole("checkbox", {
			name: "Blur",
		});
		expect(checkboxBlur).not.toBeNull();
		expect(checkboxBlur?.getAttribute("checked")).not.toBeNull();
	});

	test("isBlur:false のとき入力が非活性となる", () => {
		// Arrange
		useTrainingParameterD2DSpy.mockReturnValue({
			...useModelDetailDefault,
			isBlur: false,
		});

		// Act
		render(<BlurParams />);

		// Assert: 各入力が disabled 属性を持つことを検証
		expect(labeledNumberInputSpy).toHaveBeenNthCalledWith(
			1,
			expect.objectContaining({
				label: "Sigma Color:",
				num: useModelDetailDefault.sigmaColorValue,
				setNum: setSigmaColorValue,
				disabled: true,
				min: 1,
				max: 9,
			}),
			{},
		);
		expect(labeledNumberInputSpy).toHaveBeenNthCalledWith(
			2,
			expect.objectContaining({
				label: "Sigma Space:",
				num: useModelDetailDefault.sigmaSpaceValue,
				setNum: setSigmaSpaceValue,
				disabled: true,
				min: 1,
				max: 4,
			}),
			{},
		);

		// Checkbox が unchecked であることを検証
		const checkboxBlur = screen.queryByRole("checkbox", {
			name: "Blur",
		});
		expect(checkboxBlur).not.toBeNull();
		expect(checkboxBlur?.getAttribute("checked")).toBeNull();
	});

	test("Blur クリック(on→off) setIsBlur が false で呼ばれる", async () => {
		// Arrange
		useTrainingParameterD2DSpy.mockReturnValue({
			...useModelDetailDefault,
		});

		// Act
		render(<BlurParams />);
		const user = userEvent.setup();
		await user.click(screen.getByText("Blur"));

		// Assert
		expect(setIsBlur).toBeCalledWith(false);
	});

	test("Blur クリック(off→on) setIsBlur が true で呼ばれる", async () => {
		// Arrange
		useTrainingParameterD2DSpy.mockReturnValue({
			...useModelDetailDefault,
			isBlur: false,
		});

		// Act
		render(<BlurParams />);
		const user = userEvent.setup();
		await user.click(screen.getByText("Blur"));

		// Assert
		expect(setIsBlur).toBeCalledWith(true);
	});
});
