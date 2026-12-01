import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as ToastModule from "~/components/elements/Toast";
import { ImportCareAreaButton } from "~/features/training-mode/components/ImportCareAreaButton";
import * as useImportCareArea from "~/features/training-mode/hooks/useImportCareArea";

const toastSpy = vi.spyOn(ToastModule, "Toast");

const defaultUseImportCareArea = {
	importCareArea: vi.fn(),
	importCareAreaMessage: [],
	setImportCareAreaMessage: vi.fn(),
	resetMessage: vi.fn(),
	isError: false,
	setIsError: vi.fn(),
};

const useImportCareAreaSpy = vi.spyOn(useImportCareArea, "useImportCareArea");

describe("ImportCareAreaButton", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		useImportCareAreaSpy.mockReset();
	});

	test("初期表示: Add CareArea ボタンが表示される", () => {
		// Arrange
		useImportCareAreaSpy.mockReturnValue(defaultUseImportCareArea);

		// Act
		render(<ImportCareAreaButton />);

		// Assert
		expect(
			screen.queryByRole("button", { name: "Add CareArea" }),
		).not.toBeNull();
	});

	test("ボタンクリック時 importCareArea が呼び出される", async () => {
		// Arrange
		useImportCareAreaSpy.mockReturnValue(defaultUseImportCareArea);

		const user = userEvent.setup();
		render(<ImportCareAreaButton />);

		// Act
		const button = screen.getByRole("button", { name: "Add CareArea" });
		await user.click(button);

		// Assert
		expect(defaultUseImportCareArea.importCareArea).toHaveBeenCalledTimes(1);
	});

	test("成功の場合、 severity が success の Toast が表示される", async () => {
		// Arrange
		const user = userEvent.setup();
		useImportCareAreaSpy.mockReturnValue({
			...defaultUseImportCareArea,
			importCareAreaMessage: ["information1", "information2"],
		});

		// Act
		render(<ImportCareAreaButton />);
		const button = screen.getByRole("button", { name: "Add CareArea" });
		await user.click(button);

		// Assert
		await waitFor(() => {
			expect(toastSpy).toHaveBeenCalledWith(
				expect.objectContaining({
					severity: "success",
					message: "information1\r\ninformation2",
				}),
				{},
			);
		});
	});

	test("エラーの場合、 severity が error の Toast が表示される", async () => {
		// Arrange
		const user = userEvent.setup();
		useImportCareAreaSpy.mockReturnValue({
			...defaultUseImportCareArea,
			importCareAreaMessage: ["error1", "error2"],
			isError: true,
		});

		// Act
		render(<ImportCareAreaButton />);
		const button = screen.getByRole("button", { name: "Add CareArea" });
		await user.click(button);

		// Assert
		await waitFor(() => {
			expect(toastSpy).toHaveBeenCalledWith(
				expect.objectContaining({
					severity: "error",
					message: "error1\r\nerror2",
				}),
				{},
			);
		});
	});

	test("メッセージありだがクリックしていない場合、Toast は開かない", async () => {
		// Arrange
		useImportCareAreaSpy.mockReturnValue({
			...defaultUseImportCareArea,
			importCareAreaMessage: ["information1"],
		});

		// Act
		render(<ImportCareAreaButton />);

		// Assert
		await waitFor(() => {
			expect(toastSpy).toHaveBeenCalledWith(
				expect.objectContaining({
					trigger: expect.objectContaining({ isOpen: false }),
				}),
				{},
			);
		});
	});

	test("クリック済みだがメッセージが空の場合、Toast は開かない", async () => {
		// Arrange
		const user = userEvent.setup();
		useImportCareAreaSpy.mockReturnValue({
			...defaultUseImportCareArea,
			importCareAreaMessage: [],
		});

		// Act
		render(<ImportCareAreaButton />);
		const button = screen.getByRole("button", { name: "Add CareArea" });
		await user.click(button);

		// Assert
		await waitFor(() => {
			expect(toastSpy).toHaveBeenCalledWith(
				expect.objectContaining({
					trigger: expect.objectContaining({ isOpen: false }),
				}),
				{},
			);
		});
	});

	test("Toast 閉じるボタンクリック時 resetMessage が呼び出される", async () => {
		// Arrange
		const user = userEvent.setup();
		const resetMessageMock = vi.fn();
		useImportCareAreaSpy.mockReturnValue({
			...defaultUseImportCareArea,
			importCareAreaMessage: ["error1", "error2"],
			isError: true,
			resetMessage: resetMessageMock,
		});
		render(<ImportCareAreaButton />);
		const button = screen.getByRole("button", { name: "Add CareArea" });
		await user.click(button);

		// Act: モックに渡された引数を確認し、onClose を直接呼び出す
		await waitFor(() => {
			const toastProps = toastSpy.mock.calls.at(-1)?.[0];
			expect(toastProps).toBeTruthy();
			(
				toastProps as unknown as { trigger?: { onClose?: () => void } }
			)?.trigger?.onClose?.();
		});

		// Assert
		expect(resetMessageMock).toHaveBeenCalledTimes(1);
	});
});
