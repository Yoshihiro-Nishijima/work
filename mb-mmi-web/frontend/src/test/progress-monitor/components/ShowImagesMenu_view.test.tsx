import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import { PROGRESS_MONITOR_URL } from "~/config";
import { ShowImagesMenu } from "~/features/progress-monitor/components/ShowImagesMenu";
import * as useJobProgressInfo from "~/features/progress-monitor/hooks/useJobProgressInfo";
import type { JobProgressInfo } from "~/features/progress-monitor/types";

describe("ShowImagesMenu Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("ShowImagesMenu selectedJobProgressが未選択時はdisabled", async () => {
		const spy = vi.spyOn(useJobProgressInfo, "useJobProgressInfo");
		spy.mockReturnValue({
			jobProgressInfos: [],
			rowSelection: [],
			selectedJobProgress: undefined,
			setSelectedJobProgressIdx: vi.fn(),
			cancelable: false,
			cancel: vi.fn(),
		});

		render(<ShowImagesMenu />);
		const menuItem = screen.getByRole("menuitem");
		expect(menuItem.className).toContain("Mui-disabled");
	});
	test("ShowImagesMenu selectedJobProgressが選択済み時はenabled", async () => {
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
			cancel: vi.fn(),
		});

		render(<ShowImagesMenu />);
		const menuItem = screen.getByRole("menuitem");
		expect(menuItem.className).not.toContain("Mui-disabled");
	});
	test("ShowImagesMenu クリック時にwindow.openが呼ばれる", async () => {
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
			cancel: vi.fn(),
		});

		// window.openモック化
		window.open = vi.fn();
		const user = userEvent.setup();

		render(<ShowImagesMenu />);
		await user.click(screen.getByText("SHOW IMAGES"));

		expect(window.open).toHaveBeenCalledTimes(1);
		expect(window.open).toHaveBeenCalledWith(`${PROGRESS_MONITOR_URL}test`);
	});

	test("ShowImagesMenu onCloseが渡された場合、クリック時に呼ばれる", async () => {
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
			cancel: vi.fn(),
		});

		window.open = vi.fn();
		const user = userEvent.setup();

		render(<ShowImagesMenu onClose={onCloseMock} />);
		await user.click(screen.getByText("SHOW IMAGES"));

		expect(onCloseMock).toHaveBeenCalled();
	});
});
