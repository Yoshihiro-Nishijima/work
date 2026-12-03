import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
	afterAll,
	afterEach,
	beforeAll,
	describe,
	expect,
	test,
	vi,
} from "vitest";
import { MB_MMI_COPYRIGHT, MB_MMI_VERSION } from "~/config";
import { AboutDialog } from "~/features/users/components/AboutDialog";

const guiHash = "f073c53d71e221be17081f1c016e7fcd2d9f99a7";
const guiCommitDate = "2024-12-05 13:26:07 +0900";
const controllerHash = "0123456789abcdef0123456789abcdef01234567";
const controllerCommitDate = "2019-01-02 03:04:05 +0900";

const versionMatcher = `.*Version: ${MB_MMI_VERSION.replaceAll(".", "\\.")}`;
const guiMatcher = `.*GUI:.*Commit: ${guiHash}.*Date: ${guiCommitDate.replaceAll("+", "\\+")} `;
const controllerMatcher = `.*Controller:.*Commit: ${controllerHash}.* Date: ${controllerCommitDate.replaceAll("+", "\\+")} `;
const copyrightMatcher = ".*Copyright ";

const getDialogTextMatcher = (
	guiDiff: string,
	controllerDiff: string,
): string => {
	return `${versionMatcher}${guiMatcher}\\(${guiDiff}\\)${controllerMatcher}\\(${controllerDiff}\\)${copyrightMatcher}`;
};

describe("AboutDialog 確認", () => {
	let guiOriginalHash: string | undefined;
	let guiOriginalCommitDate: string | undefined;
	let controllerOriginalHash: string | undefined;
	let controllerOriginalCommitDate: string | undefined;

	beforeAll(() => {
		guiOriginalHash = process.env.VITE_GUI_COMMIT_HASH;
		guiOriginalCommitDate = process.env.VITE_GUI_COMMIT_DATE;
		controllerOriginalHash = process.env.VITE_CONTROLLER_COMMIT_HASH;
		controllerOriginalCommitDate = process.env.VITE_CONTROLLER_COMMIT_DATE;
		process.env.VITE_GUI_COMMIT_HASH = guiHash;
		process.env.VITE_GUI_COMMIT_DATE = guiCommitDate;
		process.env.VITE_CONTROLLER_COMMIT_HASH = controllerHash;
		process.env.VITE_CONTROLLER_COMMIT_DATE = controllerCommitDate;
	});
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	afterAll(() => {
		vi.restoreAllMocks();
		process.env.VITE_GUI_COMMIT_HASH = guiOriginalHash;
		process.env.VITE_GUI_COMMIT_DATE = guiOriginalCommitDate;
		process.env.VITE_CONTROLLER_COMMIT_HASH = controllerOriginalHash;
		process.env.VITE_CONTROLLER_COMMIT_DATE = controllerOriginalCommitDate;
	});

	test("表示確認(day)", async () => {
		const mockDate = new Date(2024, 11, 7, 15, 6, 7);
		vi.setSystemTime(mockDate);

		render(<AboutDialog isAboutDialogOpen setIsAboutDialogOpen={vi.fn()} />);

		// スナップショットが取得できないため表示文字(タイトル)を確認
		expect(screen.getByText("MB-MMI")).not.toBeUndefined();

		const re = new RegExp(getDialogTextMatcher("2 days ago", "5 years ago"));
		// スナップショットが取得できないため表示文字(ダイアログ内容)を確認
		expect(screen.getByText(re)).not.toBeUndefined();
	});

	test("表示確認(week)", async () => {
		const mockDate = new Date(2024, 11, 27, 15, 6, 7);
		vi.setSystemTime(mockDate);

		render(<AboutDialog isAboutDialogOpen setIsAboutDialogOpen={vi.fn()} />);

		// スナップショットが取得できないため表示文字(タイトル)を確認
		expect(screen.getByText("MB-MMI")).not.toBeUndefined();

		const re = new RegExp(getDialogTextMatcher("3 weeks ago", "5 years ago"));
		// スナップショットが取得できないため表示文字(ダイアログ内容)を確認
		expect(screen.getByText(re)).not.toBeUndefined();
	});

	test("表示確認(month)", async () => {
		const mockDate = new Date(2025, 0, 7, 15, 6, 7);
		vi.setSystemTime(mockDate);

		render(<AboutDialog isAboutDialogOpen setIsAboutDialogOpen={vi.fn()} />);

		// スナップショットが取得できないため表示文字(タイトル)を確認
		expect(screen.getByText("MB-MMI")).not.toBeUndefined();

		const re = new RegExp(getDialogTextMatcher("last month", "6 years ago"));
		// スナップショットが取得できないため表示文字(ダイアログ内容)を確認
		expect(screen.getByText(re)).not.toBeUndefined();
	});

	test("表示確認(year)", async () => {
		const mockDate = new Date(2025, 11, 7, 15, 6, 7);
		vi.setSystemTime(mockDate);

		render(<AboutDialog isAboutDialogOpen setIsAboutDialogOpen={vi.fn()} />);

		// スナップショットが取得できないため表示文字(タイトル)を確認
		expect(screen.getByText("MB-MMI")).not.toBeUndefined();

		const re = new RegExp(getDialogTextMatcher("last year", "6 years ago"));
		// スナップショットが取得できないため表示文字(ダイアログ内容)を確認
		expect(screen.getByText(re)).not.toBeUndefined();
	});

	test("copyクリック確認", async () => {
		const setIsAboutOpenFn = vi.fn();
		render(
			<AboutDialog isAboutDialogOpen setIsAboutDialogOpen={setIsAboutOpenFn} />,
		);

		const user = userEvent.setup();
		await user.click(screen.getByText("COPY"));

		await waitFor(() => {
			// スナップショットが取得できないためスナックバー表示文字を確認
			expect(screen.getByText("Copied.")).not.toBeUndefined();
			expect(setIsAboutOpenFn).not.toBeCalled();
		});

		// クリップボードの内容をチェック
		const versionText = `Version: ${MB_MMI_VERSION}\r\n`;
		const GUI1Text = `GUI:\r\n    Commit: ${guiHash}\r\n    Date: ${guiCommitDate}\r\n`;
		const GUI2Text = `Controller:\r\n    Commit: ${controllerHash}\r\n    Date: ${controllerCommitDate}\r\n`;
		const copyrightText = `\r\n${MB_MMI_COPYRIGHT}\r\n`;
		const copyText = `${versionText}${GUI1Text}${GUI2Text}${copyrightText}`;
		const actualText = await navigator.clipboard.readText();
		expect(actualText).toEqual(copyText);
	});

	test("OKクリック確認", async () => {
		const setIsAboutOpenFn = vi.fn();
		render(
			<AboutDialog isAboutDialogOpen setIsAboutDialogOpen={setIsAboutOpenFn} />,
		);

		const user = userEvent.setup();
		await user.click(screen.getByText("OK"));

		await waitFor(() => {
			expect(setIsAboutOpenFn).toBeCalledWith(false);
		});
	});

	test("×(Close)クリック確認", async () => {
		const setIsAboutOpenFn = vi.fn();
		render(
			<AboutDialog isAboutDialogOpen setIsAboutDialogOpen={setIsAboutOpenFn} />,
		);

		const user = userEvent.setup();
		await user.click(screen.getByTestId("CloseIcon"));

		await waitFor(() => {
			expect(setIsAboutOpenFn).toBeCalledWith(false);
		});
	});

	test("isAboutDialogOpen=false", async () => {
		render(
			<AboutDialog isAboutDialogOpen={false} setIsAboutDialogOpen={vi.fn()} />,
		);

		// スナップショットが取得できないため表示文字(タイトル)を確認
		expect(screen.queryByText("MB-MMI")).toBeNull();
	});
});
