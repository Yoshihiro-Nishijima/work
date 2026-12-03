import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { ErrorMessage } from "~/components/types/ErrorMessageType";
import { ReTestRunButton } from "~/features/recipe/components/re-testrun";
import * as useReTestRun from "~/features/recipe/hooks/useReTestRun";

// PrimaryButtonコンポーネントをモック
vi.mock("~/components/elements/PrimaryButton", () => ({
	default: (props: {
		children: React.ReactNode;
		onClick?: () => void;
		loading?: boolean;
		loadingIndicator?: string;
	}) => (
		<button data-testid="primary-button" type="button" onClick={props.onClick}>
			{props.loading ? props.loadingIndicator : props.children}
		</button>
	),
}));

// Toastコンポーネントをモック
const mockToast = vi.fn();
vi.mock("~/components/elements/Toast", () => ({
	Toast: (props: {
		message: string;
		trigger: { isOpen: boolean; onClose: () => void };
		severity?: string;
		anchorOrigin?: { vertical: string; horizontal: string };
		displayPosition?: { bottom?: string; left?: string };
	}) => {
		const { trigger, ...rest } = props;
		mockToast({
			...rest,
			trigger: { isOpen: trigger.isOpen },
		});
		return <div />;
	},
}));

const setup = (
	params: {
		testRunProcessedCount?: number;
		isTestRunning?: boolean;
		isSuccess?: boolean;
		errorMessage?: ErrorMessage;
	} = {},
) => {
	const doReTestRun = vi.fn();
	const mockReturnValue: ReturnType<typeof useReTestRun.useReTestRun> = {
		testRunProcessedCount: 0,
		isTestRunning: params.isTestRunning ?? false,
		isSuccess: params.isSuccess ?? false,
		errorMessage: params.errorMessage ?? [],
		doReTestRun,
	};

	const useReTestRunSpy = vi.spyOn(useReTestRun, "useReTestRun");
	useReTestRunSpy.mockReturnValue(mockReturnValue);

	return { useReTestRunSpy, doReTestRun, mockReturnValue };
};

describe("ReTestRunButton 確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("ReTestRunButton 初期状態で Test-Run と表示されること", () => {
		setup();

		render(<ReTestRunButton />);
		const primary = screen.getByTestId("primary-button");
		expect(primary.textContent).toBe("Test-Run");
	});

	test("ReTestRunButton 検査実行中は PROCESSING と表示されること", () => {
		setup({ isTestRunning: true });

		render(<ReTestRunButton />);
		const primary = screen.getByTestId("primary-button");
		expect(primary.textContent).toBe("PROCESSING");
	});

	test("ReTestRunButton クリック時に doReTestRun が呼ばれること", () => {
		const { doReTestRun } = setup();

		render(<ReTestRunButton />);
		const primary = screen.getByTestId("primary-button");
		expect(primary.textContent).toBe("Test-Run");

		fireEvent.click(primary);
		expect(doReTestRun).toBeCalledTimes(1);
	});

	test("ReTestRunButton doReTestRun 成功時に正しい引数がトーストに渡されること", () => {
		setup({ isSuccess: true });

		render(<ReTestRunButton />);

		const lastCall = mockToast.mock.lastCall?.[0];
		expect(lastCall).toStrictEqual({
			message: "Succeeded in sending re-test-run request.",
			severity: "success",
			anchorOrigin: { vertical: "bottom", horizontal: "left" },
			displayPosition: expect.any(Object),
			trigger: { isOpen: true },
		});
	});

	test("ReTestRunButton doReTestRun 失敗時に正しい引数がトーストに渡されること", () => {
		setup({
			errorMessage: [{ loc: ["test1"], msg: "test2", type: "test3" }],
		});

		render(<ReTestRunButton />);

		const lastCall = mockToast.mock.lastCall?.[0];
		expect(lastCall).toStrictEqual({
			message: "test2",
			severity: "error",
			anchorOrigin: { vertical: "bottom", horizontal: "left" },
			displayPosition: expect.any(Object),
			trigger: { isOpen: true },
		});
	});

	test("ReTestRunButton doReTestRun 失敗時(エラーが複数ある場合)に正しい引数がトーストに渡されること", () => {
		setup({
			errorMessage: [
				{ loc: ["test1"], msg: "test2", type: "test3" },
				{ loc: ["test4"], msg: "test5", type: "test6" },
			],
		});

		render(<ReTestRunButton />);

		const lastCall = mockToast.mock.lastCall?.[0];
		expect(lastCall).toStrictEqual({
			message: "test2\r\ntest5",
			severity: "error",
			anchorOrigin: { vertical: "bottom", horizontal: "left" },
			displayPosition: expect.any(Object),
			trigger: { isOpen: true },
		});
	});
});
