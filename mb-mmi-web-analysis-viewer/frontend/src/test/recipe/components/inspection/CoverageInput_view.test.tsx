import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as LabeledNumberInput from "~/features/recipe/components/LabeledNumberInput";
import { CoverageInput } from "~/features/recipe/components/inspection/CoverageInput";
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

describe("CoverageInput 確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("設定値確認", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			layerCoverage: 12,
			layerEnabled: true,
			layerFilter: ["1"],
		} as unknown as ReturnType<typeof useInspectionParam.useInspectionParam>);
		useSetInspectionParamSpy.mockReturnValue({
			setLayerCoverage: vi.fn(),
		} as unknown as ReturnType<
			typeof useInspectionParam.useSetInspectionParam
		>);

		// Act
		render(<CoverageInput />);

		// Assert
		const labeledNumber = labeledNumberInputSpy.mock.calls[0][0];
		expect(labeledNumber.label).toBe("Coverage [%]");
		expect(labeledNumber.num).toBe(12);
		expect(labeledNumber.min).toBe(0);
		expect(labeledNumber.max).toBe(100);
		expect(labeledNumber.step).toBe(1);
		expect(labeledNumber.labelXs).toBe(3);
		expect(labeledNumber.disabled).toBe(false);
	});

	test("enableLayer=false時にdisabled=trueになることを確認", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			layerCoverage: 12,
			layerEnabled: false,
			layerFilter: ["1"],
		} as unknown as ReturnType<typeof useInspectionParam.useInspectionParam>);
		useSetInspectionParamSpy.mockReturnValue({
			setLayerCoverage: vi.fn(),
		} as unknown as ReturnType<
			typeof useInspectionParam.useSetInspectionParam
		>);

		// Act
		render(<CoverageInput />);

		// Assert
		const labeledNumber = labeledNumberInputSpy.mock.calls[0][0];
		expect(labeledNumber.disabled).toBe(true);
	});

	test("setCoverageコールバックが呼ばれることを確認", () => {
		// Arrange
		const setLayerCoverage = vi.fn();
		useInspectionParamSpy.mockReturnValue({
			layerCoverage: 12,
			layerEnabled: true,
			layerFilter: ["1"],
		} as unknown as ReturnType<typeof useInspectionParam.useInspectionParam>);
		useSetInspectionParamSpy.mockReturnValue({
			setLayerCoverage,
		} as unknown as ReturnType<
			typeof useInspectionParam.useSetInspectionParam
		>);

		// Act
		render(<CoverageInput />);
		const labeledNumber = labeledNumberInputSpy.mock.calls[0][0];
		labeledNumber.setNum(50);

		// Assert
		expect(setLayerCoverage).toHaveBeenCalledWith(50);
	});

	test("layerFilterが空の場合にdisabled=trueになることを確認", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			layerCoverage: 12,
			layerEnabled: true,
			layerFilter: [],
		} as unknown as ReturnType<typeof useInspectionParam.useInspectionParam>);
		useSetInspectionParamSpy.mockReturnValue({
			setLayerCoverage: vi.fn(),
		} as unknown as ReturnType<
			typeof useInspectionParam.useSetInspectionParam
		>);

		// Act
		render(<CoverageInput />);

		// Assert
		const labeledNumber = labeledNumberInputSpy.mock.calls[0][0];
		expect(labeledNumber.disabled).toBe(true);
	});
});
