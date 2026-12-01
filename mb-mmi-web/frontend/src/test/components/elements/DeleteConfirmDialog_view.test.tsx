import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { DeleteConfirmDialog } from "~/components/elements/DeleteConfirmDialog";

describe("DeleteConfirmDialog 表示・動作確認", () => {
	afterEach(() => {
		cleanup();
	});

	const name = "TestModel";
	const onConfirmDelete = vi.fn();
	const onCancel = vi.fn();

	const setup = (overrideProps = {}) => {
		const defaultProps = {
			name,
			isOpen: true,
			onConfirmDelete,
			onCancel,
		};
		render(<DeleteConfirmDialog {...{ ...defaultProps, ...overrideProps }} />);
	};

	test("DeleteConfirmDialog ダイアログが開いている時にモデル名が表示される", () => {
		setup();
		expect(
			screen.queryByText(`Are you sure you want to delete ${name}?`),
		).not.toBeNull();
		expect(screen.queryByText("Delete")).not.toBeNull();
		expect(screen.queryByText("Cancel")).not.toBeNull();
	});

	test("DeleteConfirmDialog Deleteボタン押下でonConfirmDeleteが呼ばれる", () => {
		setup();
		const button = screen.queryByText("Delete");
		expect(button).not.toBeUndefined();
		if (button) fireEvent.click(button);
		expect(onConfirmDelete).toHaveBeenCalledTimes(1);
	});

	test("DeleteConfirmDialog Cancelボタン押下でonCancelが呼ばれる", () => {
		setup();
		const button = screen.queryByText("Cancel");
		expect(button).not.toBeUndefined();
		if (button) fireEvent.click(button);
		expect(onCancel).toHaveBeenCalledTimes(1);
	});

	test("DeleteConfirmDialog isOpen=falseの時は何も表示されない", () => {
		setup({ isOpen: false });
		expect(
			screen.queryByText(`Are you sure you want to delete ${name}?`),
		).toBeNull();
	});

	test("DeleteConfirmDialog name未指定の場合はモデル名なしで表示される", () => {
		setup({ name: undefined });
		expect(
			screen.queryByText("Are you sure you want to delete ?"),
		).not.toBeNull();
	});

	test("DeleteConfirmDialog カスタムラベルと dialogContent が反映される", () => {
		const customOk = "Yes";
		const customCancel = "No";
		const extra = "Additional content";
		setup({
			okLabel: customOk,
			cancelLabel: customCancel,
			dialogContent: <div>{extra}</div>,
		});

		expect(screen.queryByText(extra)).not.toBeNull();
		expect(screen.queryByText(customOk)).not.toBeNull();
		expect(screen.queryByText(customCancel)).not.toBeNull();
	});
});
