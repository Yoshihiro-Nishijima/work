import { cleanup, render, screen } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import * as ProgressBar from "~/components/elements/ProgressBar";
import { DiskAvailable } from "~/features/progress-monitor/components/DiskAvailable";
import * as useDiskUsage from "~/features/progress-monitor/hooks/useDiskUsage";
import type { DiskUsageData } from "~/features/progress-monitor/types";

describe("DiskAvailable 表示/再レンダ挙動確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("toolDataあり: ラベルと利用率が表示される", () => {
		const usage: DiskUsageData = {
			toolData: { available: "100TB", use: "10%", usePer: 10 },
			result: { available: "200TB", use: "20%", usePer: 20 },
		};
		vi.spyOn(useDiskUsage, "useDiskUsage").mockReturnValue({ usage });
		const pbSpy = vi.spyOn(ProgressBar, "ProgressBar");
		pbSpy.mockImplementation(({ value }: { value?: number }) => (
			<div>ProgressBar:{value}</div>
		));

		render(<DiskAvailable />);
		expect(screen.getByText("ToolData")).not.toBeNull();
		expect(screen.getByText("Result")).not.toBeNull();
		// 利用率値が ProgressBar に渡されたこと確認
		expect(screen.getByText("ProgressBar:10")).not.toBeNull();
		expect(screen.getByText("ProgressBar:20")).not.toBeNull();
		// Avail 表示
		expect(screen.getByText(/Avail:100TB/)).not.toBeNull();
		expect(screen.getByText(/Avail:200TB/)).not.toBeNull();
		// ProgressBar は 2 回呼ばれる
		expect(pbSpy).toHaveBeenCalledTimes(2);
	});

	test("toolDataなし: Storage のみ表示", () => {
		const usage: DiskUsageData = {
			result: { available: "200TB", use: "20%", usePer: 20 },
		};
		vi.spyOn(useDiskUsage, "useDiskUsage").mockReturnValue({ usage });
		const pbSpy = vi.spyOn(ProgressBar, "ProgressBar");
		pbSpy.mockImplementation(({ value }: { value?: number }) => (
			<div>ProgressBar:{value}</div>
		));

		render(<DiskAvailable />);
		expect(screen.getByText("Storage")).not.toBeNull();
		expect(screen.getByText("ProgressBar:20")).not.toBeNull();
		expect(screen.getByText(/Avail:200TB/)).not.toBeNull();
		// ProgressBar は 1 回呼ばれる
		expect(pbSpy).toHaveBeenCalledTimes(1);
	});

	test("同一 usage 参照で再レンダ時に DiskSection が再評価されない (ProgressBar 呼び出し回数が増えない)", () => {
		const usage: DiskUsageData = {
			toolData: { available: "100TB", use: "10%", usePer: 10 },
			result: { available: "200TB", use: "20%", usePer: 20 },
		};
		const useHookSpy = vi.spyOn(useDiskUsage, "useDiskUsage");
		useHookSpy.mockReturnValue({ usage });
		const pbSpy = vi.spyOn(ProgressBar, "ProgressBar");
		pbSpy.mockImplementation(({ value }: { value?: number }) => (
			<div>PB:{value}</div>
		));

		const { rerender } = render(<DiskAvailable />);
		expect(pbSpy).toHaveBeenCalledTimes(2);
		// 再レンダ (同じ参照を返す)
		rerender(<DiskAvailable />);
		// 参照同一なら memo により DiskSection 内コンポーネント再呼び出しなし
		expect(pbSpy).toHaveBeenCalledTimes(2);
	});

	test("usage 変更で ProgressBar が再描画される", () => {
		const usage1: DiskUsageData = {
			toolData: { available: "100TB", use: "10%", usePer: 10 },
			result: { available: "200TB", use: "20%", usePer: 20 },
		};
		const usage2: DiskUsageData = {
			toolData: { available: "101TB", use: "11%", usePer: 11 },
			result: { available: "200TB", use: "20%", usePer: 20 },
		};
		const useHookSpy = vi.spyOn(useDiskUsage, "useDiskUsage");
		useHookSpy
			.mockReturnValueOnce({ usage: usage1 })
			.mockReturnValueOnce({ usage: usage2 });
		const pbSpy = vi.spyOn(ProgressBar, "ProgressBar");
		pbSpy.mockImplementation(({ value }: { value?: number }) => (
			<div>PB:{value}</div>
		));

		const { rerender } = render(<DiskAvailable />);
		expect(pbSpy).toHaveBeenCalledTimes(2);
		// usage 差分ありで再レンダ
		rerender(<DiskAvailable />);
		expect(pbSpy).toHaveBeenCalledTimes(4); // 2 セクション分追加呼び出し
	});
});
