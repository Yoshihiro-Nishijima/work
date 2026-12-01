import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as XYSetting from "~/components/elements/XYSetting";
import { PitchXY } from "~/features/recipe/components/custom";
import * as useCustomParam from "~/features/recipe/hooks/useCustomParam";

const useCustomParamSpy = vi.spyOn(useCustomParam, "useCustomParam");
const setPitchX = vi.fn();
const setPitchY = vi.fn();
const defaultCustomParam = {
	category: undefined,
	tone: undefined,
	sizeX: 0,
	sizeY: 0,
	pitchX: 100,
	pitchY: 100,
	shiftX: 0,
	shiftY: 0,
	enableLayoutX: true,
	enableLayoutY: true,
	setCategory: vi.fn(),
	setTone: vi.fn(),
	setSizeX: vi.fn(),
	setSizeY: vi.fn(),
	setPitchX,
	setPitchY,
	setShiftX: vi.fn(),
	setShiftY: vi.fn(),
	customDesign: expect.anything(),
};

const xySettingSpy = vi.spyOn(XYSetting, "XYSetting");
xySettingSpy.mockReturnValue(<div>XYSetting</div>);

describe("PitchXY確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		useCustomParamSpy.mockReset();
	});

	test("PitchXY確認 isReadOnly未指定,pitchX/Y:指定,enableLayoutX/Y:true", async () => {
		useCustomParamSpy.mockReturnValue(defaultCustomParam);

		render(<PitchXY />);

		const expectXYSettingProp = {
			legend: "Pitch",
			x: defaultCustomParam.pitchX,
			y: defaultCustomParam.pitchY,
			setX: expect.anything(),
			setY: expect.anything(),
			labelX: "X [nm]",
			labelY: "Y [nm]",
			min: 0.01,
			max: 1000,
			step: 0.001,
			disabledX: false,
			disabledY: false,
			decimalPlaces: 3,
		};
		expect(xySettingSpy).toBeCalledWith(expectXYSettingProp, {});
	});

	test("PitchXY確認 isReadOnly:true,pitchX/Y:未指定,enableLayoutX/Y:true", async () => {
		useCustomParamSpy.mockReturnValue({
			...defaultCustomParam,
			pitchX: undefined,
			pitchY: undefined,
		});

		render(<PitchXY isReadonly />);

		const expectXYSettingProp = {
			legend: "Pitch",
			x: 0,
			y: 0,
			setX: expect.anything(),
			setY: expect.anything(),
			labelX: "X [nm]",
			labelY: "Y [nm]",
			min: 0.01,
			max: 1000,
			step: 0.001,
			disabledX: true,
			disabledY: true,
			decimalPlaces: 3,
		};
		expect(xySettingSpy).toBeCalledWith(expectXYSettingProp, {});
	});

	test("PitchXY確認 isReadOnly:true,pitchX/Y:指定,enableLayoutX/Y:false", async () => {
		useCustomParamSpy.mockReturnValue({
			...defaultCustomParam,
			enableLayoutX: false,
			enableLayoutY: false,
		});

		render(<PitchXY isReadonly />);

		const expectXYSettingProp = {
			legend: "Pitch",
			x: defaultCustomParam.pitchX,
			y: defaultCustomParam.pitchY,
			setX: expect.anything(),
			setY: expect.anything(),
			labelX: "X [nm]",
			labelY: "Y [nm]",
			min: 0.01,
			max: 1000,
			step: 0.001,
			disabledX: true,
			disabledY: true,
			decimalPlaces: 3,
		};
		expect(xySettingSpy).toBeCalledWith(expectXYSettingProp, {});
	});

	test("PitchXY確認 XYSettingのsetX/Y確認", async () => {
		useCustomParamSpy.mockReturnValue(defaultCustomParam);

		render(<PitchXY />);

		const expectXYSettingProp = {
			legend: "Pitch",
			x: defaultCustomParam.pitchX,
			y: defaultCustomParam.pitchY,
			setX: expect.anything(),
			setY: expect.anything(),
			labelX: "X [nm]",
			labelY: "Y [nm]",
			min: 0.01,
			max: 1000,
			step: 0.001,
			disabledX: false,
			disabledY: false,
			decimalPlaces: 3,
		};
		expect(xySettingSpy).toBeCalledWith(expectXYSettingProp, {});

		xySettingSpy.mock.calls[0][0].setX(1);
		xySettingSpy.mock.calls[0][0].setY(2);

		expect(setPitchX).toBeCalledWith(1);
		expect(setPitchY).toBeCalledWith(2);
	});
});
