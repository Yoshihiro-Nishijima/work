import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as LabeledFormGrid from "~/components/elements/LabeledFormGrid";
import * as NumberInput from "~/components/elements/NumberInput";
import { LabeledNumberInput } from "~/features/recipe/components";

const numberInputSpy = vi.spyOn(NumberInput, "NumberInput");
const labeledFormGridSpy = vi.spyOn(LabeledFormGrid, "LabeledFormGrid");
describe("LabeledNumberInput Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	test("LabeledNumberInput 必須パラメータのみ設定描画確認", () => {
		const setNum = vi.fn();
		render(
			<LabeledNumberInput label="LabeledNumberInput test*" setNum={setNum} />,
		);

		const labeledFormGrid = labeledFormGridSpy.mock.calls[0][0];
		const numberInput = numberInputSpy.mock.calls[0][0];

		expect(labeledFormGrid.label).toEqual("LabeledNumberInput test*");
		expect(labeledFormGrid.labelXs).toEqual(5);
		expect(labeledFormGrid.disabled).toEqual(false);
		expect(numberInput.num).toEqual(undefined);
		expect(numberInput.max).toEqual(Number.MAX_VALUE);
		expect(numberInput.min).toEqual(0);
		expect(numberInput.step).toEqual(1);
		expect(numberInput.disabled).toEqual(false);
		expect(numberInput.decimalPlaces).toEqual(0);
	});

	test("LabeledNumberInput 初期値を変更して全パラメータ設定描画確認", () => {
		const setNum = vi.fn();
		render(
			<LabeledNumberInput
				label="LabeledNumberInput test*"
				labelXs={6}
				num={5}
				setNum={setNum}
				min={-10.0}
				max={10.0}
				step={0.001}
				disabled
				decimalPlaces={3}
			/>,
		);

		const labeledFormGrid = labeledFormGridSpy.mock.calls[0][0];
		const numberInput = numberInputSpy.mock.calls[0][0];

		expect(labeledFormGrid.label).toEqual("LabeledNumberInput test*");
		expect(labeledFormGrid.labelXs).toEqual(6);
		expect(labeledFormGrid.disabled).toEqual(true);
		expect(numberInput.num).toEqual(5);
		expect(numberInput.max).toEqual(10.0);
		expect(numberInput.min).toEqual(-10.0);
		expect(numberInput.step).toEqual(0.001);
		expect(numberInput.disabled).toEqual(true);
		expect(numberInput.decimalPlaces).toEqual(3);
	});

	test("LabeledNumberInput 小数点以下描画確認", () => {
		const setNum = vi.fn();
		render(
			<LabeledNumberInput
				label="LabeledNumberInput test*"
				labelXs={6}
				num={5.678}
				setNum={setNum}
				min={-10.0}
				max={10.0}
				step={0.001}
				decimalPlaces={3}
			/>,
		);
		expect(screen.queryByDisplayValue("5.678")).not.toBeNull();
	});

	test("LabeledNumberInput 整数指定描画確認", () => {
		const setNum = vi.fn();
		render(
			<LabeledNumberInput
				label="LabeledNumberInput test*"
				labelXs={6}
				num={5}
				setNum={setNum}
				min={-10.0}
				max={10.0}
				step={0.001}
				decimalPlaces={3}
			/>,
		);
		expect(screen.queryByDisplayValue("5.000")).not.toBeNull();
	});

	test("LabeledNumberInput 小数点以下4桁描画確認", () => {
		const setNum = vi.fn();
		render(
			<LabeledNumberInput
				label="LabeledNumberInput test*"
				labelXs={6}
				num={5.6785}
				setNum={setNum}
				min={-10.0}
				max={10.0}
				step={0.001}
				decimalPlaces={3}
			/>,
		);
		expect(screen.queryByDisplayValue("5.679")).not.toBeNull();
	});

	test("LabeledNumberInput 最大値超過描画確認", () => {
		const setNum = vi.fn();
		render(
			<LabeledNumberInput
				label="LabeledNumberInput test*"
				labelXs={6}
				num={11}
				setNum={setNum}
				min={-10.0}
				max={10.0}
				step={0.001}
				decimalPlaces={3}
			/>,
		);
		expect(screen.queryByDisplayValue("10.000")).not.toBeNull();
	});

	test("LabeledNumberInput 最小値超過描画確認", () => {
		const setNum = vi.fn();
		render(
			<LabeledNumberInput
				label="LabeledNumberInput test*"
				labelXs={6}
				num={-11}
				setNum={setNum}
				min={-10.0}
				max={10.0}
				step={0.001}
				decimalPlaces={3}
			/>,
		);
		expect(screen.queryByDisplayValue("-10.000")).not.toBeNull();
	});
});
