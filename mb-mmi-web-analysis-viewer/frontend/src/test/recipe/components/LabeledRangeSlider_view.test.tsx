import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as NumberInput from "~/components/elements";
import * as LabeledFormGrid from "~/components/elements/LabeledFormGrid";
import { LabeledRangeSlider } from "~/features/recipe/components";

const numberInputSpy = vi.spyOn(NumberInput, "NumberInput");
const labeledFormGridSpy = vi.spyOn(LabeledFormGrid, "LabeledFormGrid");
describe("LabeledRangeSlider Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("LabeledRangeSlider 必須パラメータのみ設定描画確認", () => {
		const setNum = vi.fn();

		render(
			<LabeledRangeSlider
				label="LabeledRangeSlider test"
				num={{ min: 0, max: 100 }}
				setNum={setNum}
			/>,
		);

		const labeledFormGrid = labeledFormGridSpy.mock.calls[0][0];
		const numberInputMin = numberInputSpy.mock.calls[0][0];
		const numberInputMax = numberInputSpy.mock.calls[1][0];

		expect(labeledFormGrid.label).toEqual("LabeledRangeSlider test");
		expect(labeledFormGrid.labelXs).toEqual(2);
		expect(labeledFormGrid.disabled).toEqual(false);
		expect(numberInputMin.num).toEqual(0);
		expect(numberInputMin.max).toEqual(100);
		expect(numberInputMin.min).toEqual(0);
		expect(numberInputMin.step).toEqual(1);
		expect(numberInputMin.disabled).toEqual(false);
		expect(numberInputMin.decimalPlaces).toEqual(0);
		expect(numberInputMax.num).toEqual(100);
		expect(numberInputMax.max).toEqual(100);
		expect(numberInputMax.min).toEqual(0);
		expect(numberInputMax.step).toEqual(1);
		expect(numberInputMax.disabled).toEqual(false);
		expect(numberInputMax.decimalPlaces).toEqual(0);
	});
	test("LabeledRangeSlider 初期値を変更して全パラメータ設定描画確認", () => {
		const setNum = vi.fn();
		render(
			<LabeledRangeSlider
				label="LabeledRangeSlider test"
				num={{ min: -5, max: 15 }}
				setNum={setNum}
				min={-10}
				max={20}
				step={0.1}
				disabled
				decimalPlaces={1}
			/>,
		);

		const labeledFormGrid = labeledFormGridSpy.mock.calls[0][0];
		const numberInputMin = numberInputSpy.mock.calls[0][0];
		const numberInputMax = numberInputSpy.mock.calls[1][0];

		expect(labeledFormGrid.label).toEqual("LabeledRangeSlider test");
		expect(labeledFormGrid.labelXs).toEqual(2);
		expect(labeledFormGrid.disabled).toEqual(true);
		expect(numberInputMin.num).toEqual(-5);
		expect(numberInputMin.max).toEqual(15);
		expect(numberInputMin.min).toEqual(-10);
		expect(numberInputMin.step).toEqual(0.1);
		expect(numberInputMin.disabled).toEqual(true);
		expect(numberInputMin.decimalPlaces).toEqual(1);
		expect(numberInputMax.num).toEqual(15);
		expect(numberInputMax.max).toEqual(20);
		expect(numberInputMax.min).toEqual(-5);
		expect(numberInputMax.step).toEqual(0.1);
		expect(numberInputMax.disabled).toEqual(true);
		expect(numberInputMax.decimalPlaces).toEqual(1);
	});

	test("LabeledRangeSlider handleSliderChange 呼出確認", () => {
		const setNum = vi.fn();

		const { container } = render(
			<LabeledRangeSlider
				label="LabeledRangeSlider test"
				num={{ min: 0, max: 100 }}
				setNum={setNum}
			/>,
		);
		expect(screen.queryByText("LabeledRangeSlider test")).not.toBeNull();

		const elements = container.querySelectorAll('input[type="range"]');
		elements.length >= 2 &&
			elements[0] != null &&
			fireEvent.change(elements[0], {
				target: { value: 50 },
			});
		let target = screen.queryAllByDisplayValue("50")[1];
		expect(target).not.toBeNull();
		expect(setNum).toBeCalledWith({ min: 50, max: 100 });

		elements.length >= 2 &&
			elements[1] != null &&
			fireEvent.change(elements[1], {
				target: { value: 80 },
			});
		target = screen.queryAllByDisplayValue("80")[1];
		expect(target).not.toBeNull();
		expect(setNum).toBeCalledWith({ min: 0, max: 80 });
	});

	test("LabeledRangeSlider if分岐: activeThumb=0 で Math.min が適用される境界条件", () => {
		const setNum = vi.fn();

		const { container } = render(
			<LabeledRangeSlider
				label="LabeledRangeSlider test"
				num={{ min: 10, max: 50 }}
				setNum={setNum}
			/>,
		);

		const elements = container.querySelectorAll('input[type="range"]');
		// activeThumb=0 (min側) で、maxを超える値を設定しようとする
		elements.length >= 2 &&
			elements[0] != null &&
			fireEvent.change(elements[0], {
				target: { value: 60 },
			});

		// Math.min により、num.max (50) までに制限される
		expect(setNum).toBeCalledWith({ min: 50, max: 50 });
	});

	test("LabeledRangeSlider if分岐: activeThumb=1 で Math.max が適用される境界条件", () => {
		const setNum = vi.fn();

		const { container } = render(
			<LabeledRangeSlider
				label="LabeledRangeSlider test"
				num={{ min: 30, max: 80 }}
				setNum={setNum}
			/>,
		);

		const elements = container.querySelectorAll('input[type="range"]');
		// activeThumb=1 (max側) で、minを下回る値を設定しようとする
		elements.length >= 2 &&
			elements[1] != null &&
			fireEvent.change(elements[1], {
				target: { value: 20 },
			});

		// Math.max により、num.min (30) 以上に制限される
		expect(setNum).toBeCalledWith({ min: 30, max: 30 });
	});

	test("LabeledRangeSlider if分岐: 通常の範囲内での activeThumb=0 の動作", () => {
		const setNum = vi.fn();

		const { container } = render(
			<LabeledRangeSlider
				label="LabeledRangeSlider test"
				num={{ min: 20, max: 80 }}
				setNum={setNum}
			/>,
		);

		const elements = container.querySelectorAll('input[type="range"]');
		// activeThumb=0 で通常の値を設定
		elements.length >= 2 &&
			elements[0] != null &&
			fireEvent.change(elements[0], {
				target: { value: 40 },
			});

		expect(setNum).toBeCalledWith({ min: 40, max: 80 });
	});

	test("LabeledRangeSlider if分岐: 通常の範囲内での activeThumb=1 の動作", () => {
		const setNum = vi.fn();

		const { container } = render(
			<LabeledRangeSlider
				label="LabeledRangeSlider test"
				num={{ min: 20, max: 60 }}
				setNum={setNum}
			/>,
		);

		const elements = container.querySelectorAll('input[type="range"]');
		// activeThumb=1 で通常の値を設定
		elements.length >= 2 &&
			elements[1] != null &&
			fireEvent.change(elements[1], {
				target: { value: 70 },
			});

		expect(setNum).toBeCalledWith({ min: 20, max: 70 });
	});
});
