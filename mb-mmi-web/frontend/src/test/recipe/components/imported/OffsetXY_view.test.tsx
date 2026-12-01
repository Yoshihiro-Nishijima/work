import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as XYSetting from "~/components/elements/XYSetting";
import { OffsetXY } from "~/features/recipe/components/imported";
import * as useImportedParam from "~/features/recipe/hooks/useImportedParam";

const setOffsetX = vi.fn();
const setOffsetY = vi.fn();
const defaultImportedParam = {
	designData: "designTest1",
	cellName: "cellNameTest1",
	offsetX: 10000,
	offsetY: 20000,
	designLayers: [],
	designLayerIDs: [],
	designLayerTypes: [],
	setDesignData: vi.fn(),
	setCellName: vi.fn(),
	setOffsetX,
	setOffsetY,
	setDesignLayers: vi.fn(),
};

const xySettingSpy = vi.spyOn(XYSetting, "XYSetting");
xySettingSpy.mockReturnValue(<div>XYSetting</div>);
const useImportedParamSpy = vi.spyOn(useImportedParam, "useImportedParam");

describe("OffsetXY Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		useImportedParamSpy.mockReset();
	});

	test("OffsetXY offsetX,offsetY isReadonly:false offsetX/Y:指定 描画確認", async () => {
		useImportedParamSpy.mockReturnValue(defaultImportedParam);

		render(<OffsetXY />);

		const expectXYSettingProp = {
			legend: "Offset for Design Coordinate",
			x: defaultImportedParam.offsetX,
			y: defaultImportedParam.offsetY,
			labelX: "X [um]",
			labelY: "Y [um]",
			setX: expect.anything(),
			setY: expect.anything(),
			min: -300000,
			max: 300000,
			step: 0.001,
			decimalPlaces: 3,
			disabledX: false,
			disabledY: false,
		};
		expect(xySettingSpy).toBeCalledWith(expectXYSettingProp, {});
	});

	test("OffsetXY offsetX,offsetY isReadonly:false offsetX/Y:undefined 描画確認", async () => {
		useImportedParamSpy.mockReturnValue({
			...defaultImportedParam,
			offsetX: undefined,
			offsetY: undefined,
		});

		render(<OffsetXY />);

		const expectXYSettingProp = {
			legend: "Offset for Design Coordinate",
			x: 0,
			y: 0,
			labelX: "X [um]",
			labelY: "Y [um]",
			setX: expect.anything(),
			setY: expect.anything(),
			min: -300000,
			max: 300000,
			step: 0.001,
			decimalPlaces: 3,
			disabledX: false,
			disabledY: false,
		};
		expect(xySettingSpy).toBeCalledWith(expectXYSettingProp, {});
	});

	test("OffsetXY offsetX,offsetY isReadonly:true  offsetX/Y:指定 描画確認", async () => {
		useImportedParamSpy.mockReturnValue(defaultImportedParam);

		render(<OffsetXY isReadonly />);

		const expectXYSettingProp = {
			legend: "Offset for Design Coordinate",
			x: defaultImportedParam.offsetX,
			y: defaultImportedParam.offsetY,
			labelX: "X [um]",
			labelY: "Y [um]",
			setX: expect.anything(),
			setY: expect.anything(),
			min: -300000,
			max: 300000,
			step: 0.001,
			decimalPlaces: 3,
			disabledX: true,
			disabledY: true,
		};
		expect(xySettingSpy).toBeCalledWith(expectXYSettingProp, {});
	});

	test("OffsetXY XYSettingのsetX/Y確認", async () => {
		useImportedParamSpy.mockReturnValue(defaultImportedParam);

		render(<OffsetXY />);

		const expectXYSettingProp = {
			legend: "Offset for Design Coordinate",
			x: defaultImportedParam.offsetX,
			y: defaultImportedParam.offsetY,
			labelX: "X [um]",
			labelY: "Y [um]",
			setX: expect.anything(),
			setY: expect.anything(),
			min: -300000,
			max: 300000,
			step: 0.001,
			decimalPlaces: 3,
			disabledX: false,
			disabledY: false,
		};
		expect(xySettingSpy).toBeCalledWith(expectXYSettingProp, {});

		xySettingSpy.mock.calls[0][0].setX(1);
		xySettingSpy.mock.calls[0][0].setY(2);

		expect(setOffsetX).toBeCalledWith(1);
		expect(setOffsetY).toBeCalledWith(2);
	});
});
