import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import { RemapCategoriesButton } from "~/features/adc-annotation/components/RemapCategoriesButton";
import * as RemapCategoriesDialogModule from "~/features/adc-annotation/components/RemapCategoriesDialog";

vi.spyOn(
	RemapCategoriesDialogModule,
	"RemapCategoriesDialog",
).mockImplementation((props: unknown) => {
	const p = props as { open?: boolean };
	return (
		<div data-testid="remap-dialog" data-open={p.open ? "true" : "false"} />
	) as JSX.Element;
});

describe("RemapCategoriesButton", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("クリックでダイアログが開く", async () => {
		// Arrange
		const user = userEvent.setup();
		render(<RemapCategoriesButton />);

		// Act
		await user.click(screen.getByRole("button", { name: "REMAP CATEGORIES" }));

		// Assert
		const dialog = screen.getByTestId("remap-dialog");
		expect(dialog.getAttribute("data-open")).toBe("true");
	});
});
