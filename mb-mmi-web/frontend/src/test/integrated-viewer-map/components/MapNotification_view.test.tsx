import { cleanup, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import { MapNotification } from "~/features/integrated-viewer-map/components/MapNotification";
import * as useMapNotification from "~/features/integrated-viewer-map/hooks/useMapNotification";

// Toast コンポーネントのモック（MUI の複雑な依存を避けるため）
vi.mock("~/components/elements/Toast", () => ({
	Toast: ({
		message,
		trigger,
		severity,
	}: {
		message: string;
		trigger: { isOpen: boolean; onClose: () => void };
		severity: string;
	}) => {
		if (!trigger.isOpen) return null;
		return (
			<div data-testid="toast" data-severity={severity}>
				<div data-testid="toast-message">{message}</div>
				<button
					type="button"
					data-testid="toast-close"
					onClick={trigger.onClose}
				>
					Close
				</button>
			</div>
		);
	},
}));

const useMapNotificationSpy = vi.spyOn(
	useMapNotification,
	"useMapNotification",
);

describe("MapNotification Render確認", () => {
	afterEach(() => {
		vi.clearAllMocks();
		useMapNotificationSpy.mockReset();
		cleanup();
	});

	test("通知が閉じている場合は何も表示されない", () => {
		useMapNotificationSpy.mockReturnValue({
			notification: {
				isOpen: false,
				message: "",
			},
			resetNotification: vi.fn(),
		});

		render(<MapNotification />);
		expect(screen.queryByTestId("toast")).toBeNull();
	});

	test("通知が開いている場合はメッセージが表示される", () => {
		const testMessage = "テスト警告メッセージ";
		useMapNotificationSpy.mockReturnValue({
			notification: {
				isOpen: true,
				message: testMessage,
			},
			resetNotification: vi.fn(),
		});

		render(<MapNotification />);

		const toast = screen.getByTestId("toast");
		expect(toast).not.toBeNull();
		expect(toast.getAttribute("data-severity")).toBe("warning");
		expect(screen.getByTestId("toast-message").textContent).toBe(testMessage);
	});

	test("複数行メッセージが正しく表示される", () => {
		const multiLineMessage = "警告メッセージ1行目\n警告メッセージ2行目";
		useMapNotificationSpy.mockReturnValue({
			notification: {
				isOpen: true,
				message: multiLineMessage,
			},
			resetNotification: vi.fn(),
		});

		render(<MapNotification />);

		expect(screen.getByTestId("toast-message").textContent).toBe(
			multiLineMessage,
		);
	});

	test("閉じるボタンクリック時に resetNotification が呼ばれる", async () => {
		const user = userEvent.setup();
		const resetNotificationMock = vi.fn();

		useMapNotificationSpy.mockReturnValue({
			notification: {
				isOpen: true,
				message: "テストメッセージ",
			},
			resetNotification: resetNotificationMock,
		});

		render(<MapNotification />);

		const closeButton = screen.getByTestId("toast-close");
		await user.click(closeButton);

		expect(resetNotificationMock).toHaveBeenCalledTimes(1);
	});

	test("空メッセージでも isOpen が true なら Toast が表示される", () => {
		useMapNotificationSpy.mockReturnValue({
			notification: {
				isOpen: true,
				message: "",
			},
			resetNotification: vi.fn(),
		});

		render(<MapNotification />);

		const toast = screen.queryByTestId("toast");
		expect(toast).not.toBeNull();
		expect(screen.getByTestId("toast-message").textContent).toBe("");
	});
});
