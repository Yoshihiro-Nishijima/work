import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentPropsWithoutRef } from "react";
import { forwardRef } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { SaveAnnotationButton } from "~/features/adc-annotation/components/SaveAnnotationButton";
import * as useEditCategoriesModule from "~/features/adc-annotation/hooks/useEditCategories";
import * as useSaveAnnotationModule from "~/features/adc-annotation/hooks/useSaveAnnotation";

type PrimaryButtonProps = ComponentPropsWithoutRef<"button"> & {
	loading?: boolean;
};

vi.mock("~/components/elements/PrimaryButton", () => ({
	default: forwardRef<HTMLButtonElement, PrimaryButtonProps>((props, ref) => (
		<button
			ref={ref}
			type="button"
			onClick={props.onClick}
			disabled={props.disabled}
			data-loading={props.loading ? "true" : "false"}
		>
			{props.children}
		</button>
	)),
}));

vi.mock("~/components/elements/Toast", () => ({
	Toast: ({
		message,
		trigger,
	}: {
		message?: string;
		trigger?: { isOpen?: boolean };
	}) => (
		<div data-testid="toast" data-open={trigger?.isOpen ? "true" : "false"}>
			{trigger?.isOpen ? message : ""}
		</div>
	),
}));

const clearEditingCategories = vi.fn();
const saveAnnotation = vi.fn();

const useEditCategoriesSpy = vi.spyOn(
	useEditCategoriesModule,
	"useEditCategories",
);
const useSaveAnnotationSpy = vi.spyOn(
	useSaveAnnotationModule,
	"useSaveAnnotation",
);

const setupMocks = (options?: {
	hasEditingCategories?: boolean;
	editingCategoriesList?: Array<{ id: number; category: number }>;
	isSaving?: boolean;
	isAnnotationSaved?: boolean;
	message?: string;
}) => {
	useEditCategoriesSpy.mockReturnValue({
		editingCategoriesMap: new Map(),
		editingCategoriesList: options?.editingCategoriesList ?? [],
		hasEditingCategories: options?.hasEditingCategories ?? false,
		updateSelectedCategories: vi.fn(),
		removeSelectedCategories: vi.fn(),
		clearEditingCategories,
	});

	useSaveAnnotationSpy.mockReturnValue({
		isSaving: options?.isSaving ?? false,
		isAnnotationSaved: options?.isAnnotationSaved,
		message: options?.message,
		saveAnnotation,
	});
};

describe("SaveAnnotationButton", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("初期表示: 編集なしでCLEARとSAVEが無効", () => {
		// Arrange
		setupMocks({ hasEditingCategories: false });

		// Act
		render(<SaveAnnotationButton />);

		// Assert
		expect(screen.getByLabelText("clear").hasAttribute("disabled")).toBe(true);
		const saveButton = screen.getByRole("button", {
			name: "SAVE ANNOTATION",
		}) as HTMLButtonElement;
		expect(saveButton.disabled).toBe(true);
	});

	test("CLEARクリックでclearEditingCategoriesが呼ばれる", async () => {
		// Arrange
		const user = userEvent.setup();
		setupMocks({ hasEditingCategories: true });
		render(<SaveAnnotationButton />);

		// Act
		await user.click(screen.getByLabelText("clear"));

		// Assert
		expect(clearEditingCategories).toHaveBeenCalledTimes(1);
	});

	test("SAVE ANNOTATIONクリックでsaveAnnotationが呼ばれる", async () => {
		// Arrange
		const user = userEvent.setup();
		const editingCategoriesList = [
			{ id: 1, category: 2 },
			{ id: 2, category: 3 },
		];
		setupMocks({
			hasEditingCategories: true,
			editingCategoriesList,
		});
		render(<SaveAnnotationButton />);

		// Act
		await user.click(screen.getByRole("button", { name: "SAVE ANNOTATION" }));

		// Assert
		expect(saveAnnotation).toHaveBeenCalledWith(editingCategoriesList);
	});

	test("SAVE ANNOTATION二重送信ガード", async () => {
		// Arrange
		const user = userEvent.setup();
		setupMocks({
			hasEditingCategories: true,
			isSaving: true,
			editingCategoriesList: [{ id: 1, category: 2 }],
		});
		render(<SaveAnnotationButton />);

		// Act
		await user.click(screen.getByRole("button", { name: "SAVE ANNOTATION" }));

		// Assert
		expect(saveAnnotation).not.toHaveBeenCalled();
	});

	test("保存成功でToast表示とクリアが実行される", async () => {
		// Arrange
		const editingCategoriesList = [{ id: 1, category: 2 }];
		setupMocks({
			hasEditingCategories: true,
			editingCategoriesList,
			isAnnotationSaved: undefined,
		});
		const { rerender } = render(<SaveAnnotationButton />);

		// Act
		setupMocks({
			hasEditingCategories: true,
			editingCategoriesList,
			isAnnotationSaved: true,
			message: "Annotation saved",
		});
		rerender(<SaveAnnotationButton />);

		// Assert
		await waitFor(() => {
			const toast = screen.getByTestId("toast");
			expect(toast.getAttribute("data-open")).toBe("true");
			expect(toast.textContent).toBe("Annotation saved");
		});
		expect(clearEditingCategories).toHaveBeenCalledTimes(1);
	});

	test("保存失敗でToastが表示される", async () => {
		// Arrange
		setupMocks({
			hasEditingCategories: true,
			isAnnotationSaved: undefined,
		});
		const { rerender } = render(<SaveAnnotationButton />);

		// Act
		setupMocks({
			hasEditingCategories: true,
			isAnnotationSaved: false,
			message: "Annotation failed",
		});
		rerender(<SaveAnnotationButton />);

		// Assert
		await waitFor(() => {
			const toast = screen.getByTestId("toast");
			expect(toast.getAttribute("data-open")).toBe("true");
			expect(toast.textContent).toBe("Annotation failed");
		});
	});
});
