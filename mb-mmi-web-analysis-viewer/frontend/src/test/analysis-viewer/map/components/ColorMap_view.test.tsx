import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import {
	ColorMap,
	getVerticalColorMapGradient,
} from "~/features/analysis-viewer/map/components/ColorMap";

describe("Analysis Viewer ColorMap", () => {
	afterEach(() => cleanup());

	test("最大値を上、最小値を下にした縦カラーバーと目盛りを表示する", () => {
		render(
			<ColorMap
				showHeatMap
				settings={{ maxCount: 100, presetId: "grayscale" }}
				maxChipCount={100}
				onOpenSettings={vi.fn()}
			/>,
		);

		expect(
			screen.getAllByTestId("color-map-tick").map((tick) => tick.textContent),
		).toEqual(["100", "75", "50", "25", "0"]);
		expect(getVerticalColorMapGradient("grayscale")).toBe(
			"linear-gradient(to top, #FFFFFF 0%, #000000 100%)",
		);
		const gradient = screen.getByTestId("color-map-gradient");
		const ticks = screen.getByLabelText("Color scale values");
		const title = screen.getByText("Color Map");
		const gradientTrack = gradient.parentElement;
		expect(gradientTrack).not.toBeNull();
		if (gradientTrack == null)
			throw new Error("Color scale gradient is missing");
		expect(getComputedStyle(gradientTrack).width).toBe("8px");
		expect(getComputedStyle(title).whiteSpace).toBe("nowrap");
		expect(gradientTrack.parentElement?.firstElementChild).toBe(gradientTrack);
		expect(
			gradientTrack.compareDocumentPosition(ticks) &
				Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
		const settingsButton = screen.getByRole("button", {
			name: "Color Map settings",
		});
		expect(getComputedStyle(settingsButton).flexDirection).toBe("row");
		expect(settingsButton.closest("span")?.style.width).toBe("100%");
		expect(
			gradient.compareDocumentPosition(settingsButton) &
				Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
	});

	test("SETTING操作を維持する", async () => {
		const onOpenSettings = vi.fn();
		render(
			<ColorMap
				showHeatMap
				settings={{ maxCount: 100, presetId: "blue" }}
				maxChipCount={100}
				onOpenSettings={onOpenSettings}
			/>,
		);

		await userEvent.click(
			screen.getByRole("button", { name: "Color Map settings" }),
		);

		expect(onOpenSettings).toHaveBeenCalledOnce();
	});
});
