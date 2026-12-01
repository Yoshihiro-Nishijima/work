import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { ADCSaveModelButton } from "~/features/adc-annotation/components/ADCSaveModelButton";
import * as useModelName from "~/features/adc-annotation/hooks/useModelName";

const useModelNameSpy = vi.spyOn(useModelName, "useModelName");

// Toast をモック
// success のみ 即時onClose を呼び出す。error は自動で閉じない。
vi.mock("~/components/elements/Toast", () => ({
	Toast: ({
		message,
		severity,
		trigger,
	}: {
		message: string;
		severity: "success" | "error";
		trigger?: { isOpen: boolean; onClose?: () => void };
		autoHideDuration?: number;
	}) => {
		if (!message || !trigger?.isOpen) return null;
		if (severity === "success" && trigger.onClose) {
			setTimeout(() => trigger.onClose?.(), 0);
		}
		return <div data-testid="toast">{message}</div>;
	},
}));

const mockDoSaveModelName = vi.fn();
useModelNameSpy.mockReturnValue({
	isLoading: false,
	doSaveModelName: mockDoSaveModelName,
});

describe("ADCSaveModelButton 表示・動作確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("ADCSaveModelButton SAVE MODELボタン押下でダイアログが開く", () => {
		render(<ADCSaveModelButton />);
		fireEvent.click(screen.getByText("SAVE MODEL"));
		expect(screen.queryByLabelText("NAME")).not.toBeNull();
		expect(screen.queryByText("SAVE")).not.toBeNull();
		expect(screen.queryByText("CLOSE")).not.toBeNull();
	});

	test("ADCSaveModelButton モデル名バリデーション", () => {
		render(<ADCSaveModelButton />);
		fireEvent.click(screen.getByText("SAVE MODEL"));
		const input = screen.getByLabelText("NAME");
		fireEvent.change(input, { target: { value: "!@#" } });
		expect(screen.queryByText("Is in the wrong format")).not.toBeNull();
	});

	test("ADCSaveModelButton モデル名は最大70文字まで入力できる", async () => {
		// 準備
		render(<ADCSaveModelButton />);
		fireEvent.click(screen.getByText("SAVE MODEL"));
		const input = screen.getByLabelText("NAME") as HTMLInputElement;

		// 検証
		expect(input.maxLength).toBe(70);
	});

	test("ADCSaveModelButton SAVEボタン活性化", () => {
		render(<ADCSaveModelButton />);
		fireEvent.click(screen.getByText("SAVE MODEL"));
		const input = screen.getByLabelText("NAME");
		fireEvent.change(input, { target: { value: "valid_model-1" } });
		const saveButton = screen.getByText("SAVE").closest("button");
		expect(saveButton).not.toBeNull();
		expect(saveButton?.disabled).not.toBe(true);
	});

	test("ADCSaveModelButton CLOSEボタン", () => {
		render(<ADCSaveModelButton />);
		fireEvent.click(screen.getByText("SAVE MODEL"));
		fireEvent.click(screen.getByText("CLOSE"));
		const input = screen.queryByLabelText("NAME");
		expect(input).not.toBeNull();
		expect((input as HTMLInputElement).value).toBe("");
	});

	test("保存成功時に成功トースト表示", async () => {
		// 成功コールバックを呼ぶ
		mockDoSaveModelName.mockImplementationOnce(
			async (_name: string, onSuccess: (msg: string) => void) => {
				onSuccess("Saved successfully");
			},
		);

		render(<ADCSaveModelButton />);
		fireEvent.click(screen.getByText("SAVE MODEL"));
		const input = screen.getByLabelText("NAME");
		fireEvent.change(input, { target: { value: "valid_model" } });
		fireEvent.click(screen.getByText("SAVE"));

		// トーストが表示されるのを待って検証
		const toast = await screen.findByTestId("toast");
		expect(toast.textContent).toBe("Saved successfully");
	});

	test("成功トーストの消失でダイアログを閉じる", async () => {
		mockDoSaveModelName.mockImplementationOnce(
			async (_name: string, onSuccess: (msg: string) => void) => {
				onSuccess("Saved successfully");
			},
		);

		render(<ADCSaveModelButton />);
		fireEvent.click(screen.getByText("SAVE MODEL"));
		const input = screen.getByLabelText("NAME");
		fireEvent.change(input, { target: { value: "valid_model" } });
		fireEvent.click(screen.getByText("SAVE"));

		// トーストが表示されるのを待つ
		await screen.findByTestId("toast");

		// ダイアログが閉じていること
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
	});

	test("保存失敗時にエラートースト表示", async () => {
		// エラーコールバックを呼ぶ
		mockDoSaveModelName.mockImplementationOnce(
			async (
				_name: string,
				_onSuccess: (msg: string) => void,
				onError: (msg: string) => void,
			) => {
				onError("Save failed");
			},
		);

		render(<ADCSaveModelButton />);
		fireEvent.click(screen.getByText("SAVE MODEL"));
		const input = screen.getByLabelText("NAME");
		fireEvent.change(input, { target: { value: "valid_model" } });
		fireEvent.click(screen.getByText("SAVE"));

		const toast = await screen.findByTestId("toast");
		expect(toast.textContent).toBe("Save failed");
		// エラー時は自動閉鎖されず、ダイアログも開いたまま
		expect(screen.queryByRole("dialog")).not.toBeNull();
	});
});
