import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as LabeledNumberInput from "~/features/recipe/components/LabeledNumberInput";
import * as LabeledSelect from "~/features/recipe/components/LabeledSelect";
import { TrainingParametersD2DB } from "~/features/training-param-setting/components/TrainingParametersD2DB";
import * as useTrainingParameterD2DB from "~/features/training-param-setting/hooks/useTrainingParametersD2DB";

const labeledNumberInputSpy = vi.spyOn(
	LabeledNumberInput,
	"LabeledNumberInput",
);
const labeledSelectSpy = vi.spyOn(LabeledSelect, "LabeledSelect");

const useTrainingParameterD2DBSpy = vi.spyOn(
	useTrainingParameterD2DB,
	"useTrainingParameterD2DB",
);
const setIterationValue = vi.fn();
const setIsShadingCorrection = vi.fn();
const setShadingLevelType = vi.fn();
const setIsGaussFilter = vi.fn();
const setGaussFilterLevelType = vi.fn();
const setIsDyadic = vi.fn();
const useModelDetailDefault = {
	iterationValue: 1000,
	isShadingCorrection: false,
	shadingLevelType: 1,
	isGaussFilter: false,
	gaussFilterLevelType: 1,
	isDyadic: false,
	setIterationValue,
	setIsShadingCorrection,
	setShadingLevelType,
	setIsGaussFilter,
	setGaussFilterLevelType,
	setIsDyadic,
	setIsGotTrainingDetail: vi.fn(),
	getExecuteTrainingParam: vi.fn(),
	setDefaultValueTrainingParameterD2DB: vi.fn(),
	setMinValueTrainingParameterD2DB: vi.fn(),
};

// 検証用定数
const SHAGING_CORRECTION_LIST = ["On", "Off"];
const GAUSS_FILTER_LIST = ["On", "Off"];
const DYADIC_LIST = ["On", "Off"];
const SHADING_LEVEL_TYPE_LIST = ["1", "2", "3", "4", "5"];
const GAUSS_FILTER_LEVEL_TYPE_LIST = ["1", "2", "3", "4", "5"];

describe("TrainingParametersD2DB", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		useTrainingParameterD2DBSpy.mockReset();
	});
	test("初期表示", () => {
		// Arrange
		useTrainingParameterD2DBSpy.mockReturnValue({ ...useModelDetailDefault });

		// Act
		render(<TrainingParametersD2DB />);

		// Assert
		expect(labeledNumberInputSpy).toBeCalledWith(
			expect.objectContaining({
				label: "Iteration:",
				num: useModelDetailDefault.iterationValue,
				setNum: setIterationValue,
				min: 1,
				max: 100000,
			}),
			{},
		);
		expect(labeledSelectSpy).toHaveBeenNthCalledWith(
			1,
			expect.objectContaining({
				item: "Off",
				label: "Shading Correction:",
				selectOptions: [...SHAGING_CORRECTION_LIST],
			}),
			{},
		);
		expect(labeledSelectSpy).toHaveBeenNthCalledWith(
			2,
			expect.objectContaining({
				item: useModelDetailDefault.shadingLevelType.toString(),
				label: "Shading Level:",
				selectOptions: [...SHADING_LEVEL_TYPE_LIST],
			}),
			{},
		);
		expect(labeledSelectSpy).toHaveBeenNthCalledWith(
			3,
			expect.objectContaining({
				item: "Off",
				label: "Gauss Filter:",
				selectOptions: [...GAUSS_FILTER_LIST],
			}),
			{},
		);
		expect(labeledSelectSpy).toHaveBeenNthCalledWith(
			4,
			expect.objectContaining({
				item: useModelDetailDefault.gaussFilterLevelType.toString(),
				label: "Gauss Filter Level:",
				selectOptions: [...GAUSS_FILTER_LEVEL_TYPE_LIST],
			}),
			{},
		);
		expect(labeledSelectSpy).toHaveBeenNthCalledWith(
			5,
			expect.objectContaining({
				item: "Off",
				label: "Dyadic:",
				selectOptions: [...DYADIC_LIST],
			}),
			{},
		);
	});
	test("setIterationValue確認", () => {
		useTrainingParameterD2DBSpy.mockReturnValue({
			...useModelDetailDefault,
		});

		render(<TrainingParametersD2DB />);

		fireEvent.change(screen.getByDisplayValue("1000"), {
			target: { value: "1200" },
		});
		expect(setIterationValue).toBeCalledWith(1200);
	});
	test("setIsShadingCorrection確認", () => {
		useTrainingParameterD2DBSpy.mockReturnValue({
			...useModelDetailDefault,
			isShadingCorrection: true,
		});

		render(<TrainingParametersD2DB />);

		const target = screen.getByDisplayValue("On");
		fireEvent.change(target, { target: { value: "Off" } });
		expect(setIsShadingCorrection).toBeCalledWith(false);
	});
	test("setShadingLevelType確認", () => {
		useTrainingParameterD2DBSpy.mockReturnValue({
			...useModelDetailDefault,
			shadingLevelType: 2,
		});

		render(<TrainingParametersD2DB />);

		const target = screen.getByDisplayValue("2");
		fireEvent.change(target, { target: { value: "3" } });
		expect(setShadingLevelType).toBeCalledWith("3");
	});
	test("setIsGaussFilter確認", () => {
		useTrainingParameterD2DBSpy.mockReturnValue({
			...useModelDetailDefault,
			isGaussFilter: true,
		});

		render(<TrainingParametersD2DB />);

		const target = screen.getByDisplayValue("On");
		fireEvent.change(target, { target: { value: "Off" } });
		expect(setIsGaussFilter).toBeCalledWith(false);
	});
	test("setGaussFilterLevelType確認", () => {
		useTrainingParameterD2DBSpy.mockReturnValue({
			...useModelDetailDefault,
			gaussFilterLevelType: 2,
		});

		render(<TrainingParametersD2DB />);

		const target = screen.getByDisplayValue("2");
		fireEvent.change(target, { target: { value: "3" } });
		expect(setGaussFilterLevelType).toBeCalledWith("3");
	});
	test("setIsDyadic確認", () => {
		useTrainingParameterD2DBSpy.mockReturnValue({
			...useModelDetailDefault,
			isDyadic: true,
		});

		render(<TrainingParametersD2DB />);

		const target = screen.getByDisplayValue("On");
		fireEvent.change(target, { target: { value: "Off" } });
		expect(setIsDyadic).toBeCalledWith(false);
	});
});
