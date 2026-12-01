import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as XYSetting from "~/components/elements";
import { CorrectionMagXY } from "~/features/recipe/components/correction";
import * as useCorrectionParam from "~/features/recipe/hooks/useCorrectionParam";
import * as useNoDesign from "~/features/recipe/hooks/useRecipeCommonParam";

const useCorrectionParamSpy = vi.spyOn(
	useCorrectionParam,
	"useCorrectionParam",
);
const useSetCorrectionParamSpy = vi.spyOn(
	useCorrectionParam,
	"useSetCorrectionParam",
);
const useNoDesignSpy = vi.spyOn(useNoDesign, "useNoDesign");
const xySettingSpy = vi.spyOn(XYSetting, "XYSetting");

describe("CorrectionMagXY確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("CorrectionMagXY XY設定値範囲内確認(noDesign=false)", async () => {
		const correctionMagX: number = 1.2;
		const correctionMagY: number = 0.7;
		const correctionRotation: number = 0;

		useCorrectionParamSpy.mockReturnValue({
			correctionMagX,
			correctionMagY,
			correctionRotation,
		});

		const setCorrectionParam = vi.fn();
		const setCorrectionMagX = vi.fn();
		const setCorrectionMagY = vi.fn();
		const setCorrectionRotation = vi.fn();

		useSetCorrectionParamSpy.mockReturnValue({
			setCorrectionParam,
			setCorrectionMagX,
			setCorrectionMagY,
			setCorrectionRotation,
		});

		useNoDesignSpy.mockReturnValue(false);

		render(<CorrectionMagXY />);
		expect(screen.queryByText("X")).not.toBeNull();
		expect(screen.queryByDisplayValue("1.2000000000")).not.toBeNull();
		expect(
			screen.queryByDisplayValue("1.2000000000")?.getAttribute("max"),
		).toBe("1.5");
		expect(
			screen.queryByDisplayValue("1.2000000000")?.getAttribute("min"),
		).toBe("0.5");
		expect(
			screen.queryByDisplayValue("1.2000000000")?.getAttribute("step"),
		).toBe("1e-10");
		expect(screen.queryByText("Y")).not.toBeNull();
		expect(screen.queryByDisplayValue("0.7000000000")).not.toBeNull();
		expect(
			screen.queryByDisplayValue("0.7000000000")?.getAttribute("max"),
		).toBe("1.5");
		expect(
			screen.queryByDisplayValue("0.7000000000")?.getAttribute("min"),
		).toBe("0.5");
		expect(
			screen.queryByDisplayValue("0.7000000000")?.getAttribute("step"),
		).toBe("1e-10");

		const xySetting = xySettingSpy.mock.calls[0][0];
		expect(xySetting.legend).toEqual("Correction Magnification");
		expect(xySetting.x).toEqual(correctionMagX);
		expect(xySetting.y).toEqual(correctionMagY);
		expect(xySetting.setX).toEqual(setCorrectionMagX);
		expect(xySetting.setY).toEqual(setCorrectionMagY);
		expect(xySetting.disabledX).toEqual(false);
		expect(xySetting.disabledY).toEqual(false);
		expect(xySetting.labelX).toEqual("X");
		expect(xySetting.labelY).toEqual("Y");
		expect(xySetting.min).toEqual(0.5);
		expect(xySetting.max).toEqual(1.5);
		expect(xySetting.step).toEqual(0.0000000001);
		expect(xySetting.decimalPlaces).toEqual(10);
		expect(xySetting.sx).toStrictEqual({ width: "150px" });
	});

	test("CorrectionMagXY XY設定値範囲内確認(noDesign=true)", async () => {
		const correctionMagX: number = 1.2;
		const correctionMagY: number = 0.7;
		const correctionRotation: number = 0;

		useCorrectionParamSpy.mockReturnValue({
			correctionMagX,
			correctionMagY,
			correctionRotation,
		});

		const setCorrectionParam = vi.fn();
		const setCorrectionMagX = vi.fn();
		const setCorrectionMagY = vi.fn();
		const setCorrectionRotation = vi.fn();

		useSetCorrectionParamSpy.mockReturnValue({
			setCorrectionParam,
			setCorrectionMagX,
			setCorrectionMagY,
			setCorrectionRotation,
		});

		useNoDesignSpy.mockReturnValue(true);

		render(<CorrectionMagXY />);
		expect(screen.queryByText("X")).not.toBeNull();
		expect(screen.queryByDisplayValue("1.2000000000")).not.toBeNull();
		expect(
			screen.queryByDisplayValue("1.2000000000")?.getAttribute("max"),
		).toBe("1.5");
		expect(
			screen.queryByDisplayValue("1.2000000000")?.getAttribute("min"),
		).toBe("0.5");
		expect(
			screen.queryByDisplayValue("1.2000000000")?.getAttribute("step"),
		).toBe("1e-10");
		expect(screen.queryByText("Y")).not.toBeNull();
		expect(screen.queryByDisplayValue("0.7000000000")).not.toBeNull();
		expect(
			screen.queryByDisplayValue("0.7000000000")?.getAttribute("max"),
		).toBe("1.5");
		expect(
			screen.queryByDisplayValue("0.7000000000")?.getAttribute("min"),
		).toBe("0.5");
		expect(
			screen.queryByDisplayValue("0.7000000000")?.getAttribute("step"),
		).toBe("1e-10");

		const xySetting = xySettingSpy.mock.calls[0][0];
		expect(xySetting.legend).toEqual("Correction Magnification");
		expect(xySetting.x).toEqual(correctionMagX);
		expect(xySetting.y).toEqual(correctionMagY);
		expect(xySetting.setX).toEqual(setCorrectionMagX);
		expect(xySetting.setY).toEqual(setCorrectionMagY);
		expect(xySetting.disabledX).toEqual(true);
		expect(xySetting.disabledY).toEqual(true);
		expect(xySetting.labelX).toEqual("X");
		expect(xySetting.labelY).toEqual("Y");
		expect(xySetting.min).toEqual(0.5);
		expect(xySetting.max).toEqual(1.5);
		expect(xySetting.step).toEqual(0.0000000001);
		expect(xySetting.decimalPlaces).toEqual(10);
		expect(xySetting.sx).toStrictEqual({ width: "150px" });
	});

	test("CorrectionMagXY XY設定値範囲外確認", async () => {
		const correctionMagX: number = 3;
		const correctionMagY: number = 0;
		const correctionRotation: number = 0;

		useCorrectionParamSpy.mockReturnValue({
			correctionMagX,
			correctionMagY,
			correctionRotation,
		});

		const setCorrectionParam = vi.fn();
		const setCorrectionMagX = vi.fn();
		const setCorrectionMagY = vi.fn();
		const setCorrectionRotation = vi.fn();

		useSetCorrectionParamSpy.mockReturnValue({
			setCorrectionParam,
			setCorrectionMagX,
			setCorrectionMagY,
			setCorrectionRotation,
		});

		render(<CorrectionMagXY />);
		expect(screen.queryByText("X")).not.toBeNull();
		expect(screen.queryByDisplayValue("1.5000000000")).not.toBeNull();
		expect(
			screen.queryByDisplayValue("1.5000000000")?.getAttribute("max"),
		).toBe("1.5");
		expect(
			screen.queryByDisplayValue("1.5000000000")?.getAttribute("min"),
		).toBe("0.5");
		expect(
			screen.queryByDisplayValue("1.5000000000")?.getAttribute("step"),
		).toBe("1e-10");
		expect(screen.queryByText("Y")).not.toBeNull();
		expect(screen.queryByDisplayValue("0.5000000000")).not.toBeNull();
		expect(
			screen.queryByDisplayValue("0.5000000000")?.getAttribute("max"),
		).toBe("1.5");
		expect(
			screen.queryByDisplayValue("0.5000000000")?.getAttribute("min"),
		).toBe("0.5");
		expect(
			screen.queryByDisplayValue("0.5000000000")?.getAttribute("step"),
		).toBe("1e-10");
	});
});
