import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as reTestRunModule from "~/features/recipe/components/re-testrun/ReTestRunButton";

// -------------------------------------------------------------
// コンポーネントのモック
// -------------------------------------------------------------
const reTestRunButtonSpy = vi.spyOn(reTestRunModule, "ReTestRunButton");
reTestRunButtonSpy.mockReturnValue(<div>ReTestRunButton</div>);

import { ReTestRun } from "~/features/recipe/layouts/ReTestRun";

describe("ReTestRun", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("ReTestRunButtonが表示されること", () => {
		// Arrange: セットアップ

		// Act: コンポーネントを描画
		render(<ReTestRun />);

		// Assert: ReTestRunButtonが1回レンダリングされることを検証
		expect(reTestRunButtonSpy).toHaveBeenCalledTimes(1);
	});
});
