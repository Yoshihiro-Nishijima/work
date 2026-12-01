import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as LabeledNumberInput from "~/features/recipe/components/LabeledNumberInput";
import { DefectFeatureExtractionSetting } from "~/features/recipe/components/inspection";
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

describe("DefectFeatureExtractionSetting Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("FeatureAnglesが4つ表示されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			featureAngles: [10, 20],
		} as unknown as ReturnType<typeof useInspectionParam.useInspectionParam>);
		useSetInspectionParamSpy.mockReturnValue({
			setFeatureAngles: vi.fn(),
		} as unknown as ReturnType<
			typeof useInspectionParam.useSetInspectionParam
		>);
		labeledNumberInputSpy.mockReturnValue(<div>FeatureAngles</div>);

		// Act
		render(<DefectFeatureExtractionSetting />);

		// Assert
		expect(labeledNumberInputSpy).toHaveBeenCalledTimes(4);
		const firstCall = labeledNumberInputSpy.mock.calls[0][0];
		const secondCall = labeledNumberInputSpy.mock.calls[1][0];
		const thirdCall = labeledNumberInputSpy.mock.calls[2][0];
		const fourthCall = labeledNumberInputSpy.mock.calls[3][0];
		const calls = [firstCall, secondCall, thirdCall, fourthCall];

		expect(firstCall.label).toBe("Feature Angles1 [deg]");
		expect(firstCall.num).toBe(10);
		expect(secondCall.label).toBe("Feature Angles2 [deg]");
		expect(secondCall.num).toBe(20);
		expect(thirdCall.label).toBe("Feature Angles3 [deg]");
		expect(thirdCall.num).toBe(0);
		expect(fourthCall.label).toBe("Feature Angles4 [deg]");
		expect(fourthCall.num).toBe(0);
		for (const call of calls) {
			expect(call.min).toBe(0);
			expect(call.max).toBe(179.9);
			expect(call.step).toBe(0.1);
			expect(call.decimalPlaces).toBe(1);
		}
	});

	test("featureAnglesが4件未満のとき初期値0が設定されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			featureAngles: [],
		} as unknown as ReturnType<typeof useInspectionParam.useInspectionParam>);
		useSetInspectionParamSpy.mockReturnValue({
			setFeatureAngles: vi.fn(),
		} as unknown as ReturnType<
			typeof useInspectionParam.useSetInspectionParam
		>);
		labeledNumberInputSpy.mockReturnValue(<div>FeatureAngles</div>);

		// Act
		render(<DefectFeatureExtractionSetting />);

		// Assert
		expect(labeledNumberInputSpy).toHaveBeenCalledTimes(4);
		for (const call of labeledNumberInputSpy.mock.calls) {
			expect(call[0].num).toBe(0);
		}
	});

	test("featureAnglesが4件より多いとき先頭4件が使用されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			featureAngles: [11, 22, 33, 44, 55, 66],
		} as unknown as ReturnType<typeof useInspectionParam.useInspectionParam>);
		useSetInspectionParamSpy.mockReturnValue({
			setFeatureAngles: vi.fn(),
		} as unknown as ReturnType<
			typeof useInspectionParam.useSetInspectionParam
		>);
		labeledNumberInputSpy.mockReturnValue(<div>FeatureAngles</div>);

		// Act
		render(<DefectFeatureExtractionSetting />);

		// Assert
		expect(labeledNumberInputSpy).toHaveBeenCalledTimes(4);
		const firstCall = labeledNumberInputSpy.mock.calls[0][0];
		const secondCall = labeledNumberInputSpy.mock.calls[1][0];
		const thirdCall = labeledNumberInputSpy.mock.calls[2][0];
		const fourthCall = labeledNumberInputSpy.mock.calls[3][0];
		expect(firstCall.num).toBe(11);
		expect(secondCall.num).toBe(22);
		expect(thirdCall.num).toBe(33);
		expect(fourthCall.num).toBe(44);
	});

	test("入力変更でsetFeatureAnglesが呼ばれること", () => {
		// Arrange
		const setFeatureAngles = vi.fn();
		useInspectionParamSpy.mockReturnValue({
			featureAngles: [10, 20, 30, 40],
		} as unknown as ReturnType<typeof useInspectionParam.useInspectionParam>);
		useSetInspectionParamSpy.mockReturnValue({
			setFeatureAngles,
		} as unknown as ReturnType<
			typeof useInspectionParam.useSetInspectionParam
		>);
		labeledNumberInputSpy.mockReturnValue(<div>FeatureAngles</div>);

		// Act
		render(<DefectFeatureExtractionSetting />);
		const thirdCall = labeledNumberInputSpy.mock.calls[2][0];
		thirdCall.setNum(99.9);

		// Assert
		expect(setFeatureAngles).toHaveBeenCalledWith([10, 20, 99.9, 40]);
	});
});
