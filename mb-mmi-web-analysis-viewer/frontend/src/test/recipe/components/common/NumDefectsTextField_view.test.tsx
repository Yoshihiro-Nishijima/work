import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as LabeledNumberInput from "~/features/recipe/components/LabeledNumberInput";
import { NumDefectsTextField } from "~/features/recipe/components/common";
import * as useRecipeCommonParam from "~/features/recipe/hooks/useRecipeCommonParam";

describe("NumDefectsTextField確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("NumDefectsTextField 描画確認", async () => {
		const numDefects = 100;
		const setNumDefects = vi.fn();
		const labeledNumberInputSpy = vi.spyOn(
			LabeledNumberInput,
			"LabeledNumberInput",
		);
		const useNumDefectsSpy = vi
			.spyOn(useRecipeCommonParam, "useNumDefects")
			.mockReturnValue([numDefects, setNumDefects]);

		render(<NumDefectsTextField />);

		// useNumDefects が呼ばれたことを確認
		expect(useNumDefectsSpy).toHaveBeenCalled();

		const labeledNumber = labeledNumberInputSpy.mock.calls[0][0];

		// getter (numDefects) が正しく渡されている
		expect(labeledNumber.num).toEqual(numDefects);

		// setter (setNumDefects) が正しく渡されている
		expect(labeledNumber.setNum).toEqual(setNumDefects);

		expect(labeledNumber.max).toEqual(100);
		expect(labeledNumber.min).toEqual(1);
		expect(labeledNumber.label).toEqual("Maximum Number of Defects");
		expect(labeledNumber.labelXs).toEqual(10);
	});
});
