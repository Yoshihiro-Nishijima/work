import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { CancelMenu } from "~/features/progress-monitor/components/CancelMenu";
import * as useJobProgressInfo from "~/features/progress-monitor/hooks/useJobProgressInfo";
import type { JobProgressInfo } from "~/features/progress-monitor/types";

describe("CancelMenu Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("CancelMenu ボタン無効時はdisabled", async () => {
		const spy = vi.spyOn(useJobProgressInfo, "useJobProgressInfo");
		spy.mockReturnValue({
			jobProgressInfos: [],
			rowSelection: [],
			selectedJobProgress: undefined,
			setSelectedJobProgressIdx: vi.fn(),
			cancelable: false,
			cancel: vi.fn(),
		});

		render(<CancelMenu />);
		const menuItem = screen.getByRole("menuitem");
		expect(menuItem.className).toContain("Mui-disabled");
	});
	test("CancelMenu ボタン有効時はクリック可能でcancel関数が呼ばれる", async () => {
		const cancelMock = vi.fn().mockResolvedValue(undefined);
		const spy = vi.spyOn(useJobProgressInfo, "useJobProgressInfo");
		spy.mockReturnValue({
			jobProgressInfos: [],
			rowSelection: [],
			selectedJobProgress: {
				name: "test",
				cancelable: true,
			} as Partial<JobProgressInfo> as JobProgressInfo,
			setSelectedJobProgressIdx: vi.fn(),
			cancelable: true,
			cancel: cancelMock,
		});

		render(<CancelMenu />);
		const menuItem = screen.getByRole("menuitem");
		expect(menuItem.className).not.toContain("Mui-disabled");

		fireEvent.click(menuItem);
		await vi.waitFor(() => expect(cancelMock).toHaveBeenCalled());
	});

	test("CancelMenu onCloseが渡された場合、cancel実行後に呼ばれる", async () => {
		const cancelMock = vi.fn().mockResolvedValue(undefined);
		const onCloseMock = vi.fn();
		const spy = vi.spyOn(useJobProgressInfo, "useJobProgressInfo");
		spy.mockReturnValue({
			jobProgressInfos: [],
			rowSelection: [],
			selectedJobProgress: {
				name: "test",
				cancelable: true,
			} as Partial<JobProgressInfo> as JobProgressInfo,
			setSelectedJobProgressIdx: vi.fn(),
			cancelable: true,
			cancel: cancelMock,
		});

		render(<CancelMenu onClose={onCloseMock} />);
		const menuItem = screen.getByRole("menuitem");
		fireEvent.click(menuItem);

		await vi.waitFor(() => {
			expect(cancelMock).toHaveBeenCalled();
			expect(onCloseMock).toHaveBeenCalled();
		});
	});
});
