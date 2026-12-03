import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { ModelNameSetting } from "~/features/training-mode/components/ModelNameSetting";
import * as useModelNameParam from "~/features/training-mode/hooks/useModelNameParam";
import * as useTrainingQueue from "~/features/training-mode/hooks/useTrainingQueue";
import * as useTrainingParameterD2D from "~/features/training-param-setting/hooks/useTrainingParametersD2D";
import * as useTrainingParameterD2DB from "~/features/training-param-setting/hooks/useTrainingParametersD2DB";

const useModelNameParamSpy = vi.spyOn(useModelNameParam, "useModelNameParam");
const setModelName = vi.fn();
const setIsValidModelName = vi.fn();
const defaultModelNameParam = {
	modelName: "20241010_123456_",
	setModelName,
	baseModelName: "model_0001",
	setBaseModelName: vi.fn(),
	isValidModelName: true,
	setIsValidModelName,
};

const useTrainingQueueSpy = vi.spyOn(
	useTrainingQueue,
	"useDeleteTrainingModel",
);
const setIsTrainingJobQueued = vi.fn();
useTrainingQueueSpy.mockReturnValue({
	setIsTrainingJobQueued,
	doDeleteTrainingModel: vi.fn(),
	isDeleted: undefined,
	resetDeleted: vi.fn(),
});

const useTrainingParameterD2DSpy = vi.spyOn(
	useTrainingParameterD2D,
	"useTrainingParameterD2D",
);
const useTrainingParameterD2DBSpy = vi.spyOn(
	useTrainingParameterD2DB,
	"useTrainingParameterD2DB",
);
const setDefaultValueTrainingParameterD2D = vi.fn();
const setDefaultValueTrainingParameterD2DB = vi.fn();
useTrainingParameterD2DSpy.mockReturnValue({
	trainingCountType: "Epoch",
	segmentsTrainingCountType: "Epoch",
	trainingCount: 0,
	segmentsTrainingCount: 0,
	clipLimitValue: 0,
	blockSizeValue: 0,
	sigmaColorValue: 0,
	sigmaSpaceValue: 0,
	ratioValue: 1.0,
	numberOfSegmentsValue: 0,
	dummyRatioValue: 0,
	isBrightness: true,
	isBlur: true,
	isZoom: false,
	isSegmentation: false,
	setTrainingCountType: vi.fn(),
	setSegmentsTrainingCountType: vi.fn(),
	setTrainingCount: vi.fn(),
	setSegmentsTrainingCount: vi.fn(),
	setClipLimitValue: vi.fn(),
	setBlockSizeValue: vi.fn(),
	setSigmaColorValue: vi.fn(),
	setSigmaSpaceValue: vi.fn(),
	setRatioValue: vi.fn(),
	setNumberOfSegmentsValue: vi.fn(),
	setDummyRatioValue: vi.fn(),
	setIsBrightness: vi.fn(),
	setIsBlur: vi.fn(),
	setIsZoom: vi.fn(),
	setIsSegmentation: vi.fn(),
	setDefaultValueTrainingParameterD2D,
	setMinValueTrainingParameterD2D: vi.fn(),
});

useTrainingParameterD2DBSpy.mockReturnValue({
	iterationValue: 0,
	isShadingCorrection: true,
	shadingLevelType: 1,
	isGaussFilter: true,
	gaussFilterLevelType: 1,
	isDyadic: true,
	setIterationValue: vi.fn(),
	setIsShadingCorrection: vi.fn(),
	setShadingLevelType: vi.fn(),
	setIsGaussFilter: vi.fn(),
	setGaussFilterLevelType: vi.fn(),
	setIsDyadic: vi.fn(),
	setDefaultValueTrainingParameterD2DB,
	setMinValueTrainingParameterD2DB: vi.fn(),
});

describe("ModelNameSetting Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		useModelNameParamSpy.mockReset();
	});

	test("ModelNameSetting modelName描画確認", () => {
		useModelNameParamSpy.mockReturnValue(defaultModelNameParam);

		render(<ModelNameSetting />);
		expect(screen.queryByDisplayValue("20241010_123456_")).not.toBeNull();
		expect(screen.getByRole("textbox")).toHaveProperty("disabled", false);
	});

	test("ModelNameSetting baseModelNameが空の場合は入力不可", () => {
		useModelNameParamSpy.mockReturnValue({
			...defaultModelNameParam,
			baseModelName: "",
		});

		render(<ModelNameSetting />);
		const textbox = screen.getByRole("textbox");
		expect(textbox).toHaveProperty("disabled", true);
		expect(
			screen.queryByText("Please select a Base Model first."),
		).toBeDefined();
	});

	test("ModelNameSetting modelNameデフォルト値設定確認", () => {
		useModelNameParamSpy.mockReturnValue({
			...defaultModelNameParam,
			modelName: "",
		});
		// 現在時刻を固定化
		const mockDate = new Date(2012, 2, 4, 5, 6, 7);
		vi.setSystemTime(mockDate);

		render(<ModelNameSetting />);
		expect(setModelName).toBeCalledWith("20120304_050607_");
		expect(setIsValidModelName).toBeCalledWith(true);
		expect(setDefaultValueTrainingParameterD2D).toBeCalled();
		expect(setDefaultValueTrainingParameterD2DB).toBeCalled();
	});

	test("ModelNameSetting baseModelNameが空の場合はデフォルト値設定をスキップ", () => {
		useModelNameParamSpy.mockReturnValue({
			...defaultModelNameParam,
			modelName: "",
			baseModelName: "",
		});

		render(<ModelNameSetting />);
		expect(setModelName).not.toBeCalled();
		expect(setDefaultValueTrainingParameterD2D).not.toBeCalled();
		expect(setDefaultValueTrainingParameterD2DB).not.toBeCalled();
	});

	test("ModelNameSetting modelName更新(正常) 確認", () => {
		useModelNameParamSpy.mockReturnValue(defaultModelNameParam);

		render(<ModelNameSetting />);
		// 入力操作
		fireEvent.change(screen.getByRole("textbox"), {
			target: { value: "20241010_123456_Recipe0101_D2D" },
		});

		expect(setModelName).toBeCalledWith("20241010_123456_Recipe0101_D2D");
		expect(setIsValidModelName).toBeCalledWith(true);
		expect(setIsTrainingJobQueued).toBeCalledWith(false);
		expect(setDefaultValueTrainingParameterD2D).not.toBeCalled();
		expect(setDefaultValueTrainingParameterD2DB).not.toBeCalled();
	});

	test("ModelNameSetting modelName更新(異常) 確認", () => {
		useModelNameParamSpy.mockReturnValue(defaultModelNameParam);

		render(<ModelNameSetting />);
		// 入力操作
		fireEvent.change(screen.getByRole("textbox"), {
			target: { value: "@" },
		});

		expect(setModelName).toBeCalledWith("@");
		expect(setIsValidModelName).toBeCalledWith(false);
		expect(setIsTrainingJobQueued).toBeCalledWith(false);
	});

	test("ModelNameSetting modelName更新(文字列なし) 確認", () => {
		useModelNameParamSpy.mockReturnValue(defaultModelNameParam);

		render(<ModelNameSetting />);
		// 入力操作
		fireEvent.change(screen.getByRole("textbox"), {
			target: { value: "" },
		});

		expect(setModelName).toBeCalledWith("");
		expect(setIsValidModelName).toBeCalledWith(false);
		expect(setIsTrainingJobQueued).toBeCalledWith(false);
	});

	test("ModelNameSetting modelName異常時メッセージ 確認", () => {
		useModelNameParamSpy.mockReturnValue({
			...defaultModelNameParam,
			modelName: "@",
			isValidModelName: false,
		});

		render(<ModelNameSetting />);

		expect(screen.queryByText("Is in the wrong format")).not.toBeNull();
	});
});
