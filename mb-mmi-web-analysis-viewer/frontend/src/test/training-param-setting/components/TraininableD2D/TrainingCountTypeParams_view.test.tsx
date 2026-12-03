import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React, { type ReactNode } from "react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

const namespace = "TrainingCountTypeParams_view.test";

// MUI をモックして capture handle を登録
vi.mock("@mui/material", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/material")>();

	const radioGroupHandle = defineComponentCapture<
		Record<string, unknown> & { children?: ReactNode }
	>("RadioGroup", {
		testId: "radio-group-mock",
		renderLabel: (props) => props.children,
		namespace: "TrainingCountTypeParams_view.test",
	});
	const formControlLabelHandle = defineComponentCapture<
		Record<string, unknown> & { label?: ReactNode }
	>("FormControlLabel", {
		testId: "form-control-label-mock",
		renderLabel: (props) => props.label,
		namespace: "TrainingCountTypeParams_view.test",
	});

	registerToGlobalRegistry(radioGroupHandle);
	registerToGlobalRegistry(formControlLabelHandle);

	return {
		...actual,
		RadioGroup: radioGroupHandle.comp,
		FormControlLabel: formControlLabelHandle.comp,
	};
});

import { Radio } from "@mui/material";
import * as Elements from "~/components/elements";
import { TrainingCountTypeParams } from "~/features/training-param-setting/components/TraininableD2D/TrainingCountTypeParams";

// 検証用定数
const COUNT_TYPE_EPOCH = "Epoch";
const COUNT_TYPE_ITERATION = "Iteration";
const TRAINING_COUNT = 1000;
const DISABLED_FALSE = false;
const DISABLED_UNDEFINED = undefined;
const DISABLED_TRUE = true;
const MIN = 1;
const MAX = 100000;

const numberInputSpy = vi.spyOn(Elements, "NumberInput");

const setCountType = vi.fn();
const setCount = vi.fn();

describe("TrainingCountTypeParams", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		resetGlobalCaptureRegistry(namespace);
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("countType=Epoch, disabled=falseの場合", () => {
		// Act
		render(
			<TrainingCountTypeParams
				countType={COUNT_TYPE_EPOCH}
				count={TRAINING_COUNT}
				setCountType={setCountType}
				setCount={setCount}
				disabled={DISABLED_FALSE}
				min={MIN}
				max={MAX}
			/>,
		);

		// Assert
		// RadioGroup の検証
		const groupHandle = getFromGlobalRegistry("RadioGroup", namespace);
		const groupCaptured = groupHandle?.getCaptured() ?? [];
		expect(groupCaptured).toHaveLength(1);
		expect(groupCaptured[0]).toMatchObject({
			value: COUNT_TYPE_EPOCH,
			row: true,
		});

		// FormControlLabel の検証
		const labelHandle = getFromGlobalRegistry("FormControlLabel", namespace);
		const labels = labelHandle?.getCaptured() ?? [];
		expect(labels).toHaveLength(2);
		expect(labels[0]).toMatchObject({
			value: "Epoch",
			disabled: DISABLED_FALSE,
			label: "Epoch",
		});
		expect(labels[1]).toMatchObject({
			value: "Iteration",
			disabled: DISABLED_FALSE,
			label: "Iteration",
		});

		// FormControlLabel の control に Radio が渡されていることを検証
		for (const l of labels) {
			const control = (l as { control?: React.ReactElement }).control;
			expect(React.isValidElement(control)).toBe(true);
			expect((control as React.ReactElement).type).toBe(Radio);
		}

		// NumberInput の検証
		expect(numberInputSpy).toBeCalledWith(
			expect.objectContaining({
				num: TRAINING_COUNT,
				setNum: setCount,
				sx: { width: "100%" },
				disabled: DISABLED_FALSE,
				min: MIN,
				max: MAX,
			}),
			{},
		);
	});

	test("countType=Epoch, disabled=trueの場合", () => {
		// Arrange & Act
		render(
			<TrainingCountTypeParams
				countType={COUNT_TYPE_EPOCH}
				count={TRAINING_COUNT}
				setCountType={setCountType}
				setCount={setCount}
				disabled={DISABLED_TRUE}
				min={MIN}
				max={MAX}
			/>,
		);

		// Assert
		// RadioGroup の検証
		const groupHandle = getFromGlobalRegistry("RadioGroup", namespace);
		const groupCaptured = groupHandle?.getCaptured() ?? [];
		expect(groupCaptured).toHaveLength(1);
		expect(groupCaptured[0]).toMatchObject({
			value: COUNT_TYPE_EPOCH,
			row: true,
		});

		// FormControlLabel の検証
		const labelHandle = getFromGlobalRegistry("FormControlLabel", namespace);
		const labels = labelHandle?.getCaptured() ?? [];
		expect(labels).toHaveLength(2);
		expect(labels[0]).toMatchObject({
			value: "Epoch",
			disabled: DISABLED_TRUE,
			label: "Epoch",
		});
		expect(labels[1]).toMatchObject({
			value: "Iteration",
			disabled: DISABLED_TRUE,
			label: "Iteration",
		});

		// FormControlLabel の control に Radio が渡されていることを検証
		for (const l of labels) {
			const control = (l as { control?: React.ReactElement }).control;
			expect(React.isValidElement(control)).toBe(true);
			expect((control as React.ReactElement).type).toBe(Radio);
		}

		// NumberInput の検証
		expect(numberInputSpy).toBeCalledWith(
			expect.objectContaining({
				num: TRAINING_COUNT,
				setNum: setCount,
				sx: { width: "100%" },
				disabled: DISABLED_TRUE,
				min: MIN,
				max: MAX,
			}),
			{},
		);
	});

	test("countType=Epoch, disabled=undefinedの場合", () => {
		// Act
		render(
			<TrainingCountTypeParams
				countType={COUNT_TYPE_EPOCH}
				count={TRAINING_COUNT}
				setCountType={setCountType}
				setCount={setCount}
				disabled={DISABLED_UNDEFINED}
				min={MIN}
				max={MAX}
			/>,
		);

		// Assert
		// RadioGroup の検証
		const groupHandle = getFromGlobalRegistry("RadioGroup", namespace);
		const groupCaptured = groupHandle?.getCaptured() ?? [];
		expect(groupCaptured).toHaveLength(1);
		expect(groupCaptured[0]).toMatchObject({
			value: COUNT_TYPE_EPOCH,
			row: true,
		});

		// FormControlLabel の検証
		const labelHandle = getFromGlobalRegistry("FormControlLabel", namespace);
		const labels = labelHandle?.getCaptured() ?? [];
		expect(labels).toHaveLength(2);
		expect(labels[0]).toMatchObject({
			value: "Epoch",
			disabled: DISABLED_UNDEFINED,
			label: "Epoch",
		});
		expect(labels[1]).toMatchObject({
			value: "Iteration",
			disabled: DISABLED_UNDEFINED,
			label: "Iteration",
		});

		// FormControlLabel の control に Radio が渡されていることを検証
		for (const l of labels) {
			const control = (l as { control?: React.ReactElement }).control;
			expect(React.isValidElement(control)).toBe(true);
			expect((control as React.ReactElement).type).toBe(Radio);
		}

		// NumberInput の検証
		expect(numberInputSpy).toBeCalledWith(
			expect.objectContaining({
				num: TRAINING_COUNT,
				setNum: setCount,
				sx: { width: "100%" },
				disabled: DISABLED_UNDEFINED,
				min: MIN,
				max: MAX,
			}),
			{},
		);
	});

	test("countType=Iteration, disabled=falseの場合", () => {
		// Act
		render(
			<TrainingCountTypeParams
				countType={COUNT_TYPE_ITERATION}
				count={TRAINING_COUNT}
				setCountType={setCountType}
				setCount={setCount}
				disabled={DISABLED_FALSE}
				min={MIN}
				max={MAX}
			/>,
		);

		// Assert
		// RadioGroup の検証
		const groupHandle = getFromGlobalRegistry("RadioGroup", namespace);
		const groupCaptured = groupHandle?.getCaptured() ?? [];
		expect(groupCaptured).toHaveLength(1);
		expect(groupCaptured[0]).toMatchObject({
			value: COUNT_TYPE_ITERATION,
			row: true,
		});

		// FormControlLabel の検証
		const labelHandle = getFromGlobalRegistry("FormControlLabel", namespace);
		const labels = labelHandle?.getCaptured() ?? [];
		expect(labels).toHaveLength(2);
		expect(labels[0]).toMatchObject({
			value: "Epoch",
			disabled: DISABLED_FALSE,
			label: "Epoch",
		});
		expect(labels[1]).toMatchObject({
			value: "Iteration",
			disabled: DISABLED_FALSE,
			label: "Iteration",
		});

		// FormControlLabel の control に Radio が渡されていることを検証
		for (const l of labels) {
			const control = (l as { control?: React.ReactElement }).control;
			expect(React.isValidElement(control)).toBe(true);
			expect((control as React.ReactElement).type).toBe(Radio);
		}

		// NumberInput の検証
		expect(numberInputSpy).toBeCalledWith(
			expect.objectContaining({
				num: TRAINING_COUNT,
				setNum: setCount,
				sx: { width: "100%" },
				disabled: DISABLED_FALSE,
				min: MIN,
				max: MAX,
			}),
			{},
		);
	});

	test("countType=Iteration, disabled=trueの場合", () => {
		// Arrange & Act
		render(
			<TrainingCountTypeParams
				countType={COUNT_TYPE_ITERATION}
				count={TRAINING_COUNT}
				setCountType={setCountType}
				setCount={setCount}
				disabled={DISABLED_TRUE}
				min={MIN}
				max={MAX}
			/>,
		);

		// Assert
		// RadioGroup の検証
		const groupHandle = getFromGlobalRegistry("RadioGroup", namespace);
		const groupCaptured = groupHandle?.getCaptured() ?? [];
		expect(groupCaptured).toHaveLength(1);
		expect(groupCaptured[0]).toMatchObject({
			value: COUNT_TYPE_ITERATION,
			row: true,
		});

		// FormControlLabel の検証
		const labelHandle = getFromGlobalRegistry("FormControlLabel", namespace);
		const labels = labelHandle?.getCaptured() ?? [];
		expect(labels).toHaveLength(2);
		expect(labels[0]).toMatchObject({
			value: "Epoch",
			disabled: DISABLED_TRUE,
			label: "Epoch",
		});
		expect(labels[1]).toMatchObject({
			value: "Iteration",
			disabled: DISABLED_TRUE,
			label: "Iteration",
		});

		// FormControlLabel の control に Radio が渡されていることを検証
		for (const l of labels) {
			const control = (l as { control?: React.ReactElement }).control;
			expect(React.isValidElement(control)).toBe(true);
			expect((control as React.ReactElement).type).toBe(Radio);
		}

		// NumberInput の検証
		expect(numberInputSpy).toBeCalledWith(
			expect.objectContaining({
				num: TRAINING_COUNT,
				setNum: setCount,
				sx: { width: "100%" },
				disabled: DISABLED_TRUE,
				min: MIN,
				max: MAX,
			}),
			{},
		);
	});

	test("countType=Iteration, disabled=undefinedの場合", () => {
		// Act
		render(
			<TrainingCountTypeParams
				countType={COUNT_TYPE_ITERATION}
				count={TRAINING_COUNT}
				setCountType={setCountType}
				setCount={setCount}
				disabled={DISABLED_UNDEFINED}
				min={MIN}
				max={MAX}
			/>,
		);

		// Assert
		// RadioGroup の検証
		const groupHandle = getFromGlobalRegistry("RadioGroup", namespace);
		const groupCaptured = groupHandle?.getCaptured() ?? [];
		expect(groupCaptured).toHaveLength(1);
		expect(groupCaptured[0]).toMatchObject({
			value: COUNT_TYPE_ITERATION,
			row: true,
		});

		// FormControlLabel の検証
		const labelHandle = getFromGlobalRegistry("FormControlLabel", namespace);
		const labels = labelHandle?.getCaptured() ?? [];
		expect(labels).toHaveLength(2);
		expect(labels[0]).toMatchObject({
			value: "Epoch",
			disabled: DISABLED_UNDEFINED,
			label: "Epoch",
		});
		expect(labels[1]).toMatchObject({
			value: "Iteration",
			disabled: DISABLED_UNDEFINED,
			label: "Iteration",
		});

		// FormControlLabel の control に Radio が渡されていることを検証
		for (const l of labels) {
			const control = (l as { control?: React.ReactElement }).control;
			expect(React.isValidElement(control)).toBe(true);
			expect((control as React.ReactElement).type).toBe(Radio);
		}

		// NumberInput の検証
		expect(numberInputSpy).toBeCalledWith(
			expect.objectContaining({
				num: TRAINING_COUNT,
				setNum: setCount,
				sx: { width: "100%" },
				disabled: DISABLED_UNDEFINED,
				min: MIN,
				max: MAX,
			}),
			{},
		);
	});

	test("count変更 setCount関数が呼ばれることを検証", async () => {
		// Arrange
		render(
			<TrainingCountTypeParams
				countType={COUNT_TYPE_EPOCH}
				count={TRAINING_COUNT}
				setCountType={setCountType}
				setCount={setCount}
				disabled={DISABLED_FALSE}
				min={MIN}
				max={MAX}
			/>,
		);
		const user = userEvent.setup();

		// Act
		const input = screen.getByDisplayValue("1000");
		await user.clear(input);
		await user.type(input, "2000");

		// Assert
		expect(setCount).toBeCalledWith(2000);
	});

	test("countType=Epoch Iterationラジオボタンクリック setCountType関数が呼ばれることを検証", () => {
		// Arrange
		render(
			<TrainingCountTypeParams
				countType={COUNT_TYPE_EPOCH}
				count={TRAINING_COUNT}
				setCountType={setCountType}
				setCount={setCount}
				disabled={DISABLED_FALSE}
				min={MIN}
				max={MAX}
			/>,
		);

		// Act
		const groupHandle = getFromGlobalRegistry("RadioGroup", namespace);
		const groupCaptured = groupHandle?.getCaptured() ?? [];
		const firstCaptured = groupCaptured[0] as
			| { onChange?: (e: { target: { value: string } }) => void }
			| undefined;
		if (typeof firstCaptured?.onChange === "function") {
			firstCaptured.onChange({ target: { value: "Iteration" } });
		}

		// Assert
		expect(setCountType).toBeCalledWith("Iteration");
	});

	test("countType=Iteration Epochラジオボタンクリック setCountType関数が呼ばれることを検証", () => {
		// Arrange
		render(
			<TrainingCountTypeParams
				countType={COUNT_TYPE_ITERATION}
				count={TRAINING_COUNT}
				setCountType={setCountType}
				setCount={setCount}
				disabled={DISABLED_FALSE}
				min={MIN}
				max={MAX}
			/>,
		);

		// Act
		const groupHandle2 = getFromGlobalRegistry("RadioGroup", namespace);
		const groupCaptured2 = groupHandle2?.getCaptured() ?? [];
		const firstCaptured2 = groupCaptured2[0] as
			| { onChange?: (e: { target: { value: string } }) => void }
			| undefined;
		if (typeof firstCaptured2?.onChange === "function") {
			firstCaptured2.onChange({ target: { value: "Epoch" } });
		}

		// Assert
		expect(setCountType).toBeCalledWith("Epoch");
	});
});
