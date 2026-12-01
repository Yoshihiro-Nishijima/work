import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as CoverageInput from "~/features/recipe/components/inspection/CoverageInput";
import * as LayerSelect from "~/features/recipe/components/inspection/LayerSelect";
import { LayerSetting } from "~/features/recipe/components/inspection/LayerSetting";
import * as OverlapInput from "~/features/recipe/components/inspection/OverlapInput";
import * as useInspectionParam from "~/features/recipe/hooks/useInspectionParam";
import * as useRecipeCommonParam from "~/features/recipe/hooks/useRecipeCommonParam";
import * as CheckboxFieldSet from "~/features/training-param-setting/components/CheckboxFieldSet";

const useInspectionParamSpy = vi.spyOn(
	useInspectionParam,
	"useInspectionParam",
);
const useSetInspectionParamSpy = vi.spyOn(
	useInspectionParam,
	"useSetInspectionParam",
);
const useNoDesignSpy = vi.spyOn(useRecipeCommonParam, "useNoDesign");
const useDesignTypeSpy = vi.spyOn(useRecipeCommonParam, "useDesignType");
const checkboxFieldSetSpy = vi.spyOn(CheckboxFieldSet, "CheckboxFieldSet");
const layerSelectSpy = vi.spyOn(LayerSelect, "LayerSelect");
const coverageInputSpy = vi.spyOn(CoverageInput, "CoverageInput");
const overlapInputSpy = vi.spyOn(OverlapInput, "OverlapInput");

checkboxFieldSetSpy.mockImplementation((props) => (
	<div>
		<div>CheckboxFieldSet</div>
		{props.children}
	</div>
));
layerSelectSpy.mockReturnValue(<div>LayerSelect</div>);
coverageInputSpy.mockReturnValue(<div>CoverageInput</div>);
overlapInputSpy.mockReturnValue(<div>OverlapInput</div>);

describe("LayerSetting 確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("noDesign=trueの場合は表示されないこと", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			layerEnabled: false,
		} as unknown as ReturnType<typeof useInspectionParam.useInspectionParam>);
		useSetInspectionParamSpy.mockReturnValue({
			setLayerEnabled: vi.fn(),
		} as unknown as ReturnType<
			typeof useInspectionParam.useSetInspectionParam
		>);
		useNoDesignSpy.mockReturnValue(true);
		useDesignTypeSpy.mockReturnValue("Imported");

		// Act
		const { container } = render(<LayerSetting />);

		// Assert
		expect(container.firstChild).toBeNull();
	});

	test("noDesign=falseの場合にCheckboxFieldSetと子要素が表示されること", () => {
		// Arrange
		const setLayerEnabled = vi.fn();
		useInspectionParamSpy.mockReturnValue({
			layerEnabled: true,
		} as unknown as ReturnType<typeof useInspectionParam.useInspectionParam>);
		useSetInspectionParamSpy.mockReturnValue({
			setLayerEnabled,
		} as unknown as ReturnType<
			typeof useInspectionParam.useSetInspectionParam
		>);
		useNoDesignSpy.mockReturnValue(false);
		useDesignTypeSpy.mockReturnValue("Imported");

		// Act
		render(<LayerSetting />);

		// Assert
		expect(screen.queryByText("CheckboxFieldSet")).not.toBeNull();
		expect(screen.queryByText("LayerSelect")).not.toBeNull();
		expect(screen.queryByText("CoverageInput")).not.toBeNull();
		expect(screen.queryByText("OverlapInput")).not.toBeNull();

		const checkboxProps = checkboxFieldSetSpy.mock.calls[0][0];
		expect(checkboxProps.label).toBe("Layer");
		expect(checkboxProps.checked).toBe(true);
		expect(checkboxProps.setChecked).toBe(setLayerEnabled);

		checkboxProps.setChecked(false);
		expect(setLayerEnabled).toHaveBeenCalledWith(false);
	});

	test("designTypeがImported以外の場合は表示されないこと", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			layerEnabled: true,
		} as unknown as ReturnType<typeof useInspectionParam.useInspectionParam>);
		useSetInspectionParamSpy.mockReturnValue({
			setLayerEnabled: vi.fn(),
		} as unknown as ReturnType<
			typeof useInspectionParam.useSetInspectionParam
		>);
		useNoDesignSpy.mockReturnValue(false);
		useDesignTypeSpy.mockReturnValue("Custom");

		// Act
		const { container } = render(<LayerSetting />);

		// Assert
		expect(container.firstChild).toBeNull();
	});
});
