import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

// 外部依存ボタンコンポーネントをモック (ConfirmDialog の I/F テストに限定)
vi.mock("~/components/elements/PrimaryButton", () => ({
	default: (props: { children: React.ReactNode; onClick?: () => void }) => (
		<button data-testid="primary-button" type="button" onClick={props.onClick}>
			{props.children}
		</button>
	),
}));
vi.mock("~/components/elements/SecondaryButton", () => ({
	default: (props: { children: React.ReactNode; onClick?: () => void }) => (
		<button
			data-testid="secondary-button"
			type="button"
			onClick={props.onClick}
		>
			{props.children}
		</button>
	),
}));

import { ConfirmDialog } from "~/components/elements/ConfirmDialog";

describe("ConfirmDialog 表示・動作確認", () => {
	afterEach(() => {
		cleanup();
	});

	const dialogTitle = "Are you sure you want to delete TestModel ?";
	const onConfirm = vi.fn();
	const onCancel = vi.fn();

	const setup = (overrideProps = {}) => {
		const defaultProps = {
			isOpen: true,
			onConfirm,
			onCancel,
			dialogTitle,
		};
		render(<ConfirmDialog {...{ ...defaultProps, ...overrideProps }} />);
	};

	test("ConfirmDialog ダイアログが開いている時にタイトルが表示される", () => {
		setup();
		expect(screen.queryByText(dialogTitle)).not.toBeNull();
		const primary = screen.getByTestId("primary-button");
		const secondary = screen.getByTestId("secondary-button");
		expect(primary.textContent).toBe("OK");
		expect(secondary.textContent).toBe("Cancel");
	});

	test("ConfirmDialog OKボタン押下でonConfirmが呼ばれる", () => {
		setup();
		const button = screen.getByTestId("primary-button");
		fireEvent.click(button);
		expect(onConfirm).toHaveBeenCalledTimes(1);
	});

	test("ConfirmDialog Cancelボタン押下でonCancelが呼ばれる", () => {
		setup();
		const button = screen.getByTestId("secondary-button");
		fireEvent.click(button);
		expect(onCancel).toHaveBeenCalledTimes(1);
	});

	test("ConfirmDialog isOpen=false の時は何も表示されない", () => {
		setup({ isOpen: false });
		expect(screen.queryByText(dialogTitle)).toBeNull();
	});

	test("ConfirmDialog dialogTitle 未指定の場合はタイトルが表示されない", () => {
		setup({ dialogTitle: undefined });
		expect(screen.queryByText(dialogTitle)).toBeNull();
	});

	test("ConfirmDialog カスタムラベルと dialogContent が反映される", () => {
		const customOk = "Yes";
		const customCancel = "No";
		const extra = "Additional content";
		setup({
			okLabel: customOk,
			cancelLabel: customCancel,
			dialogContent: <div>{extra}</div>,
		});

		expect(screen.queryByText(extra)).not.toBeNull();
		const primary = screen.getByTestId("primary-button");
		const secondary = screen.getByTestId("secondary-button");
		expect(primary.textContent).toBe(customOk);
		expect(secondary.textContent).toBe(customCancel);
	});

	test("ConfirmDialog aria-labelledby がタイトル要素IDを参照する", () => {
		setup();
		const dialog = screen.getByRole("dialog");
		const labelledById = dialog.getAttribute("aria-labelledby");
		if (labelledById) {
			const titleEl = document.getElementById(labelledById);
			expect(titleEl).not.toBeNull();
			// titleEl は DialogTitle のラッパ要素
			if (titleEl) expect(titleEl.textContent).toBe(dialogTitle);
		}
	});

	test("ConfirmDialog maxWidth デフォルト値が 'sm' である", () => {
		setup();
		const dialog = screen.getByRole("dialog");
		// MUI Dialog の Paper コンポーネントを取得 (MuiPaper-root クラスを持つ)
		const paper = dialog.parentElement?.querySelector(".MuiPaper-root");
		expect(paper).not.toBeNull();
		if (paper) {
			// デフォルト 'sm' の場合、MuiDialog-paperWidthSm クラスが存在する
			expect(paper.classList.contains("MuiDialog-paperWidthSm")).toBe(true);
		}
	});

	test("ConfirmDialog maxWidth カスタム値が反映される", () => {
		setup({ maxWidth: "lg" });
		const dialog = screen.getByRole("dialog");
		// MUI Dialog の Paper コンポーネントを取得
		const paper = dialog.parentElement?.querySelector(".MuiPaper-root");
		expect(paper).not.toBeNull();
		if (paper) {
			// 'lg' の場合、MuiDialog-paperWidthLg クラスが存在する
			expect(paper.classList.contains("MuiDialog-paperWidthLg")).toBe(true);
		}
	});
});
