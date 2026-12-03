import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as XYSetting from "~/components/elements/XYSetting";
import { SizeXY } from "~/features/recipe/components/custom";
import * as useCustomParam from "~/features/recipe/hooks/useCustomParam";

const useCustomParamSpy = vi.spyOn(useCustomParam, "useCustomParam");
const setSizeX = vi.fn();
const setSizeY = vi.fn();
const defaultCustomParam = {
	category: undefined,
	tone: undefined,
	sizeX: 100,
	sizeY: 100,
	pitchX: 0,
	pitchY: 0,
	shiftX: 0,
	shiftY: 0,
	enableLayoutX: true,
	enableLayoutY: true,
	setCategory: vi.fn(),
	setTone: vi.fn(),
	setSizeX,
	setSizeY,
	setPitchX: vi.fn(),
	setPitchY: vi.fn(),
	setShiftX: vi.fn(),
	setShiftY: vi.fn(),
	customDesign: expect.anything(),
};

const xySettingSpy = vi.spyOn(XYSetting, "XYSetting");
xySettingSpy.mockReturnValue(<div>XYSetting</div>);

describe("SizeXY確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		useCustomParamSpy.mockReset();
	});

	test("SizeXY確認 isReadOnly未指定,sizeX/Y:指定,enableLayoutX/Y:true", async () => {
		useCustomParamSpy.mockReturnValue(defaultCustomParam);

		render(<SizeXY />);

		const expectXYSettingProp = {
			legend: "Size",
			x: defaultCustomParam.sizeX,
			y: defaultCustomParam.sizeY,
			setX: expect.anything(),
			setY: expect.anything(),
			labelX: "X [nm]",
			labelY: "Y [nm]",
			min: 0.01,
			max: 1000.0,
			step: 0.001,
			disabledX: false,
			disabledY: false,
			decimalPlaces: 3,
		};
		expect(xySettingSpy).toBeCalledWith(expectXYSettingProp, {});
	});

	test("SizeXY確認 isReadOnly:true,sizeX/Y:未指定,enableLayoutX/Y:true", async () => {
		useCustomParamSpy.mockReturnValue({
			...defaultCustomParam,
			sizeX: undefined,
			sizeY: undefined,
		});

		render(<SizeXY isReadonly />);

		const expectXYSettingProp = {
			legend: "Size",
			x: 0,
			y: 0,
			setX: expect.anything(),
			setY: expect.anything(),
			labelX: "X [nm]",
			labelY: "Y [nm]",
			min: 0.01,
			max: 1000.0,
			step: 0.001,
			disabledX: true,
			disabledY: true,
			decimalPlaces: 3,
		};
		expect(xySettingSpy).toBeCalledWith(expectXYSettingProp, {});
	});

	test("SizeXY確認 isReadOnly:true,sizeX/Y:指定,enableLayoutX/Y:false", async () => {
		useCustomParamSpy.mockReturnValue({
			...defaultCustomParam,
			enableLayoutX: false,
			enableLayoutY: false,
		});

		render(<SizeXY />);

		const expectXYSettingProp = {
			legend: "Size",
			x: defaultCustomParam.sizeX,
			y: defaultCustomParam.sizeY,
			setX: expect.anything(),
			setY: expect.anything(),
			labelX: "X [nm]",
			labelY: "Y [nm]",
			min: 0.01,
			max: 1000.0,
			step: 0.001,
			disabledX: true,
			disabledY: true,
			decimalPlaces: 3,
		};
		expect(xySettingSpy).toBeCalledWith(expectXYSettingProp, {});
	});

	test("SizeXY確認 XYSettingのsetX/Y確認", async () => {
		useCustomParamSpy.mockReturnValue(defaultCustomParam);

		render(<SizeXY />);

		const expectXYSettingProp = {
			legend: "Size",
			x: defaultCustomParam.sizeX,
			y: defaultCustomParam.sizeY,
			setX: expect.anything(),
			setY: expect.anything(),
			labelX: "X [nm]",
			labelY: "Y [nm]",
			min: 0.01,
			max: 1000.0,
			step: 0.001,
			disabledX: false,
			disabledY: false,
			decimalPlaces: 3,
		};
		expect(xySettingSpy).toBeCalledWith(expectXYSettingProp, {});

		xySettingSpy.mock.calls[0][0].setX(1);
		xySettingSpy.mock.calls[0][0].setY(2);

		expect(setSizeX).toBeCalledWith(1);
		expect(setSizeY).toBeCalledWith(2);
	});
});
