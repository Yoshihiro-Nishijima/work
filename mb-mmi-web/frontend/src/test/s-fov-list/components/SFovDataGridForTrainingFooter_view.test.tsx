import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { SFovDataGridForTrainingFooter } from "~/features/s-fov-list/components/SFovDataGridForTrainingFooter";
import * as useReviewModal from "~/features/training-mode-sfov-view/hooks/useReviewModal";
import * as ReviewButton from "~/features/training-mode/components/ReviewButton";
import * as TrainingParameterSettingsModal from "~/features/training-mode/components/TrainingParameterSettingsModal";

describe("SFovDataGridForTrainingFooter", () => {
	let useReviewModalSpy: ReturnType<typeof vi.spyOn>;
	let reviewButtonSpy: ReturnType<typeof vi.spyOn>;
	let trainingParameterSettingsModalSpy: ReturnType<typeof vi.spyOn>;

	const defaultUseReviewModalParam = {
		isReviewModalOpen: false,
		setReviewModalOpen: vi.fn(),
		isReviewModalDisabled: true,
	};

	beforeEach(() => {
		useReviewModalSpy = vi.spyOn(useReviewModal, "useReviewModal");
		useReviewModalSpy.mockReturnValue(defaultUseReviewModalParam);

		reviewButtonSpy = vi.spyOn(ReviewButton, "ReviewButton");
		reviewButtonSpy.mockReturnValue(
			<div data-testid="review-button">ReviewButton</div>,
		);

		trainingParameterSettingsModalSpy = vi.spyOn(
			TrainingParameterSettingsModal,
			"TrainingParameterSettingsModal",
		);
		trainingParameterSettingsModalSpy.mockReturnValue(
			<div data-testid="training-parameter-settings-modal">
				TrainingParameterSettingsModal
			</div>,
		);
	});

	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("初期レンダリングが正しい（表示・順序・スタイル・定数）", () => {
		// Arrange & Act
		render(<SFovDataGridForTrainingFooter />);

		// Assert: 表示と spy の呼び出し
		expect(screen.getByTestId("review-button")).not.toBeNull();
		expect(
			screen.getByTestId("training-parameter-settings-modal"),
		).not.toBeNull();
		expect(reviewButtonSpy).toHaveBeenCalled();
		expect(trainingParameterSettingsModalSpy).toHaveBeenCalled();

		// Assert: Stack の存在、スタイル
		const stack = document.querySelector(".MuiStack-root");
		expect(stack).not.toBeNull();
		if (stack) {
			const computedStyle = getComputedStyle(stack);
			expect(computedStyle.position).toBe("absolute");

			// Assert: 子要素の順序
			const children = Array.from(stack.children);
			expect(children.length).toBe(2);
			expect(children[0].getAttribute("data-testid")).toBe("review-button");
			expect(children[1].getAttribute("data-testid")).toBe(
				"training-parameter-settings-modal",
			);
		}
	});
});
