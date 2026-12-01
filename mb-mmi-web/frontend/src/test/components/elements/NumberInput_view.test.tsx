import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { NumberInput } from "~/components/elements";

describe("NumberInput Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	test("NumberInput 必須パラメータのみ設定描画確認", () => {
		const setNum = vi.fn();
		render(<NumberInput setNum={setNum} />);
		const target = screen.queryByDisplayValue("");
		expect(target).not.toBeNull();
		expect(target?.getAttribute("max")).toBe(String(Number.MAX_VALUE));
		expect(target?.getAttribute("min")).toBe(String(0));
		expect(target?.getAttribute("step")).toBe(String(1));
		const inputBase = target?.closest(".MuiInputBase-root");
		expect(inputBase).not.toBeNull();
		if (inputBase) {
			expect(getComputedStyle(inputBase).backgroundColor).toBe(
				"rgba(0, 0, 0, 0)",
			);
		}
		expect(target?.getAttribute("disabled")).toBeNull();
	});

	test("NumberInput 初期値を変更して全パラメータ設定描画確認", () => {
		const setNum = vi.fn();
		render(
			<NumberInput
				num={5}
				setNum={setNum}
				min={-10.0}
				max={10.0}
				step={0.001}
				sx={{ backgroundColor: "#eee" }}
				disabled
				decimalPlaces={3}
			/>,
		);
		const target = screen.queryByDisplayValue("5.000");
		expect(target).not.toBeNull();
		expect(target?.getAttribute("max")).toBe(String(10));
		expect(target?.getAttribute("min")).toBe(String(-10));
		expect(target?.getAttribute("step")).toBe(String(0.001));
		const inputBase = target?.closest(".MuiInputBase-root");
		expect(inputBase).not.toBeNull();
		if (inputBase) {
			expect(getComputedStyle(inputBase).backgroundColor).toBe(
				"rgb(238, 238, 238)",
			);
		}
		expect(target?.getAttribute("disabled")).not.toBeNull();
	});

	test("NumberInput num設定値範囲外(max)確認", () => {
		const setNum = vi.fn();
		render(
			<NumberInput
				num={11}
				setNum={setNum}
				min={-10.0}
				max={10.0}
				step={0.001}
				sx={{ backgroundColor: "#eee" }}
				disabled
				decimalPlaces={3}
			/>,
		);
		const target = screen.queryByDisplayValue("10.000");
		expect(target).not.toBeNull();
		expect(target?.getAttribute("max")).toBe(String(10));
		expect(target?.getAttribute("min")).toBe(String(-10));
		expect(target?.getAttribute("step")).toBe(String(0.001));
		expect(target?.getAttribute("disabled")).not.toBeNull();
	});

	test("NumberInput num設定値範囲外(min)確認", () => {
		const setNum = vi.fn();
		render(
			<NumberInput
				num={-11}
				setNum={setNum}
				min={-10.0}
				max={10.0}
				step={0.001}
				sx={{ backgroundColor: "#eee" }}
				disabled
				decimalPlaces={3}
			/>,
		);
		const target = screen.queryByDisplayValue("-10.000");
		expect(target).not.toBeNull();
		expect(target?.getAttribute("max")).toBe(String(10));
		expect(target?.getAttribute("min")).toBe(String(-10));
		expect(target?.getAttribute("step")).toBe(String(0.001));
		expect(target?.getAttribute("disabled")).not.toBeNull();
	});

	test("NumberInput 小数点以下丸め四捨五入確認", () => {
		const setNum = vi.fn();
		render(
			<NumberInput
				num={1.000100015}
				setNum={setNum}
				min={-10.0}
				max={10.0}
				step={0.001}
				sx={{ backgroundColor: "#eee" }}
				disabled
				decimalPlaces={8}
			/>,
		);
		// 小数点以下が丸められずに四捨五入が正しく行われることを確認
		const target = screen.queryByDisplayValue("1.00010002");
		expect(target).not.toBeNull();
		expect(target?.getAttribute("max")).toBe(String(10));
		expect(target?.getAttribute("min")).toBe(String(-10));
		expect(target?.getAttribute("step")).toBe(String(0.001));
		expect(target?.getAttribute("disabled")).not.toBeNull();
	});

	test("NumberInput 入力値を変更してフォーカスを外した場合の挙動確認", () => {
		const setNum = vi.fn();
		render(
			<NumberInput
				num={0}
				setNum={setNum}
				min={-10}
				max={10}
				decimalPlaces={2}
			/>,
		);

		const input = screen.getByRole("spinbutton");

		fireEvent.change(input, { target: { value: "5.00" } });
		expect(setNum).toHaveBeenCalledTimes(1);
		expect(setNum).toBeCalledWith(5);
		expect(screen.queryByDisplayValue("5.00")).not.toBeNull();
		// フォーカスを外す
		fireEvent.blur(input);
		expect(setNum).toHaveBeenCalledTimes(2);
		expect(setNum).toBeCalledWith(5);
	});

	test("NumberInput 入力値を変更せずフォーカスを外した場合の挙動確認", () => {
		const setNum = vi.fn();
		render(
			<NumberInput
				num={5}
				setNum={setNum}
				min={-10}
				max={10}
				decimalPlaces={2}
			/>,
		);

		const input = screen.getByRole("spinbutton");

		fireEvent.change(input, { target: { value: "5.00" } });
		expect(setNum).not.toBeCalled();
		expect(screen.queryByDisplayValue("5.00")).not.toBeNull();
		// フォーカスを外す
		fireEvent.blur(input);
		expect(setNum).toHaveBeenCalledTimes(1);
		expect(setNum).toBeCalledWith(5);
	});

	test("NumberInput 空文字を入力した場合の挙動確認", () => {
		const setNum = vi.fn();
		render(<NumberInput num={11} setNum={setNum} min={0} max={100} />);

		const input = screen.getByRole("spinbutton");

		fireEvent.change(input, { target: { value: "" } });
		expect(setNum).toBeCalledWith(0);
	});

	test("NumberInput 非数入力を入力した場合の挙動確認", () => {
		const setNum = vi.fn();
		render(<NumberInput num={11} setNum={setNum} min={0} max={100} />);

		const input = screen.getByRole("spinbutton") as HTMLInputElement;

		fireEvent.change(input, { target: { value: "abc" } });
		// 空文字化される
		expect(input.value).toBe("");
		expect(setNum).toBeCalledWith(0);
	});

	test("NumberInput onBlur 範囲・桁数整形の確認", () => {
		const setNum = vi.fn();
		render(
			<NumberInput
				num={0}
				setNum={setNum}
				min={-10}
				max={10}
				decimalPlaces={3}
			/>,
		);

		const input = screen.getByRole("spinbutton");

		// max超過 -> maxに整形
		fireEvent.change(input, { target: { value: "100" } });
		fireEvent.blur(input);
		expect(screen.queryByDisplayValue("10.000")).not.toBeNull();

		// min未満 -> minに整形
		fireEvent.change(input, { target: { value: "-100" } });
		fireEvent.blur(input);
		expect(screen.queryByDisplayValue("-10.000")).not.toBeNull();

		// 桁数丸め（四捨五入）
		fireEvent.change(input, { target: { value: "1.23456" } });
		fireEvent.blur(input);
		expect(screen.queryByDisplayValue("1.235")).not.toBeNull();
	});

	test("NumberInput 親からのnum更新でdisplayValueが変わる挙動の確認", () => {
		const setNum = vi.fn();
		const { rerender } = render(
			<NumberInput num={1} setNum={setNum} decimalPlaces={0} />,
		);

		const input = screen.getByRole("spinbutton");

		fireEvent.change(input, { target: { value: "2" } });
		expect(screen.queryByDisplayValue("2")).not.toBeNull();

		// 親からnum更新（1回目）はdisplayValueに反映されない（フラグで抑止）
		rerender(<NumberInput num={10} setNum={setNum} decimalPlaces={0} />);
		expect(screen.queryByDisplayValue("2")).not.toBeNull();

		// さらに親からnum更新（2回目）は反映される（フラグ解除後）
		rerender(<NumberInput num={7} setNum={setNum} decimalPlaces={0} />);
		expect(screen.queryByDisplayValue("7")).not.toBeNull();
	});

	test("NumberInput stepを設定した場合、スピナーでの増減幅が変化する", () => {
		const setNum = vi.fn();
		const { rerender } = render(
			<NumberInput num={1} setNum={setNum} step={0.001} decimalPlaces={3} />,
		);
		const input = screen.getByRole("spinbutton") as HTMLInputElement;

		input.stepUp();
		fireEvent.input(input);
		fireEvent.change(input);
		expect(setNum).toBeCalledWith(1.001);

		rerender(
			<NumberInput num={1} setNum={setNum} step={0.1} decimalPlaces={3} />,
		);

		input.stepUp();
		fireEvent.input(input);
		fireEvent.change(input);
		expect(setNum).toBeCalledWith(1.1);
	});

	test("NumberInput decimalPlacesを設定した場合、整形後の表示桁数が変化する", () => {
		const setNum = vi.fn();
		const { rerender } = render(
			<NumberInput num={1} setNum={setNum} decimalPlaces={3} />,
		);
		expect(screen.queryByDisplayValue("1.000")).not.toBeNull();

		rerender(<NumberInput num={2} setNum={setNum} decimalPlaces={1} />);
		expect(screen.queryByDisplayValue("2.0")).not.toBeNull();
	});

	test("NumberInput num 未指定時は空文字表示になる", () => {
		const setNum = vi.fn();
		render(<NumberInput setNum={setNum} />);

		const input = screen.getByRole("spinbutton") as HTMLInputElement;
		expect(input).not.toBeNull();
		expect(input.value).toBe("");
	});
});
