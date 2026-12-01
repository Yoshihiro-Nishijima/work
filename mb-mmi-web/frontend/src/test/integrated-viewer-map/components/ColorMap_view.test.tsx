import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import { ColorMap } from "~/features/integrated-viewer-map/components/ColorMap";
import { DEFAULT_MAX_COUNT } from "~/features/integrated-viewer-map/utils/colorMap";

describe("ColorMap", () => {
	afterEach(() => cleanup());

	test("displays the applied scale, five formatted ticks, and preset label", () => {
		render(
			<ColorMap
				showHeatMap
				settings={{ maxCount: DEFAULT_MAX_COUNT, presetId: "blue" }}
				maxChipCount={DEFAULT_MAX_COUNT}
				onOpenSettings={vi.fn()}
			/>,
		);

		expect(screen.getByText("Color Map")).toBeTruthy();
		expect(screen.queryByText(/薄い青から濃い青/)).toBeNull();
		expect(screen.getByRole("img", { name: "Color scale" })).toBeTruthy();
		expect(
			screen.getByRole("button", { name: "Color Map settings" }).textContent,
	).toContain("Setting");
		expect(screen.getAllByTestId("color-map-tick").map((tick) => tick.textContent)).toEqual([
			"0",
			"0",
			"1",
			"1",
			"1",
		]);
	});

	test("notifies the parent when settings are requested", async () => {
		const onOpenSettings = vi.fn();
		render(
			<ColorMap
				showHeatMap
				settings={{ maxCount: 100, presetId: "grayscale" }}
				maxChipCount={100}
				onOpenSettings={onOpenSettings}
			/>,
		);

		await userEvent.click(screen.getByRole("button", { name: "Color Map settings" }));
		expect(onOpenSettings).toHaveBeenCalledOnce();
	});

	test("does not render when HeatMap is off", () => {
		render(
			<ColorMap
				showHeatMap={false}
				settings={{ maxCount: DEFAULT_MAX_COUNT, presetId: "orange-brown" }}
				maxChipCount={null}
				onOpenSettings={vi.fn()}
			/>,
		);

		expect(screen.queryByText("Color Map")).toBeNull();
	});

	test("shows loading without revealing the internal fallback and disables settings", () => {
		render(
			<ColorMap
				showHeatMap
				settings={{ maxCount: 1, presetId: "orange-brown" }}
				maxChipCount={null}
				onOpenSettings={vi.fn()}
			/>,
		);

		expect(screen.queryByText("取得中")).toBeNull();
		expect(screen.queryByTestId("color-map-tick")).toBeNull();
		expect(
			(screen.getByRole("button", {
				name: "Color Map settings",
			}) as HTMLButtonElement).disabled,
		).toBe(true);
	});

	test("shows zero but disables settings when the resolved total is zero", () => {
		const onOpenSettings = vi.fn();
		render(
			<ColorMap
				showHeatMap
				settings={{ maxCount: 1, presetId: "orange-brown" }}
				maxChipCount={0}
				onOpenSettings={onOpenSettings}
			/>,
		);

		expect(screen.queryByText(/橙色から茶色/)).toBeNull();
		expect(screen.getAllByTestId("color-map-tick").map((tick) => tick.textContent)).toEqual([
			"0",
			"0",
			"0",
			"0",
			"0",
		]);
		const settingsButton = screen.getByRole("button", {
			name: "Color Map settings",
		});
		expect((settingsButton as HTMLButtonElement).disabled).toBe(true);
	});

	test("recalculates the five ticks from applied maxCount", () => {
		const { rerender } = render(
			<ColorMap
				showHeatMap
				settings={{ maxCount: 2000, presetId: "blue" }}
				maxChipCount={3153}
				onOpenSettings={vi.fn()}
			/>,
		);

		rerender(
			<ColorMap
				showHeatMap
				settings={{ maxCount: 2500, presetId: "blue" }}
				maxChipCount={3153}
				onOpenSettings={vi.fn()}
			/>,
		);

		expect(screen.getAllByTestId("color-map-tick").map((tick) => tick.textContent)).toEqual([
			"0",
			"625",
			"1,250",
			"1,875",
			"2,500",
		]);
	});
});