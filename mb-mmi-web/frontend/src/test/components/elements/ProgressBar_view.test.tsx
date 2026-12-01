import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";

import { ProgressBar } from "~/components/elements";

describe("ProgressBar Render確認", () => {
	afterEach(() => {
		cleanup();
	});
	test("ProgressBar 必須パラメータのみ設定描画確認", () => {
		render(<ProgressBar />);

		const progressbarAry = screen.getByRole("progressbar");

		expect(progressbarAry.getAttribute("aria-valuemax")).toBe("100");
		expect(progressbarAry.getAttribute("aria-valuemin")).toBe("0");
		expect(progressbarAry.getAttribute("aria-valuenow")).toBe("0");

		const box = progressbarAry.parentElement;
		if (box) {
			expect(getComputedStyle(box).minWidth).toBe("100px");
		}
		expect(getComputedStyle(progressbarAry).height).toBe("20px");

		expect(screen.queryByText("0%")).not.toBeNull();
	});

	test("ProgressBar 初期値を変更して全パラメータ設定描画確認", () => {
		render(<ProgressBar value={40} minWidth={10} height={30} />);

		const progressbarAry = screen.getByRole("progressbar");

		expect(progressbarAry.getAttribute("aria-valuemax")).toBe("100");
		expect(progressbarAry.getAttribute("aria-valuemin")).toBe("0");
		expect(progressbarAry.getAttribute("aria-valuenow")).toBe("40");

		const box = progressbarAry.parentElement;
		if (box) {
			expect(getComputedStyle(box).minWidth).toBe("10px");
		}
		expect(getComputedStyle(progressbarAry).height).toBe("30px");

		expect(screen.queryByText("40%")).not.toBeNull();
	});
});
