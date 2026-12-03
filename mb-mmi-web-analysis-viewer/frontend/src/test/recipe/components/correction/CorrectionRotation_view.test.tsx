import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as LabeledNumberInput from "~/features/recipe/components/LabeledNumberInput";
import { CorrectionRotation } from "~/features/recipe/components/correction";
import * as useCorrectionParam from "~/features/recipe/hooks/useCorrectionParam";

const labeledNumberInputSpy = vi.spyOn(
	LabeledNumberInput,
	"LabeledNumberInput",
);
const useCorrectionParamSpy = vi.spyOn(
	useCorrectionParam,
	"useCorrectionParam",
);
const useSetCorrectionParamSpy = vi.spyOn(
	useCorrectionParam,
	"useSetCorrectionParam",
);

describe("CorrectionRotation確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("CorrectionRotation 設定値範囲内確認", async () => {
		const correctionMagX: number = 0;
		const correctionMagY: number = 0;
		const correctionRotation: number = 5;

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

		render(<CorrectionRotation />);
		expect(screen.queryByText("Correction Rotation")).toBeNull();
		expect(screen.queryByDisplayValue("5.00000000")).not.toBeNull();
		expect(screen.queryByDisplayValue("5.00000000")?.getAttribute("max")).toBe(
			"190",
		);
		expect(screen.queryByDisplayValue("5.00000000")?.getAttribute("min")).toBe(
			"-190",
		);
		expect(screen.queryByDisplayValue("5.00000000")?.getAttribute("step")).toBe(
			"0.001",
		);

		expect(useCorrectionParamSpy).toBeCalledTimes(1);

		const labeledNumber = labeledNumberInputSpy.mock.calls[0][0];
		expect(labeledNumber.label).toEqual("CorrectionRotation");
		expect(labeledNumber.labelXs).toEqual(6);
		expect(labeledNumber.num).toEqual(correctionRotation);
		expect(labeledNumber.setNum).toEqual(setCorrectionRotation);
		expect(labeledNumber.min).toEqual(-190.0);
		expect(labeledNumber.max).toEqual(190.0);
		expect(labeledNumber.step).toEqual(0.001);
		expect(labeledNumber.decimalPlaces).toEqual(8);
	});

	test("CorrectionRotation 設定値範囲外(max)確認", async () => {
		const correctionMagX: number = 0;
		const correctionMagY: number = 0;
		const correctionRotation: number = 191;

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

		render(<CorrectionRotation />);
		expect(screen.queryByText("Correction Rotation")).toBeNull();
		expect(screen.queryByDisplayValue("190.00000000")).not.toBeNull();
		expect(
			screen.queryByDisplayValue("190.00000000")?.getAttribute("max"),
		).toBe("190");
		expect(
			screen.queryByDisplayValue("190.00000000")?.getAttribute("min"),
		).toBe("-190");
		expect(
			screen.queryByDisplayValue("190.00000000")?.getAttribute("step"),
		).toBe("0.001");

		expect(useCorrectionParamSpy).toBeCalledTimes(1);
	});

	test("CorrectionRotation 設定値範囲外(min)確認", async () => {
		const correctionMagX: number = 0;
		const correctionMagY: number = 0;
		const correctionRotation: number = -191;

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

		render(<CorrectionRotation />);
		expect(screen.queryByText("Correction Rotation")).toBeNull();
		expect(screen.queryByDisplayValue("-190.00000000")).not.toBeNull();
		expect(
			screen.queryByDisplayValue("-190.00000000")?.getAttribute("max"),
		).toBe("190");
		expect(
			screen.queryByDisplayValue("-190.00000000")?.getAttribute("min"),
		).toBe("-190");
		expect(
			screen.queryByDisplayValue("-190.00000000")?.getAttribute("step"),
		).toBe("0.001");

		expect(useCorrectionParamSpy).toBeCalledTimes(1);
	});
});
