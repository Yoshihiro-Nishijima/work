import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

const namespace = "ReviewControlButtons.test";
vi.mock("@mui/material", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/material")>();

	const themeProviderHandle = defineComponentCapture("ThemeProvider", {
		testId: "themeprovider-mock",
		renderLabel: (props) => {
			// children を持つ場合はそれをレンダリング
			const p = props as { children?: React.ReactNode };
			return p.children ?? "THEMEPROVIDER";
		},
		namespace: "ReviewControlButtons.test",
	});
	registerToGlobalRegistry(themeProviderHandle);
	return {
		...actual,
		ThemeProvider: themeProviderHandle.comp,
		// createTheme をモックして渡されたオブジェクトをそのまま返す
		createTheme: (theme: unknown) => theme,
	};
});

vi.mock("@mui/icons-material/ArrowBackIos", () => ({
	default: () =>
		require("react").createElement("span", { "data-testid": "ArrowBackIos" }),
}));
vi.mock("@mui/icons-material/ArrowForwardIos", () => ({
	default: () =>
		require("react").createElement("span", {
			"data-testid": "ArrowForwardIos",
		}),
}));
vi.mock("@mui/icons-material/Delete", () => ({
	default: () =>
		require("react").createElement("span", { "data-testid": "DeleteIcon" }),
}));

import { ReviewControlButtons } from "~/features/training-mode-sfov-view/components/ReviewControlButtons";
import * as useReviewSFov from "~/features/training-mode-sfov-view/hooks/useReviewModal";

const useReviewSFovSpy = vi.spyOn(useReviewSFov, "useReviewSFov");
const defaultUseReviewSFovParam = {
	reviewFovList: [],
	setReviewFovList: vi.fn(),
	rowSelectionModel: [1],
	setShowingSFov: vi.fn(),
	removeFromSelection: vi.fn(),
	undoSelection: vi.fn(),
	showPrevSFov: vi.fn(),
	showNextSFov: vi.fn(),
	clearHistory: vi.fn(),
	isUndoDisabled: false,
	isRemoveDisabled: false,
	isPrevDisabled: false,
	isNextDisabled: false,
	setSortModel: vi.fn(),
};

describe("ReviewControlButtons", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		resetGlobalCaptureRegistry(namespace);
		useReviewSFovSpy.mockReset();
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("isRemoveDisabledがtrueの場合 removeボタンが無効", () => {
		// Arrange
		useReviewSFovSpy.mockReturnValue({
			...defaultUseReviewSFovParam,
			isRemoveDisabled: true,
		});

		// Act
		render(<ReviewControlButtons />);

		// Assert
		const removeButton = screen.getByLabelText("remove");
		expect((removeButton as HTMLButtonElement).disabled).toBe(true);
		expect(within(removeButton).queryByTestId("DeleteIcon")).not.toBeNull();

		const theme = getFromGlobalRegistry("ThemeProvider", namespace);
		const last = theme?.getLast() as
			| {
					theme?: {
						components?: {
							MuiIconButton?: {
								styleOverrides?: {
									root?: Record<string, string | Record<string, string>>;
								};
							};
						};
					};
			  }
			| undefined;
		const root = last?.theme?.components?.MuiIconButton?.styleOverrides?.root as
			| Record<string, string | Record<string, string>>
			| undefined;

		expect(root).toBeDefined();
		if (root) {
			expect(root.height).toBe("30px");
			expect(root.width).toBe("70px");
			expect(root.color).toBe("rgba(255, 255, 255, 1)");
			expect(root.backgroundColor).toBe("rgba(0, 0, 0, 0.5)");

			const hover = root["&:hover"];
			expect(hover).toBeDefined();
			if (hover && typeof hover !== "string") {
				expect(hover.backgroundColor).toBe("rgba(0, 0, 0, 0.5)");
			} else {
				expect(typeof hover).toBe("object");
			}

			expect(root.borderRadius).toBe("4px");
			expect(root.boxShadow).toBe(
				"0px 2px 4px -1px rgba(0, 0, 0, 0.2),0px 4px 5px 0px rgba(0, 0, 0, 0.14),0px 1px 10px 0px rgba(0, 0, 0, 0.12)",
			);

			const disabled = root["&.Mui-disabled"];
			expect(disabled).toBeDefined();
			if (disabled && typeof disabled !== "string") {
				expect(disabled.color).toBe("rgba(255, 255, 255, 0.1)");
				expect(disabled.backgroundColor).toBe("rgba(0, 0, 0, 0.1)");
			} else {
				expect(typeof disabled).toBe("object");
			}
		}
	});

	test("isRemoveDisabledがfalseの場合 removeボタンが有効", () => {
		// Arrange
		useReviewSFovSpy.mockReturnValue({
			...defaultUseReviewSFovParam,
			isRemoveDisabled: false,
		});

		// Act
		render(<ReviewControlButtons />);

		// Assert
		const removeButton = screen.getByLabelText("remove");
		expect((removeButton as HTMLButtonElement).disabled).toBe(false);
		expect(within(removeButton).queryByTestId("DeleteIcon")).not.toBeNull();

		const theme = getFromGlobalRegistry("ThemeProvider", namespace);
		const last = theme?.getLast() as
			| {
					theme?: {
						components?: {
							MuiIconButton?: {
								styleOverrides?: {
									root?: Record<string, string | Record<string, string>>;
								};
							};
						};
					};
			  }
			| undefined;
		const root = last?.theme?.components?.MuiIconButton?.styleOverrides?.root as
			| Record<string, string | Record<string, string>>
			| undefined;

		expect(root).toBeDefined();
		if (root) {
			expect(root.height).toBe("30px");
			expect(root.width).toBe("70px");
			expect(root.color).toBe("rgba(255, 255, 255, 1)");
			expect(root.backgroundColor).toBe("rgba(0, 0, 0, 0.5)");

			const hover = root["&:hover"];
			expect(hover).toBeDefined();
			if (hover && typeof hover !== "string") {
				expect(hover.backgroundColor).toBe("rgba(0, 0, 0, 0.5)");
			} else {
				expect(typeof hover).toBe("object");
			}

			expect(root.borderRadius).toBe("4px");
			expect(root.boxShadow).toBe(
				"0px 2px 4px -1px rgba(0, 0, 0, 0.2),0px 4px 5px 0px rgba(0, 0, 0, 0.14),0px 1px 10px 0px rgba(0, 0, 0, 0.12)",
			);

			const disabled = root["&.Mui-disabled"];
			expect(disabled).toBeDefined();
			if (disabled && typeof disabled !== "string") {
				expect(disabled.color).toBe("rgba(255, 255, 255, 0.1)");
				expect(disabled.backgroundColor).toBe("rgba(0, 0, 0, 0.1)");
			} else {
				expect(typeof disabled).toBe("object");
			}
		}
	});

	test("isPrevDisabledがtrueの場合 prevボタンが無効", () => {
		// Arrange
		useReviewSFovSpy.mockReturnValue({
			...defaultUseReviewSFovParam,
			isPrevDisabled: true,
		});

		// Act
		render(<ReviewControlButtons />);

		//Assert
		const prevButton = screen.getByLabelText("prev");
		expect((prevButton as HTMLButtonElement).disabled).toBe(true);
		expect(within(prevButton).queryByTestId("ArrowBackIos")).not.toBeNull();

		const theme = getFromGlobalRegistry("ThemeProvider", namespace);
		const last = theme?.getLast() as
			| {
					theme?: {
						components?: {
							MuiIconButton?: {
								styleOverrides?: {
									root?: Record<string, string | Record<string, string>>;
								};
							};
						};
					};
			  }
			| undefined;
		const root = last?.theme?.components?.MuiIconButton?.styleOverrides?.root as
			| Record<string, string | Record<string, string>>
			| undefined;

		expect(root).toBeDefined();
		if (root) {
			expect(root.height).toBe("30px");
			expect(root.width).toBe("70px");
			expect(root.color).toBe("rgba(255, 255, 255, 1)");
			expect(root.backgroundColor).toBe("rgba(0, 0, 0, 0.5)");

			const hover = root["&:hover"];
			expect(hover).toBeDefined();
			if (hover && typeof hover !== "string") {
				expect(hover.backgroundColor).toBe("rgba(0, 0, 0, 0.5)");
			} else {
				expect(typeof hover).toBe("object");
			}

			expect(root.borderRadius).toBe("4px");
			expect(root.boxShadow).toBe(
				"0px 2px 4px -1px rgba(0, 0, 0, 0.2),0px 4px 5px 0px rgba(0, 0, 0, 0.14),0px 1px 10px 0px rgba(0, 0, 0, 0.12)",
			);

			const disabled = root["&.Mui-disabled"];
			expect(disabled).toBeDefined();
			if (disabled && typeof disabled !== "string") {
				expect(disabled.color).toBe("rgba(255, 255, 255, 0.1)");
				expect(disabled.backgroundColor).toBe("rgba(0, 0, 0, 0.1)");
			} else {
				expect(typeof disabled).toBe("object");
			}
		}
	});

	test("isPrevDisabledがfalseの場合 prevボタンが有効", () => {
		// Arrange
		useReviewSFovSpy.mockReturnValue({
			...defaultUseReviewSFovParam,
			isPrevDisabled: false,
		});

		// Act
		render(<ReviewControlButtons />);

		// Assert
		const prevButton = screen.getByLabelText("prev");
		expect((prevButton as HTMLButtonElement).disabled).toBe(false);
		expect(within(prevButton).queryByTestId("ArrowBackIos")).not.toBeNull();

		const theme = getFromGlobalRegistry("ThemeProvider", namespace);
		const last = theme?.getLast() as
			| {
					theme?: {
						components?: {
							MuiIconButton?: {
								styleOverrides?: {
									root?: Record<string, string | Record<string, string>>;
								};
							};
						};
					};
			  }
			| undefined;
		const root = last?.theme?.components?.MuiIconButton?.styleOverrides?.root as
			| Record<string, string | Record<string, string>>
			| undefined;

		expect(root).toBeDefined();
		if (root) {
			expect(root.height).toBe("30px");
			expect(root.width).toBe("70px");
			expect(root.color).toBe("rgba(255, 255, 255, 1)");
			expect(root.backgroundColor).toBe("rgba(0, 0, 0, 0.5)");

			const hover = root["&:hover"];
			expect(hover).toBeDefined();
			if (hover && typeof hover !== "string") {
				expect(hover.backgroundColor).toBe("rgba(0, 0, 0, 0.5)");
			} else {
				expect(typeof hover).toBe("object");
			}

			expect(root.borderRadius).toBe("4px");
			expect(root.boxShadow).toBe(
				"0px 2px 4px -1px rgba(0, 0, 0, 0.2),0px 4px 5px 0px rgba(0, 0, 0, 0.14),0px 1px 10px 0px rgba(0, 0, 0, 0.12)",
			);

			const disabled = root["&.Mui-disabled"];
			expect(disabled).toBeDefined();
			if (disabled && typeof disabled !== "string") {
				expect(disabled.color).toBe("rgba(255, 255, 255, 0.1)");
				expect(disabled.backgroundColor).toBe("rgba(0, 0, 0, 0.1)");
			} else {
				expect(typeof disabled).toBe("object");
			}
		}
	});

	test("isNextDisabledがtrueの場合 nextボタンが無効", () => {
		// Arrange
		useReviewSFovSpy.mockReturnValue({
			...defaultUseReviewSFovParam,
			isNextDisabled: true,
		});

		// Act
		render(<ReviewControlButtons />);

		// Assert
		const nextButton = screen.getByLabelText("next");
		expect((nextButton as HTMLButtonElement).disabled).toBe(true);
		expect(within(nextButton).queryByTestId("ArrowForwardIos")).not.toBeNull();

		const theme = getFromGlobalRegistry("ThemeProvider", namespace);
		const last = theme?.getLast() as
			| {
					theme?: {
						components?: {
							MuiIconButton?: {
								styleOverrides?: {
									root?: Record<string, string | Record<string, string>>;
								};
							};
						};
					};
			  }
			| undefined;
		const root = last?.theme?.components?.MuiIconButton?.styleOverrides?.root as
			| Record<string, string | Record<string, string>>
			| undefined;

		expect(root).toBeDefined();
		if (root) {
			expect(root.height).toBe("30px");
			expect(root.width).toBe("70px");
			expect(root.color).toBe("rgba(255, 255, 255, 1)");
			expect(root.backgroundColor).toBe("rgba(0, 0, 0, 0.5)");

			const hover = root["&:hover"];
			expect(hover).toBeDefined();
			if (hover && typeof hover !== "string") {
				expect(hover.backgroundColor).toBe("rgba(0, 0, 0, 0.5)");
			} else {
				expect(typeof hover).toBe("object");
			}

			expect(root.borderRadius).toBe("4px");
			expect(root.boxShadow).toBe(
				"0px 2px 4px -1px rgba(0, 0, 0, 0.2),0px 4px 5px 0px rgba(0, 0, 0, 0.14),0px 1px 10px 0px rgba(0, 0, 0, 0.12)",
			);

			const disabled = root["&.Mui-disabled"];
			expect(disabled).toBeDefined();
			if (disabled && typeof disabled !== "string") {
				expect(disabled.color).toBe("rgba(255, 255, 255, 0.1)");
				expect(disabled.backgroundColor).toBe("rgba(0, 0, 0, 0.1)");
			} else {
				expect(typeof disabled).toBe("object");
			}
		}
	});

	test("isNextDisabledがfalseの場合 nextボタンが有効", () => {
		// Arrange
		useReviewSFovSpy.mockReturnValue({
			...defaultUseReviewSFovParam,
			isNextDisabled: false,
		});

		// Act
		render(<ReviewControlButtons />);

		// Assert
		const nextButton = screen.getByLabelText("next");
		expect((nextButton as HTMLButtonElement).disabled).toBe(false);
		expect(within(nextButton).queryByTestId("ArrowForwardIos")).not.toBeNull();

		const theme = getFromGlobalRegistry("ThemeProvider", namespace);
		const last = theme?.getLast() as
			| {
					theme?: {
						components?: {
							MuiIconButton?: {
								styleOverrides?: {
									root?: Record<string, string | Record<string, string>>;
								};
							};
						};
					};
			  }
			| undefined;
		const root = last?.theme?.components?.MuiIconButton?.styleOverrides?.root as
			| Record<string, string | Record<string, string>>
			| undefined;

		expect(root).toBeDefined();
		if (root) {
			expect(root.height).toBe("30px");
			expect(root.width).toBe("70px");
			expect(root.color).toBe("rgba(255, 255, 255, 1)");
			expect(root.backgroundColor).toBe("rgba(0, 0, 0, 0.5)");

			const hover = root["&:hover"];
			expect(hover).toBeDefined();
			if (hover && typeof hover !== "string") {
				expect(hover.backgroundColor).toBe("rgba(0, 0, 0, 0.5)");
			} else {
				expect(typeof hover).toBe("object");
			}

			expect(root.borderRadius).toBe("4px");
			expect(root.boxShadow).toBe(
				"0px 2px 4px -1px rgba(0, 0, 0, 0.2),0px 4px 5px 0px rgba(0, 0, 0, 0.14),0px 1px 10px 0px rgba(0, 0, 0, 0.12)",
			);

			const disabled = root["&.Mui-disabled"];
			expect(disabled).toBeDefined();
			if (disabled && typeof disabled !== "string") {
				expect(disabled.color).toBe("rgba(255, 255, 255, 0.1)");
				expect(disabled.backgroundColor).toBe("rgba(0, 0, 0, 0.1)");
			} else {
				expect(typeof disabled).toBe("object");
			}
		}
	});

	test("prevボタンクリック時 showPrevSFovが呼ばれる", async () => {
		// Arrange
		const showPrevSFovFn = vi.fn();
		useReviewSFovSpy.mockReturnValue({
			...defaultUseReviewSFovParam,
			showPrevSFov: showPrevSFovFn,
		});
		render(<ReviewControlButtons />);
		const user = userEvent.setup();

		// Act
		await user.click(screen.getByLabelText("prev"));

		// Assert
		expect(showPrevSFovFn).toHaveBeenCalledTimes(1);
	});

	test("nextボタンクリック時 showNextSFovが呼ばれる", async () => {
		// Arrange
		const showNextSFovFn = vi.fn();
		useReviewSFovSpy.mockReturnValue({
			...defaultUseReviewSFovParam,
			showNextSFov: showNextSFovFn,
		});
		render(<ReviewControlButtons />);
		const user = userEvent.setup();

		// Act
		await user.click(screen.getByLabelText("next"));

		// Assert
		expect(showNextSFovFn).toHaveBeenCalledTimes(1);
	});

	test("removeボタンクリック時 removeFromSelectionが呼ばれる", async () => {
		// Arrange
		const removeFromSelectionFn = vi.fn();
		useReviewSFovSpy.mockReturnValue({
			...defaultUseReviewSFovParam,
			removeFromSelection: removeFromSelectionFn,
		});
		render(<ReviewControlButtons />);
		const user = userEvent.setup();

		// Act
		await user.click(screen.getByLabelText("remove"));

		// Assert
		expect(removeFromSelectionFn).toHaveBeenCalledTimes(1);
	});
});
