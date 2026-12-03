import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { SegmentationSetting } from "~/features/recipe/components/inspection/SegmentationSetting";
import * as useJobType from "~/features/recipe/hooks/useRecipeCommonParam";
import * as useSegmentation from "~/features/recipe/hooks/useSegmentation";

const testSegmentationParam = {
	exec: true,
	numberOfSegments: 1,
	sensitivity: [1.0],
};
const useJobTypeSpy = vi.spyOn(useJobType, "useJobType");
const useSegmentationSpy = vi.spyOn(useSegmentation, "useSegmentation");

describe("SegmentationSetting", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test.each([
		{ jobType: "D2D", exec: false },
		{ jobType: "D2D", exec: true },
		{ jobType: "C2C", exec: false },
		{ jobType: "C2C", exec: true },
		{ jobType: "Matching", exec: false },
		{ jobType: "Matching", exec: true },
		{ jobType: "Camera", exec: false },
		{ jobType: "Camera", exec: true },
		{
			jobType: "Trainable D2DB",
			exec: false,
		},
		{
			jobType: "Trainable D2DB",
			exec: true,
		},
		{
			jobType: "Trainable D2D",
			exec: false,
		},
	] as const)(
		"jobTypeが$jobTypeでexecが$execの場合はundefinedを返すこと",
		({ jobType, exec }) => {
			// Arrange
			useJobTypeSpy.mockReturnValue(jobType);
			useSegmentationSpy.mockReturnValue({
				...testSegmentationParam,
				exec,
			});

			// Act
			const { container } = render(<SegmentationSetting />);

			// Assert
			expect(container.firstChild).toBeNull();
		},
	);

	test("jobTypeがTrainable D2Dでexecがtrueの場合は、View Segmentationボタンと、Segmentヘッダー、Sensitivityヘッダーが表示されること", () => {
		// Arrange
		useJobTypeSpy.mockReturnValue("Trainable D2D");
		useSegmentationSpy.mockReturnValue(testSegmentationParam);

		// Act
		render(<SegmentationSetting />);

		// Assert
		expect(
			screen.queryByRole("button", { name: "View Segmentation" }),
		).not.toBeNull();
		expect(screen.queryByText("Segment")).not.toBeNull();
		expect(screen.queryByText("Sensitivity [%]")).not.toBeNull();
	});
});
