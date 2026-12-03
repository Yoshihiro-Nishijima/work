import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as DeleteProgressDataGrid from "~/features/progress-monitor/components/DeleteProgressDataGrid";
import * as JobProgressDataGrid from "~/features/progress-monitor/components/JobProgressDataGrid";
import { ProgressInfo } from "~/features/progress-monitor/layouts/ProgressInfo";

// 子コンポーネントを簡略化して描画確認のみに集中
const jobProgressSpy = vi.spyOn(JobProgressDataGrid, "JobProgressDataGrid");
jobProgressSpy.mockReturnValue(
	<div data-testid="job-grid">JobProgressDataGrid</div>,
);
const deleteProgressSpy = vi.spyOn(
	DeleteProgressDataGrid,
	"DeleteProgressDataGrid",
);
deleteProgressSpy.mockReturnValue(
	<div data-testid="delete-grid">DeleteProgressDataGrid</div>,
);

describe("ProgressInfo タブ挙動確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("初期状態: Progress Monitor タブが選択され JobProgressDataGrid が表示", () => {
		render(<ProgressInfo />);
		// タブ存在
		const progressTab = screen.getByText("Progress Monitor");
		const deleteTab = screen.getByText("Delete Monitor");
		expect(progressTab).not.toBeNull();
		expect(deleteTab).not.toBeNull();
		// 初期描画で Job コンポーネント呼ばれている
		expect(jobProgressSpy).toHaveBeenCalledTimes(1);
		// Delete はまだ呼ばれていない
		expect(deleteProgressSpy).not.toHaveBeenCalled();
		// 表示確認
		expect(screen.getByTestId("job-grid")).not.toBeNull();
		expect(screen.queryByTestId("delete-grid")).toBeNull();
	});

	test("Delete Monitor タブクリックで DeleteProgressDataGrid が表示される", async () => {
		const user = userEvent.setup();
		render(<ProgressInfo />);
		await user.click(screen.getByText("Delete Monitor"));
		// Delete コンポーネントが初めて呼ばれる
		expect(deleteProgressSpy).toHaveBeenCalledTimes(1);
		// Job は一度のみ (再マウントしていない)
		expect(jobProgressSpy).toHaveBeenCalledTimes(1);
		expect(screen.getByTestId("delete-grid")).not.toBeNull();
		expect(screen.queryByTestId("job-grid")).toBeNull();
	});

	test("タブを往復しても呼び出し回数が過剰に増えない", async () => {
		const user = userEvent.setup();
		render(<ProgressInfo />);
		await user.click(screen.getByText("Delete Monitor"));
		await user.click(screen.getByText("Progress Monitor"));
		await user.click(screen.getByText("Delete Monitor"));
		// Panel 切り替え (再レンダ) 時にも再マウントが起きる設計かどうかは Tabs 実装依存
		// 少なくとも 1 回以上呼ばれていることを確認し、過剰再呼び出し (例: >5) を検出しやすくする
		expect(jobProgressSpy.mock.calls.length).toBeGreaterThanOrEqual(1);
		expect(deleteProgressSpy.mock.calls.length).toBeGreaterThanOrEqual(1);
		expect(jobProgressSpy.mock.calls.length).toBeLessThan(6);
		expect(deleteProgressSpy.mock.calls.length).toBeLessThan(6);
	});
});
