import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import { ColorMapSettingsDialog } from "~/features/integrated-viewer-map/components/ColorMapSettingsDialog";

const appliedSettings = { maxCount: 1000, presetId: "blue" as const };

describe("ColorMapSettingsDialog", () => {
	afterEach(() => cleanup());

	test("copies applied settings into drafts and applies only valid edits", async () => {
		const user = userEvent.setup();
		const onApply = vi.fn();
		const onClose = vi.fn();
		render(
			<ColorMapSettingsDialog
				open
				settings={appliedSettings}
				onApply={onApply}
				onClose={onClose}
			/>,
		);

		expect((screen.getByLabelText("最大欠陥数") as HTMLInputElement).value).toBe(
			"1000",
		);
		expect(
			(screen.getByRole("radio", {
				name: "薄い青から濃い青",
			}) as HTMLInputElement).checked,
		).toBe(true);
		expect(screen.getAllByRole("radio")).toHaveLength(4);
		expect(screen.queryByText("薄い青から濃い青")).toBeNull();
		for (const radio of screen.getAllByRole("radio")) {
			expect(radio.getAttribute("aria-label")).not.toBeNull();
			expect(radio.closest("label")?.querySelector('[aria-hidden="true"]')).not.toBeNull();
		}
		expect(screen.queryByText("Preview")).toBeNull();
		expect(screen.queryByRole("img", { name: "Color Map preview" })).toBeNull();

		await user.clear(screen.getByLabelText("最大欠陥数"));
		await user.type(screen.getByLabelText("最大欠陥数"), "2000");
		await user.click(screen.getByRole("radio", { name: "白から黒" }));
		expect(onApply).not.toHaveBeenCalled();
		expect(
			(screen.getByRole("radio", { name: "白から黒" }) as HTMLInputElement)
				.checked,
		).toBe(true);

		await user.click(screen.getByRole("button", { name: "Apply" }));
		expect(onApply).toHaveBeenCalledWith({ maxCount: 2000, presetId: "grayscale" });
		expect(onClose).toHaveBeenCalledOnce();
	});

	test("keeps the dialog open and applied settings unchanged for invalid values", async () => {
		const user = userEvent.setup();
		const onApply = vi.fn();
		const onClose = vi.fn();
		render(
			<ColorMapSettingsDialog
				open
				settings={appliedSettings}
				onApply={onApply}
				onClose={onClose}
			/>,
		);

		await user.clear(screen.getByLabelText("最大欠陥数"));
		await user.type(screen.getByLabelText("最大欠陥数"), "0");
		await user.click(screen.getByRole("button", { name: "Apply" }));

		expect(screen.getByText("最大値は1以上の整数を入力してください。")).toBeTruthy();
		expect(screen.getByRole("dialog")).toBeTruthy();
		expect(onApply).not.toHaveBeenCalled();
		expect(onClose).not.toHaveBeenCalled();
	});

	test("closes without applying when Escape is pressed", async () => {
		const user = userEvent.setup();
		const onApply = vi.fn();
		const onClose = vi.fn();
		render(
			<ColorMapSettingsDialog
				open
				settings={appliedSettings}
				onApply={onApply}
				onClose={onClose}
			/>,
		);

		await user.keyboard("{Escape}");
		expect(onClose).toHaveBeenCalledOnce();
		expect(onApply).not.toHaveBeenCalled();
	});

	test("closes without applying when the title-bar close button is pressed", async () => {
		const user = userEvent.setup();
		const onApply = vi.fn();
		const onClose = vi.fn();
		render(
			<ColorMapSettingsDialog
				open
				settings={appliedSettings}
				onApply={onApply}
				onClose={onClose}
			/>,
		);

		await user.click(screen.getAllByRole("button")[0]);
		expect(onClose).toHaveBeenCalledOnce();
		expect(onApply).not.toHaveBeenCalled();
	});
	test("discards drafts and restores applied settings after reopening", async () => {
		const user = userEvent.setup();
		const onApply = vi.fn();
		const onClose = vi.fn();
		const { rerender } = render(
			<ColorMapSettingsDialog
				open
				settings={appliedSettings}
				onApply={onApply}
				onClose={onClose}
			/>,
		);

		await user.clear(screen.getByLabelText("最大欠陥数"));
		await user.type(screen.getByLabelText("最大欠陥数"), "2000");
		await user.click(screen.getByRole("radio", { name: "白から黒" }));
		rerender(
			<ColorMapSettingsDialog
				open={false}
				settings={appliedSettings}
				onApply={onApply}
				onClose={onClose}
			/>,
		);
		rerender(
			<ColorMapSettingsDialog
				open
				settings={appliedSettings}
				onApply={onApply}
				onClose={onClose}
			/>,
		);

		await waitFor(() => {
			expect((screen.getByLabelText("最大欠陥数") as HTMLInputElement).value).toBe(
				"1000",
			);
			expect(
				(screen.getByRole("radio", {
					name: "薄い青から濃い青",
				}) as HTMLInputElement).checked,
			).toBe(true);
		});
	});
});