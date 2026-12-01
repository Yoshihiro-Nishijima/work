import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import { AlgorithmVersionRadio } from "~/features/recipe/components/inspection";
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

describe("AlgorithmVersionRadio 表示確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test.each(["Matching", "Trainable D2DB", "Trainable D2D", "C2C", "Camera"])(
		"jobTypeが'%s'の場合は表示されないこと",
		(jobType) => {
			// Arrange
			useInspectionParamSpy.mockReturnValue({
				algolithmVersion: 1,
			} as unknown as ReturnType<typeof useInspectionParam.useInspectionParam>);
			useSetInspectionParamSpy.mockReturnValue({
				setAlgolithmVersion: vi.fn(),
			} as unknown as ReturnType<
				typeof useInspectionParam.useSetInspectionParam
			>);
			useJobTypeSpy.mockReturnValue(
				jobType as unknown as ReturnType<typeof useJobType.useJobType>,
			);

			// Act
			const { container } = render(<AlgorithmVersionRadio />);

			// Assert
			expect(container.firstChild).toBeNull();
		},
	);

	test("jobTypeがD2Dの場合にラベルと選択肢が表示されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			algolithmVersion: 1,
		} as unknown as ReturnType<typeof useInspectionParam.useInspectionParam>);
		useSetInspectionParamSpy.mockReturnValue({
			setAlgolithmVersion: vi.fn(),
		} as unknown as ReturnType<
			typeof useInspectionParam.useSetInspectionParam
		>);
		useJobTypeSpy.mockReturnValue("D2D");

		// Act
		render(<AlgorithmVersionRadio />);

		// Assert
		expect(screen.queryByText("Algorithm Version")).not.toBeNull();
		const radio1 = screen.getByRole("radio", { name: "0" });
		const radio2 = screen.getByRole("radio", { name: "1" });
		expect(radio1).not.toBeNull();
		expect(radio2).not.toBeNull();
		expect((radio1 as HTMLInputElement).checked).toBe(false);
		expect((radio2 as HTMLInputElement).checked).toBe(true);
	});

	test("radio変更でsetAlgolithmVersionが呼ばれること", async () => {
		// Arrange
		const setAlgolithmVersion = vi.fn();
		useInspectionParamSpy.mockReturnValue({
			algolithmVersion: 1,
		} as unknown as ReturnType<typeof useInspectionParam.useInspectionParam>);
		useSetInspectionParamSpy.mockReturnValue({
			setAlgolithmVersion,
		} as unknown as ReturnType<
			typeof useInspectionParam.useSetInspectionParam
		>);
		useJobTypeSpy.mockReturnValue("D2D");

		// Act
		render(<AlgorithmVersionRadio />);
		const user = userEvent.setup();
		const radioBtn1 = screen.getByRole("radio", { name: "0" });
		await user.click(radioBtn1);

		// Assert
		expect(setAlgolithmVersion).toHaveBeenCalledWith(0);
	});
});
