import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as LabeledNumberInput from "~/features/recipe/components/LabeledNumberInput";
import { OverlapInput } from "~/features/recipe/components/inspection/OverlapInput";
import * as useInspectionParam from "~/features/recipe/hooks/useInspectionParam";

const useInspectionParamSpy = vi.spyOn(
	useInspectionParam,
	"useInspectionParam",
);
const useSetInspectionParamSpy = vi.spyOn(
	useInspectionParam,
	"useSetInspectionParam",
);
const labeledNumberInputSpy = vi.spyOn(
	LabeledNumberInput,
	"LabeledNumberInput",
);

describe("OverlapInput 確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("設定値確認", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			layerOverlap: 8,
			layerEnabled: true,
			layerFilter: ["1"],
		} as unknown as ReturnType<typeof useInspectionParam.useInspectionParam>);
		useSetInspectionParamSpy.mockReturnValue({
			setLayerOverlap: vi.fn(),
		} as unknown as ReturnType<
			typeof useInspectionParam.useSetInspectionParam
		>);

		// Act
		render(<OverlapInput />);

		// Assert
		const labeledNumber = labeledNumberInputSpy.mock.calls[0][0];
		expect(labeledNumber.label).toBe("Overlap [pix]");
		expect(labeledNumber.num).toBe(8);
		expect(labeledNumber.min).toBe(1);
		expect(labeledNumber.max).toBe(1000);
		expect(labeledNumber.step).toBe(1);
		expect(labeledNumber.labelXs).toBe(3);
		expect(labeledNumber.disabled).toBe(false);
	});

	test("enableLayer=false時にdisabled=trueになることを確認", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			layerOverlap: 8,
			layerEnabled: false,
			layerFilter: ["1"],
		} as unknown as ReturnType<typeof useInspectionParam.useInspectionParam>);
		useSetInspectionParamSpy.mockReturnValue({
			setLayerOverlap: vi.fn(),
		} as unknown as ReturnType<
			typeof useInspectionParam.useSetInspectionParam
		>);

		// Act
		render(<OverlapInput />);

		// Assert
		const labeledNumber = labeledNumberInputSpy.mock.calls[0][0];
		expect(labeledNumber.disabled).toBe(true);
	});

	test("setOverlapコールバックが呼ばれることを確認", () => {
		// Arrange
		const setLayerOverlap = vi.fn();
		useInspectionParamSpy.mockReturnValue({
			layerOverlap: 8,
			layerEnabled: true,
			layerFilter: ["1"],
		} as unknown as ReturnType<typeof useInspectionParam.useInspectionParam>);
		useSetInspectionParamSpy.mockReturnValue({
			setLayerOverlap,
		} as unknown as ReturnType<
			typeof useInspectionParam.useSetInspectionParam
		>);

		// Act
		render(<OverlapInput />);
		const labeledNumber = labeledNumberInputSpy.mock.calls[0][0];
		labeledNumber.setNum(20);

		// Assert
		expect(setLayerOverlap).toHaveBeenCalledWith(20);
	});

	test("layerFilterが空の場合にdisabled=trueになることを確認", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			layerOverlap: 8,
			layerEnabled: true,
			layerFilter: [],
		} as unknown as ReturnType<typeof useInspectionParam.useInspectionParam>);
		useSetInspectionParamSpy.mockReturnValue({
			setLayerOverlap: vi.fn(),
		} as unknown as ReturnType<
			typeof useInspectionParam.useSetInspectionParam
		>);

		// Act
		render(<OverlapInput />);

		// Assert
		const labeledNumber = labeledNumberInputSpy.mock.calls[0][0];
		expect(labeledNumber.disabled).toBe(true);
	});
});
