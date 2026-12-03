import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import { getTestRunURL } from "~/config";
import * as useMfovnoForSEMImage from "~/features/map/hooks/useMfovnoForSEMImage";
import * as useSfovnoForSEMImage from "~/features/map/hooks/useSfovnoForSEMImage";
import * as useResultName from "~/features/misc/hooks/useResultName";

import { TestRunButton } from "~/features/sfov-view-additional-info/components/TestRunButton";

const useResultNameSpy = vi.spyOn(useResultName, "useResultName");
useResultNameSpy.mockReturnValue({
	resultName: "yyyymmdd_hhmmss_test_data",
	toolData: "",
	setResultName: vi.fn(),
});
const useMfovnoForSEMImageSpy = vi.spyOn(
	useMfovnoForSEMImage,
	"useMfovnoForSEMImage",
);
const useSfovnoForSEMImageSpy = vi.spyOn(
	useSfovnoForSEMImage,
	"useSfovnoForSEMImage",
);

describe("TestRunButton", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	describe("初期表示", () => {
		test("Test Runボタンが表示される", () => {
			// Arrange
			useMfovnoForSEMImageSpy.mockReturnValue({
				mfovnoForSEMImage: undefined,
				setMfovnoForSEMImage: vi.fn(),
			});
			useSfovnoForSEMImageSpy.mockReturnValue({
				sfovnoForSEMImage: undefined,
				setSfovnoForSEMImage: vi.fn(),
				initSFovViewSEMImageInfo: vi.fn(),
			});

			// Act
			render(<TestRunButton />);

			// Assert
			const buttonTestRun = screen.getByRole("button", { name: "Test Run" });
			expect(buttonTestRun).not.toBeNull();
		});
	});

	describe("ボタンクリック", () => {
		test("mfovNoForSEMImageとsfovNoForSEMImageが有効な値の場合 window.openが呼ばれる", async () => {
			// Arrange
			useMfovnoForSEMImageSpy.mockReturnValue({
				mfovnoForSEMImage: 1,
				setMfovnoForSEMImage: vi.fn(),
			});
			useSfovnoForSEMImageSpy.mockReturnValue({
				sfovnoForSEMImage: 2,
				setSfovnoForSEMImage: vi.fn(),
				initSFovViewSEMImageInfo: vi.fn(),
			});
			window.open = vi.fn();

			// Act
			render(<TestRunButton />);
			const buttonTestRun = screen.getByRole("button", { name: "Test Run" });
			const user = userEvent.setup();
			await user.click(buttonTestRun);

			// Assert
			expect(window.open).toHaveBeenCalledWith(
				getTestRunURL("yyyymmdd_hhmmss_test_data", 1, 2),
				"Test Run",
			);
		});

		test("mfovNoForSEMImageがundefinedの場合 window.openが呼ばれない", async () => {
			// Arrange
			useMfovnoForSEMImageSpy.mockReturnValue({
				mfovnoForSEMImage: undefined,
				setMfovnoForSEMImage: vi.fn(),
			});
			useSfovnoForSEMImageSpy.mockReturnValue({
				sfovnoForSEMImage: 2,
				setSfovnoForSEMImage: vi.fn(),
				initSFovViewSEMImageInfo: vi.fn(),
			});
			window.open = vi.fn();

			// Act
			render(<TestRunButton />);
			const buttonTestRun = screen.getByRole("button", { name: "Test Run" });
			const user = userEvent.setup();
			await user.click(buttonTestRun);

			// Assert
			expect(window.open).not.toHaveBeenCalled();
		});

		test("mfovNoForSEMImageが0の場合 window.openが呼ばれない", async () => {
			// Arrange
			useMfovnoForSEMImageSpy.mockReturnValue({
				mfovnoForSEMImage: 0,
				setMfovnoForSEMImage: vi.fn(),
			});
			useSfovnoForSEMImageSpy.mockReturnValue({
				sfovnoForSEMImage: 2,
				setSfovnoForSEMImage: vi.fn(),
				initSFovViewSEMImageInfo: vi.fn(),
			});
			window.open = vi.fn();

			// Act
			render(<TestRunButton />);
			const buttonTestRun = screen.getByRole("button", { name: "Test Run" });
			const user = userEvent.setup();
			await user.click(buttonTestRun);

			// Assert
			expect(window.open).not.toHaveBeenCalled();
		});

		test("sfovNoForSEMImageがundefinedの場合 window.openが呼ばれない", async () => {
			// Arrange
			useMfovnoForSEMImageSpy.mockReturnValue({
				mfovnoForSEMImage: 1,
				setMfovnoForSEMImage: vi.fn(),
			});
			useSfovnoForSEMImageSpy.mockReturnValue({
				sfovnoForSEMImage: undefined,
				setSfovnoForSEMImage: vi.fn(),
				initSFovViewSEMImageInfo: vi.fn(),
			});
			window.open = vi.fn();

			// Act
			render(<TestRunButton />);
			const buttonTestRun = screen.getByRole("button", { name: "Test Run" });
			const user = userEvent.setup();
			await user.click(buttonTestRun);

			// Assert
			expect(window.open).not.toHaveBeenCalled();
		});

		test("sfovNoForSEMImageが0の場合 window.openが呼ばれない", async () => {
			// Arrange
			useMfovnoForSEMImageSpy.mockReturnValue({
				mfovnoForSEMImage: 1,
				setMfovnoForSEMImage: vi.fn(),
			});
			useSfovnoForSEMImageSpy.mockReturnValue({
				sfovnoForSEMImage: 0,
				setSfovnoForSEMImage: vi.fn(),
				initSFovViewSEMImageInfo: vi.fn(),
			});
			window.open = vi.fn();

			// Act
			render(<TestRunButton />);
			const buttonTestRun = screen.getByRole("button", { name: "Test Run" });
			const user = userEvent.setup();
			await user.click(buttonTestRun);

			// Assert
			expect(window.open).not.toHaveBeenCalled();
		});
	});
});
