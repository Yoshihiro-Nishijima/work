import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";

import { LoadingOverlay } from "~/components/elements/LoadingOverlay";

describe("LoadingOverlay コンポーネント", () => {
	afterEach(() => {
		cleanup();
	});

	describe("表示・非表示制御", () => {
		test("open=trueの場合、オーバーレイが表示される", () => {
			// Arrange
			const message = "Loading...";

			// Act
			const { container } = render(
				<LoadingOverlay open={true} message={message} />,
			);

			// Assert - Backdropのroleで検証
			const backdrop = container.querySelector(".MuiBackdrop-root");
			expect(backdrop).toBeTruthy();
		});

		test("open=falseの場合、オーバーレイが非表示になる", () => {
			// Arrange
			const message = "Loading...";

			// Act
			const { container } = render(
				<LoadingOverlay open={false} message={message} />,
			);

			// Assert - Backdropは存在するがaria-hiddenがtrue
			const backdrop = container.querySelector(".MuiBackdrop-root");
			expect(backdrop).toBeTruthy();
			if (backdrop) {
				expect(backdrop.getAttribute("aria-hidden")).toBe("true");
			}
		});
	});

	describe("コンポーネント構造", () => {
		test("messageプロパティで指定したメッセージが表示される", () => {
			// Arrange
			const customMessage = "Training...";

			// Act
			render(<LoadingOverlay open={true} message={customMessage} />);

			// Assert
			expect(screen.getByText(customMessage)).toBeTruthy();
		});

		test("messageプロパティを指定しない場合、デフォルトメッセージ「Loading...」が表示される", () => {
			// Arrange & Act
			render(<LoadingOverlay open={true} />);

			// Assert
			expect(screen.getByText("Loading...")).toBeTruthy();
		});

		test("CircularProgressが表示される", () => {
			// Arrange & Act
			const { container } = render(
				<LoadingOverlay open={true} message="Test" />,
			);

			// Assert - CircularProgressの存在をroleで確認
			const progressbar = container.querySelector('[role="progressbar"]');
			expect(progressbar).toBeTruthy();
		});
	});
});
