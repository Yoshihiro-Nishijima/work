import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as NumberInput from "~/components/elements";
import * as LabeledFormGrid from "~/components/elements/LabeledFormGrid";
import { LabeledSlider } from "~/features/recipe/components";

const numberInputSpy = vi.spyOn(NumberInput, "NumberInput");
const labeledFormGridSpy = vi.spyOn(LabeledFormGrid, "LabeledFormGrid");
describe("LabeledSlider Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("LabeledSlider 必須パラメータのみ設定描画確認", () => {
		const setNum = vi.fn();

		render(
			<LabeledSlider label="LabeledSlider test" num={5} setNum={setNum} />,
		);

		const labeledFormGrid = labeledFormGridSpy.mock.calls[0][0];
		const numberInput = numberInputSpy.mock.calls[0][0];

		expect(labeledFormGrid.label).toEqual("LabeledSlider test");
		expect(labeledFormGrid.labelXs).toEqual(2);
		expect(labeledFormGrid.disabled).toEqual(false);
		expect(numberInput.num).toEqual(5);
		expect(numberInput.max).toEqual(100);
		expect(numberInput.min).toEqual(0);
		expect(numberInput.step).toEqual(1);
		expect(numberInput.disabled).toEqual(false);
		expect(numberInput.decimalPlaces).toEqual(0);
	});
	test("LabeledSlider 初期値を変更して全パラメータ設定描画確認", () => {
		const setNum = vi.fn();
		render(
			<LabeledSlider
				label="LabeledSlider test"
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

		expect(labeledFormGrid.label).toEqual("LabeledSlider test");
		expect(labeledFormGrid.labelXs).toEqual(2);
		expect(labeledFormGrid.disabled).toEqual(true);
		expect(numberInput.num).toEqual(5);
		expect(numberInput.max).toEqual(10.0);
		expect(numberInput.min).toEqual(-10.0);
		expect(numberInput.step).toEqual(0.001);
		expect(numberInput.disabled).toEqual(true);
		expect(numberInput.decimalPlaces).toEqual(3);
	});

	test("LabeledSlider handleSliderChange 呼出確認", () => {
		const setNum = vi.fn();

		const { container } = render(
			<LabeledSlider label="LabeledSlider test" num={5} setNum={setNum} />,
		);
		expect(screen.queryByText("LabeledSlider test")).not.toBeNull();

		const element = container.querySelector('input[type="range"]');
		element != null &&
			fireEvent.change(element, {
				target: { value: 99 },
			});
		// 必須パラメータのみの場合、対象外の要素も取得できてしまうため
		// テスト確認対象の要素を取り出す
		const target = screen.queryAllByDisplayValue("99")[1];
		expect(target).not.toBeNull();
		expect(setNum).toBeCalledWith(99);
	});
});
