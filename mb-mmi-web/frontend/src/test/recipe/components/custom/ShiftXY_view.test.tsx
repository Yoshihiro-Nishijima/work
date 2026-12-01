import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as XYSetting from "~/components/elements/XYSetting";
import { ShiftXY } from "~/features/recipe/components/custom";
import * as useCustomParam from "~/features/recipe/hooks/useCustomParam";

const useCustomParamSpy = vi.spyOn(useCustomParam, "useCustomParam");
const setShiftX = vi.fn();
const setShiftY = vi.fn();
const defaultCustomParam = {
	category: undefined,
	tone: undefined,
	sizeX: 0,
	sizeY: 0,
	pitchX: 0,
	pitchY: 0,
	shiftX: 100,
	shiftY: 100,
	enableLayoutX: true,
	enableLayoutY: true,
	setCategory: vi.fn(),
	setTone: vi.fn(),
	setSizeX: vi.fn(),
	setSizeY: vi.fn(),
	setPitchX: vi.fn(),
	setPitchY: vi.fn(),
	setShiftX,
	setShiftY,
	customDesign: expect.anything(),
};

const xySettingSpy = vi.spyOn(XYSetting, "XYSetting");
xySettingSpy.mockReturnValue(<div>XYSetting</div>);

describe("ShiftXY確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		useCustomParamSpy.mockReset();
	});

	test("ShiftXY確認 isReadOnly未指定,shiftX/Y:指定,enableLayoutX/Y:true", async () => {
		useCustomParamSpy.mockReturnValue(defaultCustomParam);

		render(<ShiftXY />);

		const expectXYSettingProp = {
			legend: "Shift",
			x: defaultCustomParam.shiftX,
			y: defaultCustomParam.shiftY,
			setX: expect.anything(),
			setY: expect.anything(),
			labelX: "X [nm]",
			labelY: "Y [nm]",
			min: 0.0,
			max: 1000.0,
			step: 0.001,
			disabledX: false,
			disabledY: false,
			decimalPlaces: 3,
		};
		expect(xySettingSpy).toBeCalledWith(expectXYSettingProp, {});
	});

	test("ShiftXY確認 isReadOnly:true,shiftX/Y:未指定,enableLayoutX/Y:true", async () => {
		useCustomParamSpy.mockReturnValue({
			...defaultCustomParam,
			shiftX: undefined,
			shiftY: undefined,
		});

		render(<ShiftXY isReadonly />);

		const expectXYSettingProp = {
			legend: "Shift",
			x: 0,
			y: 0,
			setX: expect.anything(),
			setY: expect.anything(),
			labelX: "X [nm]",
			labelY: "Y [nm]",
			min: 0.0,
			max: 1000.0,
			step: 0.001,
			disabledX: true,
			disabledY: true,
			decimalPlaces: 3,
		};
		expect(xySettingSpy).toBeCalledWith(expectXYSettingProp, {});
	});

	test("ShiftXY確認 isReadOnly:true,shiftX/Y:指定,enableLayoutX/Y:false", async () => {
		useCustomParamSpy.mockReturnValue({
			...defaultCustomParam,
			enableLayoutX: false,
			enableLayoutY: false,
		});

		render(<ShiftXY isReadonly />);

		const expectXYSettingProp = {
			legend: "Shift",
			x: defaultCustomParam.shiftX,
			y: defaultCustomParam.shiftY,
			setX: expect.anything(),
			setY: expect.anything(),
			labelX: "X [nm]",
			labelY: "Y [nm]",
			min: 0.0,
			max: 1000.0,
			step: 0.001,
			disabledX: true,
			disabledY: true,
			decimalPlaces: 3,
		};
		expect(xySettingSpy).toBeCalledWith(expectXYSettingProp, {});
	});

	test("ShiftXY確認  XYSettingのsetX/Y確認", async () => {
		useCustomParamSpy.mockReturnValue(defaultCustomParam);

		render(<ShiftXY />);

		const expectXYSettingProp = {
			legend: "Shift",
			x: defaultCustomParam.shiftX,
			y: defaultCustomParam.shiftY,
			setX: expect.anything(),
			setY: expect.anything(),
			labelX: "X [nm]",
			labelY: "Y [nm]",
			min: 0.0,
			max: 1000.0,
			step: 0.001,
			disabledX: false,
			disabledY: false,
			decimalPlaces: 3,
		};
		expect(xySettingSpy).toBeCalledWith(expectXYSettingProp, {});

		xySettingSpy.mock.calls[0][0].setX(1);
		xySettingSpy.mock.calls[0][0].setY(2);

		expect(setShiftX).toBeCalledWith(1);
		expect(setShiftY).toBeCalledWith(2);
	});
});
