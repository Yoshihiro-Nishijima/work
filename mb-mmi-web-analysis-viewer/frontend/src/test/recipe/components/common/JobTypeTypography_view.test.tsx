import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { JobTypeTypography } from "~/features/recipe/components/common";
import * as useRecipeCommonParam from "~/features/recipe/hooks/useRecipeCommonParam";

describe("JobTypeTypography確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("JobTypeSelectのRender確認", async () => {
		vi.spyOn(useRecipeCommonParam, "useJobType").mockReturnValue("Matching");

		render(<JobTypeTypography />);
		expect(screen.queryByText("JobType :Matching")).toBeDefined();

		// textDecoration が underline であることを確認
		const jobTypeElement = screen.queryByText("Matching");
		expect(jobTypeElement).not.toBeNull();
		const styles = getComputedStyle(jobTypeElement as HTMLElement);
		expect(styles.textDecoration).toContain("underline");
	});
});
