import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import { ErrorDialog } from "~/components/elements/ErrorDialog";
import type { ErrorMessage } from "~/components/types/ErrorMessageType";

vi.mock("~/components/elements/SecondaryButton", () => ({
	default: ({
		onClick,
		children,
	}: { onClick: () => void; children: React.ReactNode }) => (
		<button type="button" onClick={onClick}>
			{children}
		</button>
	),
}));

describe("ErrorDialog 確認", () => {
	afterEach(() => {
		cleanup();
	});

	test("ErrorDialog open false", () => {
		const open = false;
		const onClose = vi.fn();
		const message = "test";
		const width = 10;
		const position = { x: 10, y: 10 };

		render(
			<ErrorDialog
				open={open}
				onClose={onClose}
				message={message}
				width={width}
				position={position}
			/>,
		);

		expect(screen.queryByText("Error")).toBeNull();
		expect(screen.queryByTestId("ErrorOutlineIcon")).toBeNull();
		expect(screen.queryByText("test")).toBeNull();
		expect(screen.queryByRole("button")).toBeNull();
	});

	test("ErrorDialog position,width 未指定", () => {
		const open = true;
		const onClose = vi.fn();
		const message = "test";

		render(<ErrorDialog open={open} onClose={onClose} message={message} />);

		expect(screen.queryByText("Error")).not.toBeNull();
		expect(screen.queryByTestId("ErrorOutlineIcon")).not.toBeNull();
		expect(screen.queryByText("test")).not.toBeNull();
		expect(screen.queryByRole("button", { name: "CLOSE" })).toBeDefined();
	});

	test("ErrorDialog message 未指定", () => {
		const open = true;
		const onClose = vi.fn();
		const message = undefined;
		const width = 10;
		const position = { x: 10, y: 10 };

		render(
			<ErrorDialog
				open={open}
				onClose={onClose}
				message={message}
				width={width}
				position={position}
			/>,
		);

		expect(screen.queryByText("Error")).toBeNull();
		expect(screen.queryByTestId("ErrorOutlineIcon")).toBeNull();
		expect(screen.queryByText("test")).toBeNull();
		expect(screen.queryByRole("button")).toBeNull();
	});

	test("ErrorDialog message ErrorMessage型指定", async () => {
		const open = true;
		const onClose = vi.fn();
		const message: ErrorMessage = [
			{ loc: ["loc1", "loc2"], msg: "msg", type: "type" },
		];
		const title = "title";
		const width = 10;
		const position = { x: 10, y: 10 };

		render(
			<ErrorDialog
				open={open}
				onClose={onClose}
				message={message}
				title={title}
				width={width}
				position={position}
			/>,
		);

		await waitFor(() => {
			expect(screen.queryByText("title")).not.toBeNull();
			expect(screen.queryByTestId("ErrorOutlineIcon")).not.toBeNull();

			const alert = screen.getByRole("alert");
			expect(alert.textContent).toContain("loc1 loc2");
			expect(alert.textContent).toContain("msg");
			expect(screen.queryByRole("button", { name: "CLOSE" })).toBeDefined();
		});
	});

	test("ErrorDialog message string型指定", async () => {
		const open = true;
		const onClose = vi.fn();
		const message = "message";
		const title = "title";
		const width = 10;
		const position = { x: 10, y: 10 };

		render(
			<ErrorDialog
				open={open}
				onClose={onClose}
				message={message}
				title={title}
				width={width}
				position={position}
			/>,
		);

		await waitFor(() => {
			expect(screen.queryByText("title")).not.toBeNull();
			expect(screen.queryByTestId("ErrorOutlineIcon")).not.toBeNull();

			const alert = screen.getByRole("alert");
			expect(alert.textContent).toContain("message");
			expect(screen.queryByRole("button", { name: "CLOSE" })).toBeDefined();
		});
	});

	test("ErrorDialog title 未指定", async () => {
		const open = true;
		const onClose = vi.fn();
		const message = "message";
		const width = 10;
		const position = { x: 10, y: 10 };

		render(
			<ErrorDialog
				open={open}
				onClose={onClose}
				message={message}
				width={width}
				position={position}
			/>,
		);
		await waitFor(() => {
			expect(screen.queryByText("Error")).not.toBeNull();
			expect(screen.queryByTestId("ErrorOutlineIcon")).not.toBeNull();
			expect(screen.queryByText("message")).not.toBeNull();
			expect(screen.queryByRole("button", { name: "CLOSE" })).toBeDefined();
		});
	});
	test("ErrorDialog CLOSEボタンをクリックした場合 onClose が呼ばれる", async () => {
		const open = true;
		const onClose = vi.fn();
		const message = "message";
		const title = "title";
		const width = 10;
		const position = { x: 10, y: 10 };

		render(
			<ErrorDialog
				open={open}
				onClose={onClose}
				message={message}
				title={title}
				width={width}
				position={position}
			/>,
		);

		const user = userEvent.setup();
		const closeButton = await screen.findByRole("button", { name: "CLOSE" });
		await user.click(closeButton);
		expect(onClose).toHaveBeenCalledTimes(1);
	});
});