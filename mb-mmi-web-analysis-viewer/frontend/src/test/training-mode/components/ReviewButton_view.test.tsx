import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as useReviewModal from "~/features/training-mode-sfov-view/hooks/useReviewModal";
import { ReviewButton } from "~/features/training-mode/components/ReviewButton";

const useReviewModalSpy = vi.spyOn(useReviewModal, "useReviewModal");
const setReviewModalOpen = vi.fn();
const defaultReviewModalParam = {
	isReviewModalOpen: false,
	setReviewModalOpen,
	isReviewModalDisabled: true,
};

vi.mock("@mui/icons-material", async () => {
	const actual = await vi.importActual("@mui/icons-material");
	return {
		...actual,
		ExitToApp: () => <span data-testid="ExitToApp" aria-hidden="true" />,
		RemoveRedEye: () => <span data-testid="RemoveRedEye" aria-hidden="true" />,
	};
});

describe("ReviewButton", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		useReviewModalSpy.mockReset();
	});

	test("isReviewModalDisabled が true の場合 ボタンが非活性になる", () => {
		// Arrange
		useReviewModalSpy.mockReturnValue(defaultReviewModalParam);

		// Act
		render(<ReviewButton />);

		// Assert
		const button = screen.getByRole("button", { name: "Review" });
		expect((button as HTMLButtonElement).disabled).toBe(true);
	});

	test("isReviewModalDisabled が false の場合 ボタンが活性になる", () => {
		// Arrange
		useReviewModalSpy.mockReturnValue({
			...defaultReviewModalParam,
			isReviewModalDisabled: false,
		});

		// Act
		render(<ReviewButton />);

		// Assert
		const button = screen.getByRole("button", { name: "Review" });
		expect((button as HTMLButtonElement).disabled).toBe(false);
	});

	test("isReviewModalOpen が false の場合 Review ボタンが表示される", () => {
		// Arrange
		useReviewModalSpy.mockReturnValue({
			...defaultReviewModalParam,
			isReviewModalDisabled: false,
		});

		// Act
		render(<ReviewButton />);

		// Assert
		expect(screen.queryByRole("button", { name: "Review" })).not.toBeNull();
		expect(screen.queryByRole("button", { name: "Exit Review" })).toBeNull();
		expect(screen.queryByTestId("RemoveRedEye")).not.toBeNull();
		expect(screen.queryByTestId("ExitToApp")).toBeNull();
	});

	test("isReviewModalOpen が true の場合 Exit Review ボタンが表示される", () => {
		// Arrange
		useReviewModalSpy.mockReturnValue({
			...defaultReviewModalParam,
			isReviewModalOpen: true,
			isReviewModalDisabled: false,
		});

		// Act
		render(<ReviewButton />);

		// Assert
		expect(
			screen.queryByRole("button", { name: "Exit Review" }),
		).not.toBeNull();
		expect(screen.queryByRole("button", { name: "Review" })).toBeNull();
		expect(screen.queryByTestId("ExitToApp")).not.toBeNull();
		expect(screen.queryByTestId("RemoveRedEye")).toBeNull();
	});

	test("Review ボタンクリック時 setReviewModalOpen が true で呼ばれる", async () => {
		// Arrange
		const user = userEvent.setup();
		useReviewModalSpy.mockReturnValue({
			...defaultReviewModalParam,
			isReviewModalDisabled: false,
		});
		render(<ReviewButton />);

		// Act
		const button = screen.getByRole("button");
		await user.click(button);

		// Assert
		expect(setReviewModalOpen).toHaveBeenCalledWith(true);
		expect(setReviewModalOpen).toHaveBeenCalledTimes(1);
	});

	test("Exit Review ボタンクリック時 setReviewModalOpen が false で呼ばれる", async () => {
		// Arrange
		const user = userEvent.setup();
		useReviewModalSpy.mockReturnValue({
			...defaultReviewModalParam,
			isReviewModalOpen: true,
			isReviewModalDisabled: false,
		});
		render(<ReviewButton />);

		// Act
		const button = screen.getByRole("button");
		await user.click(button);

		// Assert
		expect(setReviewModalOpen).toHaveBeenCalledWith(false);
		expect(setReviewModalOpen).toHaveBeenCalledTimes(1);
	});
});
