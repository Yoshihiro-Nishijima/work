import { act, cleanup, renderHook } from "@testing-library/react";
import { Provider } from "jotai";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { DISK_AVAILABLE_SHOW_INTERVAL } from "~/config";
import * as getDiskUsage from "~/features/progress-monitor/api/getDiskUsage";
import { useDiskUsage } from "~/features/progress-monitor/hooks/useDiskUsage";
import type { DiskUsageData } from "~/features/progress-monitor/types";

const defaultDiskUsageData: DiskUsageData = {
	toolData: { available: "-", use: "0%", usePer: 0 },
	result: { available: "-", use: "0%", usePer: 0 },
};

const usageA: DiskUsageData = {
	result: { available: "100TB", use: "10%" },
};
const usageB: DiskUsageData = {
	result: { available: "90TB", use: "20%" },
};
const usageHuge: DiskUsageData = {
	result: { available: "70TB", use: "9007199254740992%" },
};
const usageWithToolData: DiskUsageData = {
	toolData: { available: "300TB", use: "15%" },
	result: { available: "200TB", use: "40%" },
};

// hook 内で parseInt により usePer が設定されるので期待値生成ヘルパ
const withUsePer = (src: DiskUsageData): DiskUsageData => {
	const result = {
		...src.result,
		usePer: Number.parseInt(src.result.use),
	};
	if (src.toolData) {
		return {
			toolData: {
				...src.toolData,
				usePer: Number.parseInt(src.toolData.use),
			},
			result,
		};
	}
	// toolData を持たないケースはプロパティ自体を省略 (hook も省略するため strictEqual 対応)
	return { result };
};

const getDiskUsageSpy = vi.spyOn(getDiskUsage, "getDiskUsage");

describe("useDiskUsage", () => {
	beforeEach(() => {
		vi.resetAllMocks();
		vi.useFakeTimers();
	});
	afterEach(() => {
		vi.useRealTimers();
		cleanup();
	});

	const wrapper = ({ children }: { children: React.ReactNode }) =>
		React.createElement(Provider, undefined, children);

	test("初回即時取得後 その後 interval で更新 同一データは更新しない", async () => {
		getDiskUsageSpy
			.mockResolvedValueOnce(usageA) // immediate (0ms)
			.mockResolvedValueOnce(usageB) // first interval
			.mockResolvedValueOnce(usageB); // identical second interval -> no state change
		const { result } = renderHook(() => useDiskUsage(), { wrapper });
		// 初期値はデフォルト
		expect(result.current.usage).toStrictEqual(defaultDiskUsageData);
		// 0ms タイマー実行
		await act(async () => {
			vi.runOnlyPendingTimers();
		});
		expect(result.current.usage).toStrictEqual(withUsePer(usageA));
		// 引数: (signal, true)
		expect(getDiskUsageSpy).toHaveBeenNthCalledWith(1, expect.anything());
		// 1回目 interval
		await act(async () => {
			vi.advanceTimersByTime(DISK_AVAILABLE_SHOW_INTERVAL);
		});
		expect(result.current.usage).toStrictEqual(withUsePer(usageB));
		// 引数: (signal, true)
		expect(getDiskUsageSpy).toHaveBeenNthCalledWith(2, expect.anything());
		const snapshotAfterB = result.current.usage;
		// 2回目 interval (同一データ usageB)
		await act(async () => {
			vi.advanceTimersByTime(DISK_AVAILABLE_SHOW_INTERVAL);
		});
		// 参照が変わっていないこと (更新抑止) を確認
		expect(result.current.usage).toBe(snapshotAfterB);
		// 呼び出し回数と引数確認
		expect(getDiskUsageSpy).toHaveBeenNthCalledWith(3, expect.anything());
		expect(getDiskUsageSpy).toHaveBeenCalledTimes(3);
	});

	test("toolData ありの場合 両方の usePer を設定", async () => {
		getDiskUsageSpy.mockResolvedValueOnce(usageWithToolData);
		const { result } = renderHook(() => useDiskUsage(), { wrapper });
		await act(async () => {
			vi.runOnlyPendingTimers();
		});
		const expected = withUsePer(usageWithToolData);
		expect(result.current.usage.result.usePer).toBe(expected.result.usePer);
		expect(result.current.usage.toolData?.usePer).toBe(
			expected.toolData?.usePer,
		);
		// 引数: (signal, true)
		expect(getDiskUsageSpy).toHaveBeenNthCalledWith(1, expect.anything());
		expect(getDiskUsageSpy).toHaveBeenCalledTimes(1);
	});

	test("巨大値 use を parseInt できる (usePer 設定)", async () => {
		getDiskUsageSpy.mockResolvedValueOnce(usageHuge);
		const { result } = renderHook(() => useDiskUsage(), { wrapper });
		await act(async () => {
			vi.runOnlyPendingTimers();
		});
		expect(result.current.usage.result.usePer).toBe(
			Number.parseInt(usageHuge.result.use),
		);
		// 引数: (signal, true)
		expect(getDiskUsageSpy).toHaveBeenNthCalledWith(1, expect.anything());
		expect(getDiskUsageSpy).toHaveBeenCalledTimes(1);
	});

	test("エラー時は usage が変更されず 次の成功で更新される", async () => {
		getDiskUsageSpy
			.mockRejectedValueOnce(new Error("network"))
			.mockResolvedValueOnce(usageA);
		const { result } = renderHook(() => useDiskUsage(), { wrapper });
		// 初期値
		expect(result.current.usage).toStrictEqual(defaultDiskUsageData);
		// エラー実行 (0ms)
		await act(async () => {
			vi.runOnlyPendingTimers();
		});
		expect(result.current.usage).toStrictEqual(defaultDiskUsageData);
		// 引数: (signal, true)
		expect(getDiskUsageSpy).toHaveBeenNthCalledWith(1, expect.anything());
		// 次 interval 成功
		await act(async () => {
			vi.advanceTimersByTime(DISK_AVAILABLE_SHOW_INTERVAL);
		});
		expect(result.current.usage).toStrictEqual(withUsePer(usageA));
		// 引数: (signal, true)
		expect(getDiskUsageSpy).toHaveBeenNthCalledWith(2, expect.anything());
		expect(getDiskUsageSpy).toHaveBeenCalledTimes(2);
	});
});
