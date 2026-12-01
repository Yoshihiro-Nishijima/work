import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as LabeledSelect from "~/features/recipe/components";
import { MatchingDownscaleFactorSelect } from "~/features/recipe/components/inspection";
import * as useInspectionParam from "~/features/recipe/hooks/useInspectionParam";
import * as useJobType from "~/features/recipe/hooks/useRecipeCommonParam";

const useInspectionParamSpy = vi.spyOn(
	useInspectionParam,
	"useInspectionParam",
);
const useSetInspectionParamSpy = vi.spyOn(
	useInspectionParam,
	"useSetInspectionParam",
);
const useJobTypeSpy = vi.spyOn(useJobType, "useJobType");
const labeledSelectSpy = vi.spyOn(LabeledSelect, "LabeledSelect");

labeledSelectSpy.mockReturnValue(<div>LabeledSelect</div>);

describe("MatchingDownscaleFactorSelect 表示確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test.each(["Matching", "Trainable D2DB", "Trainable D2D", "C2C", "Camera"])(
		"jobTypeが'%s'の場合は表示されないこと",
		(jobType) => {
			// Arrange
			useInspectionParamSpy.mockReturnValue({
				matchingDownscaleFactor: 3,
			} as unknown as ReturnType<typeof useInspectionParam.useInspectionParam>);
			useSetInspectionParamSpy.mockReturnValue({
				setMatchingDownscaleFactor: vi.fn(),
			} as unknown as ReturnType<
				typeof useInspectionParam.useSetInspectionParam
			>);
			useJobTypeSpy.mockReturnValue(
				jobType as unknown as ReturnType<typeof useJobType.useJobType>,
			);

			// Act
			const { container } = render(<MatchingDownscaleFactorSelect />);

			// Assert
			expect(container.firstChild).toBeNull();
			expect(labeledSelectSpy).not.toHaveBeenCalled();
		},
	);

	test("D2Dで正しいpropsが渡されること", () => {
		// Arrange
		const setMatchingDownscaleFactor = vi.fn();
		useInspectionParamSpy.mockReturnValue({
			matchingDownscaleFactor: 4,
		} as unknown as ReturnType<typeof useInspectionParam.useInspectionParam>);
		useSetInspectionParamSpy.mockReturnValue({
			setMatchingDownscaleFactor,
		} as unknown as ReturnType<
			typeof useInspectionParam.useSetInspectionParam
		>);
		useJobTypeSpy.mockReturnValue("D2D");

		// Act
		render(<MatchingDownscaleFactorSelect />);

		// Assert
		const labeledSelect = labeledSelectSpy.mock.calls[0][0];
		expect(labeledSelect.label).toBe("Matching Downscale Factor");
		expect(labeledSelect.labelXs).toBe(5);
		expect(labeledSelect.item).toBe("4");
		expect(labeledSelect.selectOptions).toEqual(["2", "3", "4", "5", "6"]);
		expect(labeledSelect.selectSx).toEqual({
			"& .MuiSelect-select": { textAlign: "right" },
		});
		expect(labeledSelect.menuItemSx).toEqual({
			justifyContent: "flex-end",
		});
		expect(labeledSelect.fullWidth).toBe(true);

		labeledSelect.setItem("5");
		expect(setMatchingDownscaleFactor).toHaveBeenCalledWith(5);
	});
});
