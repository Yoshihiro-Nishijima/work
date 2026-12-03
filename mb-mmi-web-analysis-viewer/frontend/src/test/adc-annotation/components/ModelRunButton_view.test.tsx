import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentPropsWithoutRef } from "react";
import { forwardRef } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as ADCModelListModule from "~/features/adc-annotation/components/ADCModelList";
import * as ADCSaveModelButtonModule from "~/features/adc-annotation/components/ADCSaveModelButton";
import { ModelRunButton } from "~/features/adc-annotation/components/ModelRunButton";
import * as useDatasetRunModule from "~/features/adc-annotation/hooks/useDatasetRun";
import * as useEditCategoriesModule from "~/features/adc-annotation/hooks/useEditCategories";

vi.mock("~/components/elements", () => ({
	Select: ({
		item,
		setItem,
		label,
		selectOptions,
		onOpen,
	}: {
		item: string;
		setItem: (value: string) => void;
		label: string;
		selectOptions: string[];
		onOpen?: () => void;
	}) => (
		<label>
			<span>{label}</span>
			<select
				aria-label={label}
				value={item}
				onChange={(event) => setItem((event.target as HTMLSelectElement).value)}
				onClick={() => onOpen?.()}
			>
				{selectOptions.map((option) => (
					<option key={option} value={option}>
						{option}
					</option>
				))}
			</select>
		</label>
	),
	LoadingOverlay: ({
		open,
		message,
	}: {
		open?: boolean;
		message?: string;
	}) => (
		<div
			data-testid="loading-overlay"
			data-open={open ? "true" : "false"}
			data-message={message}
		/>
	),
}));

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

const runDataset = vi.fn(() => () => {});
const resetRun = vi.fn();

const useDatasetRunSpy = vi.spyOn(useDatasetRunModule, "useDatasetRun");
const useEditCategoriesSpy = vi.spyOn(
	useEditCategoriesModule,
	"useEditCategories",
);

vi.spyOn(ADCModelListModule, "ADCModelList").mockImplementation(
	(props: unknown) => {
		const p = props as { model: string; setModel: (value: string) => void };
		return (
			<select
				data-testid="adc-model-list"
				value={p.model}
				onChange={(event) =>
					p.setModel((event.target as HTMLSelectElement).value)
				}
			>
				<option value="">--</option>
				<option value="model1">model1</option>
			</select>
		) as JSX.Element;
	},
);

vi.spyOn(ADCSaveModelButtonModule, "ADCSaveModelButton").mockImplementation(
	(props: unknown) => {
		const p = props as { disabled?: boolean };
		return (
			<button type="button" disabled={p.disabled}>
				SAVE MODEL
			</button>
		) as JSX.Element;
	},
);

const setupMocks = (options?: {
	hasEditingCategories?: boolean;
	runState?: "NOT_STARTED" | "IN_PROGRESS" | "SUCCESS" | "FAILURE";
	message?: string;
}) => {
	useEditCategoriesSpy.mockReturnValue({
		editingCategoriesMap: new Map(),
		editingCategoriesList: [],
		hasEditingCategories: options?.hasEditingCategories ?? false,
		updateSelectedCategories: vi.fn(),
		removeSelectedCategories: vi.fn(),
		clearEditingCategories: vi.fn(),
	});

	useDatasetRunSpy.mockReturnValue({
		runState: options?.runState ?? "NOT_STARTED",
		message: options?.message,
		runDataset,
		resetRun,
	});
};

describe("ModelRunButton", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("初期表示: RUNが有効でSAVE MODELが無効", () => {
		// Arrange
		setupMocks();

		// Act
		render(<ModelRunButton />);

		// Assert
		const runButton = screen.getByRole("button", {
			name: "RUN",
		}) as HTMLButtonElement;
		const saveModelButton = screen.getByRole("button", {
			name: "SAVE MODEL",
		}) as HTMLButtonElement;
		expect(runButton.disabled).toBe(false);
		expect(saveModelButton.disabled).toBe(true);
		expect(screen.queryByTestId("adc-model-list")).toBeNull();
		const overlay = screen.getByTestId("loading-overlay");
		expect(overlay.getAttribute("data-open")).toBe("false");
	});

	test("編集あり: RUNが無効になる", () => {
		// Arrange
		setupMocks({ hasEditingCategories: true });

		// Act
		render(<ModelRunButton />);

		// Assert
		const runButton = screen.getByRole("button", {
			name: "RUN",
		}) as HTMLButtonElement;
		expect(runButton.disabled).toBe(true);
	});

	test("Mode変更: resetRunが呼ばれてADCModelListが表示される", async () => {
		// Arrange
		const user = userEvent.setup();
		setupMocks();
		render(<ModelRunButton />);

		// Act
		await user.selectOptions(screen.getByLabelText("Mode"), "Existing Model");

		// Assert
		expect(resetRun).toHaveBeenCalledTimes(1);
		expect(screen.queryByTestId("adc-model-list")).not.toBeNull();
	});

	test("Existing Modelでmodel未選択はRUNが無効", async () => {
		// Arrange
		const user = userEvent.setup();
		setupMocks();
		render(<ModelRunButton />);

		// Act
		await user.selectOptions(screen.getByLabelText("Mode"), "Existing Model");

		// Assert
		const runButton = screen.getByRole("button", {
			name: "RUN",
		}) as HTMLButtonElement;
		expect(runButton.disabled).toBe(true);
	});

	test("Existing Modelでmodel選択後にRUNするとadcModelが渡る", async () => {
		// Arrange
		const user = userEvent.setup();
		setupMocks();
		render(<ModelRunButton />);

		// Act
		await user.selectOptions(screen.getByLabelText("Mode"), "Existing Model");
		await user.selectOptions(screen.getByTestId("adc-model-list"), "model1");
		await user.click(screen.getByRole("button", { name: "RUN" }));

		// Assert
		expect(runDataset).toHaveBeenCalledWith("model1");
	});

	test("New ModelでRUNクリック時にmodelなしで実行される", async () => {
		// Arrange
		const user = userEvent.setup();
		setupMocks();
		render(<ModelRunButton />);

		// Act
		await user.click(screen.getByRole("button", { name: "RUN" }));

		// Assert
		expect(runDataset).toHaveBeenCalledWith();
	});

	test("RUN成功時にToast表示とSAVE MODELが有効になる", async () => {
		// Arrange
		setupMocks({ runState: "SUCCESS", message: "Run succeeded" });
		render(<ModelRunButton />);

		// Assert
		await waitFor(() => {
			const toast = screen.getByTestId("toast");
			expect(toast.getAttribute("data-open")).toBe("true");
			expect(toast.textContent).toBe("Run succeeded");
		});
		const saveModelButton = screen.getByRole("button", {
			name: "SAVE MODEL",
		}) as HTMLButtonElement;
		expect(saveModelButton.disabled).toBe(false);
	});

	test("RUN失敗時にToastが表示される", async () => {
		// Arrange
		setupMocks({ runState: "FAILURE", message: "Run failed" });
		render(<ModelRunButton />);

		// Assert
		await waitFor(() => {
			const toast = screen.getByTestId("toast");
			expect(toast.getAttribute("data-open")).toBe("true");
			expect(toast.textContent).toBe("Run failed");
		});
	});

	test("RUN中はLoadingOverlayが表示される", () => {
		// Arrange
		setupMocks({ runState: "IN_PROGRESS" });

		// Act
		render(<ModelRunButton />);

		// Assert
		const overlay = screen.getByTestId("loading-overlay");
		expect(overlay.getAttribute("data-open")).toBe("true");
		expect(overlay.getAttribute("data-message")).toBe("Training...");
	});
});
