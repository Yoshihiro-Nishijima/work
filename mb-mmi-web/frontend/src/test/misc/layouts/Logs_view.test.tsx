import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { Logs } from "~/features/misc/layouts/Logs";

describe("Logs Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("初期表示", () => {
		const { queryByText } = render(<Logs />);

		expect(queryByText("Logs管理画面")).not.toBeNull();
	});
});
