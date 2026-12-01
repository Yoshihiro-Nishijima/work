import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as reExecuteModule from "~/features/recipe/components/re-execute/ReExecuteButton";

// -------------------------------------------------------------
// コンポーネントのモック
// -------------------------------------------------------------
const reExecuteButtonSpy = vi.spyOn(reExecuteModule, "ReExecuteButton");
reExecuteButtonSpy.mockReturnValue(<div>ReExecuteButton</div>);

import { ReExecute } from "~/features/recipe/layouts/ReExecute";

describe("ReExecute", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("ReExecuteButtonが表示されること", () => {
		// Arrange: セットアップ

		// Act: コンポーネントを描画
		render(<ReExecute />);

		// Assert: ReExecuteButtonが1回レンダリングされることを検証
		expect(reExecuteButtonSpy).toHaveBeenCalledTimes(1);
	});
});
