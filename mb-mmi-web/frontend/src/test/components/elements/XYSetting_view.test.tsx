import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { XYSetting } from "~/components/elements";
import * as NumberInput from "~/components/elements";

const numberInputSpy = vi.spyOn(NumberInput, "NumberInput");

describe("XYSetting Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	test("XYSetting 任意パラメータ省略時にデフォルト値で表示されること", () => {
		const setX = vi.fn();
		const setY = vi.fn();
		render(
			<XYSetting
				legend="XYSetting test"
				x={30}
				y={50}
				setX={setX}
				setY={setY}
			/>,
		);

		expect(screen.queryByText("XYSetting test")).not.toBeNull();
		expect(screen.queryByText("X")).not.toBeNull();
		expect(screen.queryByText("Y")).not.toBeNull();

		const numberX = numberInputSpy.mock.calls[0][0];
		expect(numberX.num).toEqual(30);
		expect(numberX.setNum).toBe(setX);
		expect(numberX.step).toEqual(0.001);
		expect(numberX.min).toEqual(0);
		expect(numberX.max).toEqual(999999);
		expect(numberX.disabled).toBeFalsy();
		expect(numberX.decimalPlaces).toEqual(0);
		expect(numberX.sx).toBeUndefined();

		const numberY = numberInputSpy.mock.calls[1][0];
		expect(numberY.num).toStrictEqual(50);
		expect(numberY.setNum).toBe(setY);
		expect(numberY.step).toEqual(0.001);
		expect(numberY.min).toEqual(0);
		expect(numberY.max).toEqual(999999);
		expect(numberY.disabled).toBeFalsy();
		expect(numberY.decimalPlaces).toEqual(0);
		expect(numberY.sx).toBeUndefined();
	});

	test("XYSetting 任意パラメータをすべて設定して表示されること", () => {
		const setX = vi.fn();
		const setY = vi.fn();
		render(
			<XYSetting
				legend="XYSetting test"
				x={30}
				y={50}
				setX={setX}
				setY={setY}
				disabledX={true}
				disabledY={true}
				labelX="AAA"
				labelY="BBB"
				min={-60}
				max={60}
				step={0.01}
				sx={{ backgroundColor: "#eee" }}
				decimalPlaces={3}
			/>,
		);

		expect(screen.queryByText("XYSetting test")).not.toBeNull();
		expect(screen.queryByText("AAA")).not.toBeNull();
		expect(screen.queryByText("BBB")).not.toBeNull();

		const numberX = numberInputSpy.mock.calls[0][0];
		expect(numberX.num).toEqual(30.0);
		expect(numberX.setNum).toBe(setX);
		expect(numberX.step).toEqual(0.01);
		expect(numberX.min).toEqual(-60);
		expect(numberX.max).toEqual(60);
		expect(numberX.disabled).toBeTruthy();
		expect(numberX.decimalPlaces).toEqual(3);
		expect(numberX.sx).toStrictEqual({ backgroundColor: "#eee" });

		const numberY = numberInputSpy.mock.calls[1][0];
		expect(numberY.num).toEqual(50.0);
		expect(numberY.setNum).toBe(setY);
		expect(numberY.step).toEqual(0.01);
		expect(numberY.min).toEqual(-60);
		expect(numberY.max).toEqual(60);
		expect(numberY.disabled).toBeTruthy();
		expect(numberY.decimalPlaces).toEqual(3);
		expect(numberY.sx).toStrictEqual({ backgroundColor: "#eee" });
	});
});
