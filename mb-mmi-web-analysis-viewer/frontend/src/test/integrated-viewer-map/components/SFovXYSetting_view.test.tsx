import { cleanup, render } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterEach, describe, expect, test, vi } from "vitest";
import { SFovXYSetting } from "~/features/integrated-viewer-map/components/SFovXYSetting";
import * as useSFov from "~/features/integrated-viewer-map/hooks/useSFov";
import * as useIdw from "~/features/map/hooks/useIdw";
import type { Idw } from "~/features/map/types";
import * as LabeledNumberInput from "~/features/recipe/components/LabeledNumberInput";

const useSFovSpy = vi.spyOn(useSFov, "useSFov");
const useSFovSpyDefault = {
	chipX: 1,
	chipY: 2,
	sFovX: 1000,
	sFovY: 2000,
	coordX: 3140214,
	coordY: 7698036,
	setChipX: vi.fn(),
	setChipY: vi.fn(),
	setSFovX: vi.fn(),
	setSFovY: vi.fn(),
	setMfovnoAndSfovno: vi.fn(),
	notFoundSFov: false,
	setIsSpecifiedCoordInSelectedSFov: vi.fn(),
	isSpecifiedCoordInSFov: false,
	getSpecifiedCoordForCanvas: vi.fn(),
};
useSFovSpy.mockReturnValue(useSFovSpyDefault);

const useIdwSpy = vi.spyOn(useIdw, "useIdw");
const testDataIdw: Idw = {
	waferSize: 300000000,
	chipArray: {
		x: 15,
		y: 15,
	},
	chipPitch: {
		x: 20000000,
		y: 20000000,
	},
	mapOffset: {
		x: 0,
		y: 0,
	},
	mapOrigin: {
		x: 7,
		y: 7,
	},
	chipExist: [
		"000111111111000",
		"001111111111100",
		"011111111111110",
		"011111111111110",
		"111111111111111",
		"111111111111111",
		"111111111111111",
		"111111111111111",
		"111111111111111",
		"011111111111110",
		"011111111111110",
		"001111111111100",
		"000111111111000",
		"000001111100000",
	],
	inspectionArea: [
		{
			no: 1,
			chips: [new Point(0, 0)],
			coordinate: [3110214, 7646036, 3600000, 7900000],
			pixSize: 2,
			mFOVSize: {
				x: 132080,
				y: 114209,
			},
			sFOVSize: {
				x: 1000,
				y: 1000,
			},
		},
	],
};

const useIdwSpyDefault = {
	idw: testDataIdw,
	toIdwChipIndex: vi.fn(),
	toDrawChipIndex: vi.fn(),
	calcDrawChipIndex: vi.fn(),
	toDrawChipPoint: vi.fn(),
	getMFovPixSize: vi.fn(),
	getSFovPixSize: vi.fn(),
	getSFovSize: vi.fn(),
};
useIdwSpy.mockReturnValue(useIdwSpyDefault);

const labeledNumberInputSpy = vi.spyOn(
	LabeledNumberInput,
	"LabeledNumberInput",
);

describe("SFovXYSetting Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		useSFovSpy.mockReset();
		useIdwSpy.mockReset();
	});

	test("idwが存在する場合、ラベル付き数値入力が正しく表示される", () => {
		const { container } = render(<SFovXYSetting />);

		expect(useSFovSpy).toBeCalled();
		expect(useIdwSpy).toBeCalled();

		const fieldset = container.querySelector("fieldset");
		expect(fieldset).not.toBeNull();
		const legend = fieldset?.querySelector("legend");
		expect(legend?.textContent).toBe("Coordinate");

		const labeledNumberX = labeledNumberInputSpy.mock.calls[0][0];
		expect(labeledNumberX.num).toEqual(useSFovSpyDefault.sFovX);
		expect(labeledNumberX.max).toEqual(testDataIdw.chipPitch.x);
		expect(labeledNumberX.min).toEqual(0);
		expect(labeledNumberX.label).toEqual("X [nm]:");
		expect(labeledNumberX.step).toEqual(1);
		expect(labeledNumberX.labelXs).toEqual(5);

		const labeledNumberY = labeledNumberInputSpy.mock.calls[1][0];
		expect(labeledNumberY.num).toEqual(useSFovSpyDefault.sFovY);
		expect(labeledNumberY.max).toEqual(testDataIdw.chipPitch.y);
		expect(labeledNumberY.min).toEqual(0);
		expect(labeledNumberY.label).toEqual("Y [nm]:");
		expect(labeledNumberY.step).toEqual(1);
		expect(labeledNumberY.labelXs).toEqual(5);
	});

	test("idwがundefinedの場合、空表示確認", () => {
		useSFovSpy.mockReturnValue(useSFovSpyDefault);
		useIdwSpy.mockReturnValue({ ...useIdwSpyDefault, idw: undefined });
		const { container } = render(<SFovXYSetting />);

		expect(useSFovSpy).toBeCalled();
		expect(useIdwSpy).toBeCalled();

		expect(container.firstChild).toBeNull();
		expect(labeledNumberInputSpy).not.toBeCalled();
	});
});
